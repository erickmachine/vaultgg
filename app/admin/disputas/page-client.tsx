'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { AlertTriangle, CheckCircle, XCircle, Eye } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Dispute {
  id: string
  transaction_id: string
  opened_by: string
  reason: string
  description: string
  status: 'open' | 'under_review' | 'resolved_buyer' | 'resolved_seller' | 'closed'
  admin_notes: string | null
  created_at: string
  transaction: {
    id: string
    amount: number
    listing: { title: string }
    buyer: { username: string }
    seller: { username: string }
  }
  opener: { username: string }
}

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null)
  const [adminNotes, setAdminNotes] = useState('')
  const [resolving, setResolving] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    fetchDisputes()
  }, [])

  async function fetchDisputes() {
    setLoading(true)
    const { data } = await supabase
      .from('disputes')
      .select(`
        *,
        transaction:transactions(
          id,
          amount,
          listing:listings(title),
          buyer:profiles!transactions_buyer_id_fkey(username),
          seller:profiles!transactions_seller_id_fkey(username)
        ),
        opener:profiles!disputes_opened_by_fkey(username)
      `)
      .order('created_at', { ascending: false })
    
    setDisputes((data as unknown as Dispute[]) || [])
    setLoading(false)
  }

  async function resolveDispute(disputeId: string, resolution: 'resolved_buyer' | 'resolved_seller' | 'closed') {
    setResolving(true)
    
    const { error } = await supabase
      .from('disputes')
      .update({ 
        status: resolution, 
        admin_notes: adminNotes,
        resolved_at: new Date().toISOString()
      })
      .eq('id', disputeId)

    if (!error) {
      // If resolved for buyer, refund the transaction
      if (resolution === 'resolved_buyer' && selectedDispute) {
        await supabase
          .from('transactions')
          .update({ status: 'cancelled' })
          .eq('id', selectedDispute.transaction_id)
      }
      // If resolved for seller, complete the transaction
      else if (resolution === 'resolved_seller' && selectedDispute) {
        await supabase
          .from('transactions')
          .update({ status: 'completed' })
          .eq('id', selectedDispute.transaction_id)
      }

      fetchDisputes()
      setSelectedDispute(null)
      setAdminNotes('')
    }
    
    setResolving(false)
  }

  const statusConfig: Record<string, { label: string; color: string; icon: typeof AlertTriangle }> = {
    open: { label: 'Aberta', color: 'bg-yellow-500/20 text-yellow-500', icon: AlertTriangle },
    under_review: { label: 'Em Analise', color: 'bg-blue-500/20 text-blue-500', icon: Eye },
    resolved_buyer: { label: 'Comprador Ganhou', color: 'bg-green-500/20 text-green-500', icon: CheckCircle },
    resolved_seller: { label: 'Vendedor Ganhou', color: 'bg-green-500/20 text-green-500', icon: CheckCircle },
    closed: { label: 'Fechada', color: 'bg-muted text-muted-foreground', icon: XCircle },
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Gerenciar Disputas</h1>
        <p className="text-muted-foreground">Resolva disputas entre compradores e vendedores</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Disputas ({disputes.filter(d => d.status === 'open' || d.status === 'under_review').length} pendentes)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Carregando...</p>
          ) : disputes.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhuma disputa encontrada</p>
          ) : (
            <div className="space-y-4">
              {disputes.map((dispute) => {
                const status = statusConfig[dispute.status] || statusConfig.open
                const StatusIcon = status.icon

                return (
                  <div
                    key={dispute.id}
                    className="rounded-lg border border-border p-4 hover:bg-accent/50"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={status.color}>
                            <StatusIcon className="mr-1 h-3 w-3" />
                            {status.label}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(dispute.created_at), { addSuffix: true, locale: ptBR })}
                          </span>
                        </div>
                        
                        <h3 className="font-medium text-foreground mb-1">
                          {dispute.transaction?.listing?.title || 'Anúncio removido'}
                        </h3>
                        
                        <p className="text-sm text-muted-foreground mb-2">
                          Valor: R$ {dispute.transaction?.amount?.toLocaleString('pt-BR')} | 
                          Comprador: @{dispute.transaction?.buyer?.username} | 
                          Vendedor: @{dispute.transaction?.seller?.username}
                        </p>

                        <div className="bg-muted/50 rounded-lg p-3 mt-2">
                          <p className="text-sm font-medium text-foreground">Motivo: {dispute.reason}</p>
                          <p className="text-sm text-muted-foreground mt-1">{dispute.description}</p>
                        </div>

                        {dispute.admin_notes && (
                          <div className="bg-primary/10 rounded-lg p-3 mt-2">
                            <p className="text-sm font-medium text-primary">Notas do Admin:</p>
                            <p className="text-sm text-foreground">{dispute.admin_notes}</p>
                          </div>
                        )}
                      </div>

                      {(dispute.status === 'open' || dispute.status === 'under_review') && (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              onClick={() => setSelectedDispute(dispute)}
                            >
                              Resolver
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                              <DialogTitle>Resolver Disputa</DialogTitle>
                              <DialogDescription>
                                Escolha a favor de quem resolver está disputa
                              </DialogDescription>
                            </DialogHeader>
                            
                            <div className="space-y-4 py-4">
                              <Textarea
                                placeholder="Notas do administrador (opcional)..."
                                value={adminNotes}
                                onChange={(e) => setAdminNotes(e.target.value)}
                                rows={3}
                              />

                              <div className="flex flex-col gap-2">
                                <Button
                                  onClick={() => resolveDispute(dispute.id, 'resolved_buyer')}
                                  disabled={resolving}
                                  className="w-full"
                                >
                                  <CheckCircle className="mr-2 h-4 w-4" />
                                  Favor do Comprador (Reembolso)
                                </Button>
                                <Button
                                  onClick={() => resolveDispute(dispute.id, 'resolved_seller')}
                                  disabled={resolving}
                                  variant="outline"
                                  className="w-full"
                                >
                                  <CheckCircle className="mr-2 h-4 w-4" />
                                  Favor do Vendedor (Liberar)
                                </Button>
                                <Button
                                  onClick={() => resolveDispute(dispute.id, 'closed')}
                                  disabled={resolving}
                                  variant="ghost"
                                  className="w-full"
                                >
                                  <XCircle className="mr-2 h-4 w-4" />
                                  Fechar sem Acao
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
