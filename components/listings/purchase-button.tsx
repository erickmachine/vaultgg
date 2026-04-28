"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createClient } from "@/lib/supabase/client"
import { createCheckoutSession } from "@/app/actions/stripe"
import { Loader2, ShoppingCart, Lock, AlertCircle, CreditCard } from "lucide-react"

interface PurchaseButtonProps {
  listingId: string
  sellerId: string
  price: number
  isLoggedIn: boolean
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(price)
}

export function PurchaseButton({ listingId, sellerId, price, isLoggedIn }: PurchaseButtonProps) {
  const router = useRouter()
  const [showDialog, setShowDialog] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePurchase = async () => {
    if (!isLoggedIn) {
      router.push(`/auth/login?redirect=/anuncio/${listingId}`)
      return
    }

    setShowDialog(true)
    setError(null)
  }

  const confirmPurchase = async () => {
    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        throw new Error("Voce precisa estar logado para comprar")
      }

      // Check if user is trying to buy their own listing
      if (user.id === sellerId) {
        throw new Error("Voce não pode comprar seu proprio anúncio")
      }

      // Check if listing is still available
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('status, seller_id')
        .eq('id', listingId)
        .single()

      if (listingError || !listing) {
        throw new Error("Anúncio não encontrado")
      }

      if (listing.status !== 'active') {
        throw new Error("Este anúncio não está mais disponível")
      }

      // Create transaction with pending status
      const { data: transaction, error: txError } = await supabase
        .from('transactions')
        .insert({
          listing_id: listingId,
          buyer_id: user.id,
          seller_id: listing.seller_id,
          amount: price,
          platform_fee: price * 0.10, // 10% fee
          status: 'pending'
        })
        .select('id')
        .single()

      if (txError) {
        console.error("Transaction error:", txError)
        throw new Error("Erro ao criar transação. Por favor, tente novamente.")
      }

      // Create Stripe checkout session
      const result = await createCheckoutSession(listingId, transaction.id)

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
      console.error("Purchase error:", err)
      setError(err instanceof Error ? err.message : "Ocorreu um erro ao processar a compra. Tente novamente.")
      setLoading(false)
    }
  }

  return (
    <>
      <Button 
        size="lg" 
        className="w-full" 
        onClick={handlePurchase}
      >
        <ShoppingCart className="mr-2 h-5 w-5" />
        Comprar Agora
      </Button>

      <Dialog open={showDialog} onOpenChange={(open) => {
        if (!loading) setShowDialog(open)
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar Compra</DialogTitle>
            <DialogDescription>
              Você será redirecionado para o pagamento seguro.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <span className="text-muted-foreground">Total</span>
              <span className="text-2xl font-bold text-primary">
                {formatPrice(price)}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-primary/10 flex items-start gap-3">
              <Lock className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-foreground">Pagamento Seguro</p>
                <p className="text-muted-foreground mt-1">
                  Processado pelo Stripe. Seu dinheiro fica retido em escrow 
                  até você confirmar o recebimento da conta.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 py-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CreditCard className="h-4 w-4" />
                <span>Cartao</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
                </svg>
                <span>PIX</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4V6h16v12z"/>
                </svg>
                <span>Boleto</span>
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-lg bg-destructive/10 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowDialog(false)}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button 
              onClick={confirmPurchase} 
              disabled={loading}
              className="w-full sm:w-auto"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Redirecionando...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Ir para Pagamento
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
