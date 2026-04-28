export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import {
  Users,
  ShoppingBag,
  DollarSign,
  AlertTriangle,
  FileCheck,
  TrendingUp,
  MessageSquare,
  BookOpen,
  ArrowRight,
  Activity,
} from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createClient()

  const [
    { count: totalUsers },
    { count: totalListings },
    { count: activeListings },
    { count: pendingDisputes },
    { count: pendingVerifications },
    { count: openChamados },
    { data: recentTransactions },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('listings').select('*', { count: 'exact', head: true }),
    supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('disputes').select('*', { count: 'exact', head: true }).eq('status', 'open'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('verification_status', 'pending'),
    supabase.from('support_tickets').select('*', { count: 'exact', head: true }).eq('status', 'open'),
    supabase
      .from('transactions')
      .select('id, amount, status, created_at, buyer:profiles!transactions_buyer_id_fkey(username), listing:listings(title)')
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  const { data: completedTx } = await supabase
    .from('transactions')
    .select('amount')
    .eq('status', 'completed')

  const totalRevenue = completedTx?.reduce((sum, t) => sum + (t.amount || 0), 0) || 0

  const stats = [
    { label: 'Usuários', value: totalUsers || 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-400/10', href: '/admin/usuários' },
    { label: 'Anúncios Ativos', value: activeListings || 0, icon: ShoppingBag, color: 'text-emerald-400', bg: 'bg-emerald-400/10', href: '/admin/anúncios' },
    { label: 'Total Anúncios', value: totalListings || 0, icon: TrendingUp, color: 'text-primary', bg: 'bg-primary/10', href: '/admin/anúncios' },
    { label: 'Receita Total', value: `R$ ${totalRevenue.toLocaleString('pt-BR')}`, icon: DollarSign, color: 'text-yellow-400', bg: 'bg-yellow-400/10', href: '#' },
    { label: 'Disputas Abertas', value: pendingDisputes || 0, icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-400/10', href: '/admin/disputas' },
    { label: 'Verificações', value: pendingVerifications || 0, icon: FileCheck, color: 'text-violet-400', bg: 'bg-violet-400/10', href: '/admin/verificações' },
    { label: 'Chamados Abertos', value: openChamados || 0, icon: MessageSquare, color: 'text-orange-400', bg: 'bg-orange-400/10', href: '/admin/chamados' },
  ]

  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: 'Pendente', className: 'bg-yellow-500/15 text-yellow-400' },
    paid: { label: 'Pago', className: 'bg-blue-500/15 text-blue-400' },
    escrow: { label: 'Em Escrow', className: 'bg-violet-500/15 text-violet-400' },
    delivered: { label: 'Entregue', className: 'bg-cyan-500/15 text-cyan-400' },
    completed: { label: 'Concluido', className: 'bg-emerald-500/15 text-emerald-400' },
    cancelled: { label: 'Cancelado', className: 'bg-red-500/15 text-red-400' },
    disputed: { label: 'Em Disputa', className: 'bg-orange-500/15 text-orange-400' },
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Visao geral operacional da plataforma VaultGG</p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-xs font-medium text-emerald-400">Sistema Operacional</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="hover:border-border transition-colors cursor-pointer h-full">
              <CardContent className="p-4">
                <div className={`inline-flex rounded-lg p-2 ${stat.bg} mb-3`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
              </CardContent>
            </Card>
          </Link>
        ))}

        {/* Documentos card */}
        <Link href="/admin/documentos">
          <Card className="hover:border-amber-500/40 border-amber-500/20 bg-amber-500/5 transition-colors cursor-pointer h-full">
            <CardContent className="p-4">
              <div className="inline-flex rounded-lg p-2 bg-amber-500/15 mb-3">
                <BookOpen className="h-4 w-4 text-amber-400" />
              </div>
              <p className="text-sm font-bold text-amber-400">Documentos</p>
              <p className="text-xs text-muted-foreground mt-0.5">Normas e clausulas</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Transações Recentes</CardTitle>
          <Link
            href="/admin/saques"
            className="flex items-center gap-1 text-xs text-primary hover:underline"
          >
            Ver todas
            <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {recentTransactions && recentTransactions.length > 0 ? (
            <div className="divide-y divide-border/50">
              {recentTransactions.map((tx) => {
                const status = statusConfig[tx.status] ?? { label: tx.status, className: 'bg-muted text-muted-foreground' }
                return (
                  <div key={tx.id} className="flex items-center gap-3 px-4 sm:px-6 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {(tx.listing as { title?: string })?.title || 'Anúncio removido'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        @{(tx.buyer as { username?: string })?.username || 'usuário'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-sm font-bold text-foreground">
                        R$ {tx.amount?.toLocaleString('pt-BR')}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${status.className}`}>
                        {status.label}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-center text-sm text-muted-foreground py-10">
              Nenhuma transação encontrada
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
