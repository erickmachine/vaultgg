"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createClient } from "@/lib/supabase/client"
import { 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  Loader2,
  Star,
  Flag,
  MessageSquare,
  CreditCard
} from "lucide-react"
import { createCheckoutSession } from "@/app/actions/stripe"
import type { Transaction } from "@/lib/types/database"

interface TransactionActionsProps {
  transaction: Transaction & {
    listing?: { title: string } | null
    seller?: { display_name: string } | null
    buyer?: { display_name: string } | null
  }
  isBuyer: boolean
  isSeller: boolean
}

export function TransactionActions({ transaction, isBuyer, isSeller }: TransactionActionsProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Seller - Deliver account
  const [showDeliverDialog, setShowDeliverDialog] = useState(false)
  const [credentials, setCredentials] = useState("")
  
  // Buyer - Confirm receipt
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [rating, setRating] = useState(5)
  const [review, setReview] = useState("")
  
  // Dispute
  const [showDisputeDialog, setShowDisputeDialog] = useState(false)
  const [disputeReason, setDisputeReason] = useState("")

  const supabase = createClient()

  // Seller delivers account credentials
  const handleDeliver = async () => {
    if (!credentials.trim()) {
      setError("Por favor, insira os dados da conta")
      return
    }

    setLoading(true)
    setError(null)

    try {
      // First, get the conversation for this transaction
      const { data: txData } = await supabase
        .from('transactions')
        .select('listing_id, buyer_id')
        .eq('id', transaction.id)
        .single()

      if (!txData) throw new Error("Transação não encontrada")

      // Find the conversation between seller and buyer
      const { data: conversation } = await supabase
        .from('conversations')
        .select('id')
        .eq('listing_id', txData.listing_id)
        .or(`participant_1.eq.${transaction.seller_id},participant_2.eq.${transaction.seller_id}`)
        .single()

      // Update transaction status and save credentials
      const { error: updateError } = await supabase
        .from('transactions')
        .update({
          status: 'delivered',
          seller_marked_delivered_at: new Date().toISOString(),
          account_credentials: { data: credentials },
          updated_at: new Date().toISOString()
        })
        .eq('id', transaction.id)

      if (updateError) throw updateError

      // Send credentials as a message in the chat
      if (conversation) {
        await supabase.from('messages').insert({
          conversation_id: conversation.id,
          sender_id: transaction.seller_id,
          content: `🔐 **DADOS DA CONTA ENTREGUES**\n\n${credentials}\n\n⚠️ Por favor, verifique os dados e confirme o recebimento.`
        })

        // Also send system message
        await supabase.from('messages').insert({
          conversation_id: conversation.id,
          sender_id: transaction.seller_id,
          content: `[SISTEMA] O vendedor enviou os dados da conta. Verifique se tudo está correto antes de confirmar o recebimento.`
        })
      }

      // Send notification to buyer
      await supabase.from('notifications').insert({
        user_id: transaction.buyer_id,
        type: 'delivery',
        title: 'Dados da conta enviados',
        message: 'O vendedor enviou os dados da conta. Verifique e confirme o recebimento.',
        data: { transaction_id: transaction.id }
      })

      setShowDeliverDialog(false)
      setCredentials("")
      router.refresh()
    } catch (err) {
      console.error(err)
      setError("Erro ao enviar os dados. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  // Buyer confirms receipt
  const handleConfirm = async () => {
    setLoading(true)
    setError(null)

    try {
      // Update transaction
      const { error: txError } = await supabase
        .from('transactions')
        .update({
          status: 'completed',
          delivery_confirmed_at: new Date().toISOString(),
          escrow_released_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', transaction.id)

      if (txError) throw txError

      // Update listing to sold
      if (transaction.listing_id) {
        await supabase
          .from('listings')
          .update({ status: 'sold' })
          .eq('id', transaction.listing_id)
      }

      // Create review
      if (rating > 0) {
        const { error: reviewError } = await supabase
          .from('reviews')
          .insert({
            transaction_id: transaction.id,
            reviewer_id: transaction.buyer_id,
            reviewed_id: transaction.seller_id,
            rating,
            comment: review || null,
            is_buyer_review: true
          })

        if (reviewError) {
          console.error("Error creating review:", reviewError)
        }
      }

      // Update buyer's total_purchases (own profile, allowed by RLS)
      await supabase
        .from('profiles')
        .update({ 
          total_purchases: (await supabase.from('profiles').select('total_purchases').eq('id', transaction.buyer_id).single()).data?.total_purchases + 1 || 1
        })
        .eq('id', transaction.buyer_id)

      // Credit seller's balance using RPC function (bypasses RLS)
      const platformFee = transaction.amount * 0.05
      const sellerAmount = transaction.amount - platformFee

      const { error: balanceError } = await supabase.rpc('credit_seller_balance', {
        seller_id: transaction.seller_id,
        amount: sellerAmount
      })

      if (balanceError) {
        console.error('Error crediting seller balance:', balanceError)
      }

      // Update seller stats using RPC function (bypasses RLS)
      const avgRating = rating > 0 ? rating : null
      const { error: statsError } = await supabase.rpc('update_seller_stats', {
        seller_id: transaction.seller_id,
        new_rating: avgRating
      })

      if (statsError) {
        console.error('Error updating seller stats:', statsError)
      }

      // Send notification to seller
      await supabase.from('notifications').insert({
        user_id: transaction.seller_id,
        type: 'sale',
        title: 'Venda concluida!',
        message: `O comprador confirmou o recebimento${rating > 0 ? ` e deixou uma avaliação de ${rating} estrelas` : ''}. R$ ${sellerAmount.toFixed(2)} foi adicionado ao seu saldo!`,
        data: { transaction_id: transaction.id, amount: sellerAmount }
      })

      setShowConfirmDialog(false)
      router.refresh()
    } catch (err) {
      console.error(err)
      setError("Erro ao confirmar. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  // Open dispute
  const handleDispute = async () => {
    if (!disputeReason.trim()) {
      setError("Por favor, descreva o problema")
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Create dispute
      const { error: disputeError } = await supabase
        .from('disputes')
        .insert({
          transaction_id: transaction.id,
          opened_by: isBuyer ? transaction.buyer_id : transaction.seller_id,
          reason: disputeReason
        })

      if (disputeError) throw disputeError

      // Update transaction
      const { error: txError } = await supabase
        .from('transactions')
        .update({ status: 'disputed' })
        .eq('id', transaction.id)

      if (txError) throw txError

      // Notify the other party
      const notifyUserId = isBuyer ? transaction.seller_id : transaction.buyer_id
      const openerName = isBuyer
        ? transaction.buyer?.display_name || 'Comprador'
        : transaction.seller?.display_name || 'Vendedor'
      await supabase.from('notifications').insert({
        user_id: notifyUserId,
        type: 'dispute',
        title: 'Disputa aberta',
        message: `${openerName} abriu uma disputa na transação: "${transaction.listing?.title || 'item'}". Um moderador ira analisar.`,
        data: { transaction_id: transaction.id }
      })

      setShowDisputeDialog(false)
      router.refresh()
    } catch (err) {
      console.error(err)
      setError("Erro ao abrir disputa. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  // Redirect to Stripe payment
  const handlePayment = async () => {
    setLoading(true)
    setError(null)
    try {
      if (!transaction.listing_id) {
        throw new Error("Anúncio não encontrado")
      }

      // Create Stripe checkout session
      const result = await createCheckoutSession(transaction.listing_id, transaction.id)

      if (result.error) {
        throw new Error(result.error)
      }

      if (result.url) {
        // Redirect to Stripe Checkout
        window.location.href = result.url
      } else {
        throw new Error("Erro ao criar sessao de pagamento")
      }
    } catch (err) {
      console.error("Payment error:", err)
      setError(err instanceof Error ? err.message : "Erro ao processar pagamento. Tente novamente.")
      setLoading(false)
    }
  }

  // Render based on status and role
  if (transaction.status === 'completed' || transaction.status === 'cancelled') {
    return null
  }

  if (transaction.status === 'disputed') {
    return (
      <Card className="border-warning/50">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">Disputa em Andamento</p>
              <p className="text-sm text-muted-foreground mt-1">
                Nossa equipe está analisando este caso. Você será notificado assim que houver uma resolução.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Ações</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Pending - Buyer pays */}
          {transaction.status === 'pending' && isBuyer && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Realize o pagamento para continuar com a compra.
              </p>
              <Button className="w-full" onClick={handlePayment} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Redirecionando...
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    Pagar com Stripe
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Escrow - Seller delivers */}
          {transaction.status === 'escrow' && isSeller && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                O pagamento foi recebido e está em escrow. Envie os dados da conta para o comprador.
              </p>
              <Button className="w-full" onClick={() => setShowDeliverDialog(true)}>
                <Send className="mr-2 h-4 w-4" />
                Enviar Dados da Conta
              </Button>
            </div>
          )}

          {/* Delivered - Buyer confirms */}
          {transaction.status === 'delivered' && isBuyer && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                O vendedor enviou os dados da conta. Verifique se tudo está correto antes de confirmar.
              </p>
              <Button className="w-full" onClick={() => setShowConfirmDialog(true)}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Confirmar Recebimento
              </Button>
            </div>
          )}

          {/* Dispute option for both */}
          {['escrow', 'delivered'].includes(transaction.status) && (
            <Button 
              variant="outline" 
              className="w-full text-destructive hover:text-destructive"
              onClick={() => setShowDisputeDialog(true)}
            >
              <AlertTriangle className="mr-2 h-4 w-4" />
              Abrir Disputa
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Deliver Dialog */}
      <Dialog open={showDeliverDialog} onOpenChange={setShowDeliverDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar Dados da Conta</DialogTitle>
            <DialogDescription>
              Insira os dados de acesso da conta para o comprador.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Dados de Acesso</Label>
              <Textarea
                placeholder="Email: exemplo@email.com&#10;Senha: senha123&#10;Outros dados..."
                value={credentials}
                onChange={(e) => setCredentials(e.target.value)}
                rows={5}
              />
              <p className="text-xs text-muted-foreground">
                Inclua todas as informações necessarias para acessar a conta.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeliverDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleDeliver} disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Enviar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Recebimento</DialogTitle>
            <DialogDescription>
              Ao confirmar, o pagamento será liberado para o vendedor.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Avaliação</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star 
                      className={`h-6 w-6 ${
                        star <= rating 
                          ? 'text-warning fill-warning' 
                          : 'text-muted'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Comentario (opcional)</Label>
              <Textarea
                placeholder="Como foi sua experiência?"
                value={review}
                onChange={(e) => setReview(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirm} disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dispute Dialog */}
      <Dialog open={showDisputeDialog} onOpenChange={setShowDisputeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Abrir Disputa</DialogTitle>
            <DialogDescription>
              Descreva o problema para nossa equipe analisar.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Motivo da Disputa</Label>
              <Textarea
                placeholder="Descreva o problema em detalhes..."
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                rows={4}
              />
            </div>
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Nossa equipe ira analisar o caso e entrar em contato. 
                O valor ficara retido até a resolução.
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDisputeDialog(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDispute} disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Abrir Disputa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
