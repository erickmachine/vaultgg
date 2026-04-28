"use client"

export const dynamic = 'force-dynamic'

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { 
  Search,
  ArrowDownToLine, 
  Clock, 
  CheckCircle2, 
  XCircle,
  Loader2,
  Banknote,
  User,
  Copy,
  Check
} from "lucide-react"

interface Withdrawal {
  id: string
  seller_id: string
  amount: number
  status: 'pending' | 'processing' | 'completed' | 'rejected'
  pix_key: string
  pix_key_type: string
  created_at: string
  processed_at: string | null
  admin_notes: string | null
  seller: {
    display_name: string
    email: string
  }
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Pendente", variant: "secondary" },
  processing: { label: "Processando", variant: "default" },
  completed: { label: "Concluido", variant: "default" },
  rejected: { label: "Rejeitado", variant: "destructive" },
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("pending")
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null)
  const [adminNotes, setAdminNotes] = useState("")
  const [processing, setProcessing] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    loadWithdrawals()
  }, [statusFilter])

  async function loadWithdrawals() {
    setLoading(true)
    try {
      // First get withdrawals
      let query = supabase
        .from('withdrawals')
        .select('*')
        .order('created_at', { ascending: false })

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }

      const { data: withdrawalsData, error: withdrawalsError } = await query

      console.log('[v0] Withdrawals raw data:', withdrawalsData, withdrawalsError)

      if (withdrawalsError) throw withdrawalsError

      // Then get seller info for each withdrawal
      const withdrawalsWithSeller = await Promise.all(
        (withdrawalsData || []).map(async (w) => {
          const { data: sellerData } = await supabase
            .from('profiles')
            .select('display_name, email')
            .eq('id', w.seller_id)
            .single()
          
          return {
            ...w,
            seller: sellerData
          }
        })
      )

      setWithdrawals(withdrawalsWithSeller)
    } catch (err) {
      console.error('Error loading withdrawals:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleApprove(withdrawal: Withdrawal) {
    setProcessing(true)
    try {
      const { error } = await supabase
        .from('withdrawals')
        .update({
          status: 'completed',
          processed_at: new Date().toISOString(),
          admin_notes: adminNotes || 'Pagamento realizado via PIX'
        })
        .eq('id', withdrawal.id)

      if (error) throw error

      // Send notification to user
      await supabase.from('notifications').insert({
        user_id: withdrawal.seller_id,
        type: 'withdrawal',
        title: 'Saque aprovado!',
        message: `Seu saque de R$ ${withdrawal.amount.toFixed(2)} foi processado com sucesso.`,
        data: { withdrawal_id: withdrawal.id }
      })

      setSelectedWithdrawal(null)
      setAdminNotes("")
      loadWithdrawals()
    } catch (err) {
      console.error('Error approving withdrawal:', err)
    } finally {
      setProcessing(false)
    }
  }

  async function handleReject(withdrawal: Withdrawal) {
    if (!adminNotes.trim()) {
      alert('Por favor, informe o motivo da rejeicao')
      return
    }

    setProcessing(true)
    try {
      // Refund balance to user
      const { data: profile } = await supabase
        .from('profiles')
        .select('balance')
        .eq('id', withdrawal.seller_id)
        .single()

      await supabase
        .from('profiles')
        .update({ balance: (profile?.balance || 0) + withdrawal.amount })
        .eq('id', withdrawal.seller_id)

      // Update withdrawal status
      const { error } = await supabase
        .from('withdrawals')
        .update({
          status: 'rejected',
          processed_at: new Date().toISOString(),
          admin_notes: adminNotes
        })
        .eq('id', withdrawal.id)

      if (error) throw error

      // Send notification to user
      await supabase.from('notifications').insert({
        user_id: withdrawal.seller_id,
        type: 'withdrawal',
        title: 'Saque rejeitado',
        message: `Seu saque de R$ ${withdrawal.amount.toFixed(2)} foi rejeitado. Motivo: ${adminNotes}. O valor foi devolvido ao seu saldo.`,
        data: { withdrawal_id: withdrawal.id }
      })

      setSelectedWithdrawal(null)
      setAdminNotes("")
      loadWithdrawals()
    } catch (err) {
      console.error('Error rejecting withdrawal:', err)
    } finally {
      setProcessing(false)
    }
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text)
    setCopiedKey(id)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const filteredWithdrawals = withdrawals.filter(w => {
    if (!searchQuery) return true
    const search = searchQuery.toLowerCase()
    return (
w.seller?.display_name?.toLowerCase().includes(search) ||
        w.seller?.email?.toLowerCase().includes(search) ||
      w.pix_key.toLowerCase().includes(search)
    )
  })

  const stats = {
    pending: withdrawals.filter(w => w.status === 'pending').length,
    totalPending: withdrawals.filter(w => w.status === 'pending').reduce((sum, w) => sum + w.amount, 0),
    todayProcessed: withdrawals.filter(w => 
      w.status === 'completed' && 
      new Date(w.processed_at || '').toDateString() === new Date().toDateString()
    ).reduce((sum, w) => sum + w.amount, 0)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Gerenciar Saques</h1>
        <p className="text-muted-foreground">Processe e gerencie solicitações de saque</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Saques Pendentes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-foreground">{stats.pending}</p>
            <p className="text-sm text-muted-foreground">
              R$ {stats.totalPending.toFixed(2)} a processar
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Processado Hoje
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-500">
              R$ {stats.todayProcessed.toFixed(2)}
            </p>
            <p className="text-sm text-muted-foreground">
              Saques pagos hoje
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Banknote className="h-4 w-4" />
              Total Processado
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-foreground">
              R$ {withdrawals
                .filter(w => w.status === 'completed')
                .reduce((sum, w) => sum + w.amount, 0)
                .toFixed(2)}
            </p>
            <p className="text-sm text-muted-foreground">
              Total de saques pagos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por usuário ou chave PIX..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList>
                <TabsTrigger value="pending">Pendentes</TabsTrigger>
                <TabsTrigger value="processing">Processando</TabsTrigger>
                <TabsTrigger value="completed">Concluidos</TabsTrigger>
                <TabsTrigger value="rejected">Rejeitados</TabsTrigger>
                <TabsTrigger value="all">Todos</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {/* Withdrawals List */}
      <Card>
        <CardHeader>
          <CardTitle>Solicitações de Saque</CardTitle>
          <CardDescription>
            {filteredWithdrawals.length} solicitação(oes) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredWithdrawals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ArrowDownToLine className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma solicitação encontrada</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWithdrawals.map((withdrawal) => (
                <div
                  key={withdrawal.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border border-border gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {withdrawal.seller?.display_name || 'Usuário'}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">
                        {withdrawal.seller?.email}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {withdrawal.pix_key_type.toUpperCase()}
                        </Badge>
                        <code className="text-xs bg-muted px-2 py-0.5 rounded">
                          {withdrawal.pix_key}
                        </code>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => copyToClipboard(withdrawal.pix_key, withdrawal.id)}
                        >
                          {copiedKey === withdrawal.id ? (
                            <Check className="h-3 w-3 text-green-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 sm:ml-auto">
                    <div className="text-right">
                      <p className="font-bold text-lg text-foreground">
                        R$ {withdrawal.amount.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(withdrawal.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                      <Badge variant={statusConfig[withdrawal.status]?.variant || 'secondary'}>
                        {statusConfig[withdrawal.status]?.label || withdrawal.status}
                      </Badge>
                    </div>

                    {withdrawal.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => setSelectedWithdrawal(withdrawal)}
                        >
                          Processar
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Process Dialog */}
      <Dialog open={!!selectedWithdrawal} onOpenChange={(open) => !open && setSelectedWithdrawal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Processar Saque</DialogTitle>
            <DialogDescription>
              Revise os dados e processe o pagamento via PIX
            </DialogDescription>
          </DialogHeader>

          {selectedWithdrawal && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Usuário:</span>
                  <span className="font-medium">{selectedWithdrawal.seller?.display_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Valor:</span>
                  <span className="font-bold text-lg text-primary">R$ {selectedWithdrawal.amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tipo PIX:</span>
                  <span className="font-medium">{selectedWithdrawal.pix_key_type.toUpperCase()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Chave PIX:</span>
                  <div className="flex items-center gap-2">
                    <code className="bg-background px-2 py-1 rounded text-sm">
                      {selectedWithdrawal.pix_key}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => copyToClipboard(selectedWithdrawal.pix_key, 'dialog')}
                    >
                      {copiedKey === 'dialog' ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground">
                  Observações (opcional para aprovar, obrigatório para rejeitar)
                </label>
                <Textarea
                  placeholder="Ex: Pagamento realizado - Comprovante #123"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="mt-2"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="destructive"
              onClick={() => selectedWithdrawal && handleReject(selectedWithdrawal)}
              disabled={processing}
            >
              {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
              Rejeitar
            </Button>
            <Button
              onClick={() => selectedWithdrawal && handleApprove(selectedWithdrawal)}
              disabled={processing}
            >
              {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              Aprovar e Marcar como Pago
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
