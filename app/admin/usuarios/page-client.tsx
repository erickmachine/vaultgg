'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Search, MoreVertical, Shield, Ban, CheckCircle, Eye,
  Coins, Plus, Minus, AlertTriangle, Clock, XCircle,
  ShieldOff, Gavel, UserX, RotateCcw, Mail, Chrome,
  Users, ShieldCheck, CalendarDays, LogIn, Star,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatDistanceToNow, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

type User = {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  role: string
  is_verified: boolean
  is_banned: boolean
  vgg_points: number
  reputation_score: number
  total_sales: number
  total_purchases: number
  balance: number
  created_at: string
  punishment_type: string | null
  punishment_reason: string | null
  punishment_expires_at: string | null
  // auth enriched
  email: string | null
  auth_provider: string
  auth_providers: string[]
  last_sign_in: string | null
  email_confirmed: boolean
}

type VggModalState = {
  open: boolean
  user: User | null
  amount: string
  reason: string
  mode: 'credit' | 'debit'
  loading: boolean
  result: { success: boolean; message: string } | null
}

type PunishModalState = {
  open: boolean
  user: User | null
  type: 'mute' | 'restrict' | 'ban'
  reason: string
  duration: string
  loading: boolean
  result: { success: boolean; message: string } | null
}

const PUNISHMENT_LABELS: Record<string, { label: string; color: string; icon: React.ReactNode; description: string }> = {
  mute:     { label: 'Silenciado',  color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30',  icon: <ShieldOff className="h-3 w-3" />, description: 'Não pode enviar mensagens' },
  restrict: { label: 'Restrito',    color: 'text-orange-500 bg-orange-500/10 border-orange-500/30',  icon: <AlertTriangle className="h-3 w-3" />, description: 'Não pode vender nem comprar' },
  ban:      { label: 'Banido',      color: 'text-red-500 bg-red-500/10 border-red-500/30',           icon: <UserX className="h-3 w-3" />, description: 'Bloqueado da plataforma' },
}

const ROLE_STYLES: Record<string, string> = {
  admin:     'bg-red-500/20 text-red-400 border-red-500/30',
  moderator: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  user:      'bg-muted text-muted-foreground border-border',
}

const PROVIDER_ICON: Record<string, React.ReactNode> = {
  google: <Chrome className="h-3.5 w-3.5 text-blue-400" />,
  email:  <Mail className="h-3.5 w-3.5 text-muted-foreground" />,
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const supabase = createClient()

  const [vggModal, setVggModal] = useState<VggModalState>({
    open: false, user: null, amount: '', reason: '', mode: 'credit', loading: false, result: null,
  })
  const [punishModal, setPunishModal] = useState<PunishModalState>({
    open: false, user: null, type: 'restrict', reason: '', duration: '7', loading: false, result: null,
  })

  useEffect(() => { fetchUsers() }, [])

  async function fetchUsers() {
    setLoading(true)
    const res = await fetch('/api/admin/users')
    if (res.ok) setUsers(await res.json())
    setLoading(false)
  }

  async function updateUserRole(userId: string, role: 'user' | 'moderator' | 'admin') {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId)
    if (!error) setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u))
  }

  async function verifyUser(userId: string) {
    const { error } = await supabase.from('profiles')
      .update({ is_verified: true, verification_status: 'verified' }).eq('id', userId)
    if (!error) setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_verified: true } : u))
  }

  function openPunishModal(user: User) {
    setPunishModal({ open: true, user, type: 'restrict', reason: '', duration: '7', loading: false, result: null })
  }

  async function submitPunishment() {
    if (!punishModal.user || !punishModal.reason.trim()) return
    setPunishModal(prev => ({ ...prev, loading: true }))
    const expiresAt = punishModal.duration
      ? new Date(Date.now() + parseInt(punishModal.duration) * 86400000).toISOString()
      : null
    const update: Record<string, any> = {
      punishment_type: punishModal.type,
      punishment_reason: punishModal.reason,
      punishment_applied_at: new Date().toISOString(),
      punishment_expires_at: expiresAt,
      is_banned: punishModal.type === 'ban',
    }
    const { error } = await supabase.from('profiles').update(update).eq('id', punishModal.user.id)
    if (error) {
      setPunishModal(prev => ({ ...prev, loading: false, result: { success: false, message: error.message } }))
    } else {
      const durationLabel = punishModal.duration ? `${punishModal.duration} dia(s)` : 'permanente'
      await supabase.from('notifications').insert({
        user_id: punishModal.user!.id,
        type: 'punishment',
        title: punishModal.type === 'ban' ? 'Sua conta foi banida' : punishModal.type === 'restrict' ? 'Sua conta foi restrita' : 'Você foi silenciado',
        message: `Motivo: ${punishModal.reason}. Duração: ${durationLabel}.`,
        data: { punishment_type: punishModal.type }
      })
      setUsers(prev => prev.map(u => u.id === punishModal.user!.id ? { ...u, ...update } : u))
      setPunishModal(prev => ({ ...prev, loading: false, result: { success: true, message: `Punição aplicada a @${punishModal.user!.username}` } }))
    }
  }

  async function removePunishment(userId: string) {
    const { error } = await supabase.from('profiles').update({
      punishment_type: null, punishment_reason: null,
      punishment_expires_at: null, punishment_applied_at: null, is_banned: false,
    }).eq('id', userId)
    if (!error) {
      await supabase.from('notifications').insert({
        user_id: userId, type: 'punishment',
        title: 'Punição removida',
        message: 'Sua punição foi removida. Você pode usar a plataforma normalmente.',
        data: { punishment_type: 'removed' }
      })
      setUsers(prev => prev.map(u => u.id === userId ? {
        ...u, punishment_type: null, punishment_reason: null,
        punishment_expires_at: null, is_banned: false,
      } : u))
    }
  }

  function openVggModal(user: User, mode: 'credit' | 'debit') {
    setVggModal({ open: true, user, amount: '', reason: '', mode, loading: false, result: null })
  }

  async function submitVggPoints() {
    if (!vggModal.user || !vggModal.amount || !vggModal.reason) return
    const amount = parseInt(vggModal.amount)
    if (isNaN(amount) || amount <= 0) return
    setVggModal(prev => ({ ...prev, loading: true, result: null }))
    const finalAmount = vggModal.mode === 'debit' ? -amount : amount
    const res = await fetch('/api/admin/vgg-points', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: vggModal.user.id, amount: finalAmount, reason: vggModal.reason }),
    })
    const data = await res.json()
    if (res.ok) {
      setUsers(prev => prev.map(u => u.id === vggModal.user!.id ? { ...u, vgg_points: data.newBalance } : u))
      setVggModal(prev => ({ ...prev, loading: false, result: { success: true, message: `Saldo de @${data.username} atualizado para ${data.newBalance.toLocaleString()} pts` }, amount: '', reason: '' }))
    } else {
      setVggModal(prev => ({ ...prev, loading: false, result: { success: false, message: data.error || 'Erro desconhecido' } }))
    }
  }

  const presetAmounts = [100, 300, 500, 1000, 2000, 5000]

  function filterUsers(list: User[]) {
    const q = search.toLowerCase()
    return list.filter(u =>
      u.username?.toLowerCase().includes(q) ||
      u.display_name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    )
  }

  const allUsers = filterUsers(users)
  const staffUsers = filterUsers(users.filter(u => u.role === 'admin' || u.role === 'moderator'))
  const punishedUsers = filterUsers(users.filter(u => u.punishment_type && !(u.punishment_expires_at && new Date(u.punishment_expires_at) < new Date())))

  function UserCard({ user }: { user: User }) {
    const punishInfo = user.punishment_type ? PUNISHMENT_LABELS[user.punishment_type] : null
    const isExpired = user.punishment_expires_at && new Date(user.punishment_expires_at) < new Date()
    const activePunish = punishInfo && !isExpired

    return (
      <div className={cn(
        "rounded-xl border p-4 transition-colors",
        activePunish ? "border-red-500/20 bg-red-500/5" : "border-border hover:bg-accent/20"
      )}>
        <div className="flex items-start justify-between gap-3">
          {/* Avatar + nome + badges */}
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="h-11 w-11 shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-base border border-primary/20">
              {user.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              {/* Nome + role badge */}
              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                <span className="font-semibold text-foreground text-sm">{user.display_name || user.username}</span>
                {user.is_verified && <CheckCircle className="h-3.5 w-3.5 text-primary shrink-0" />}
                <Badge className={cn("text-[10px] h-5 px-1.5 border", ROLE_STYLES[user.role || 'user'])}>
                  {user.role === 'admin' ? 'Admin' : user.role === 'moderator' ? 'Mod' : 'Usuário'}
                </Badge>
                {activePunish && (
                  <span className={cn("inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border", punishInfo!.color)}>
                    {punishInfo!.icon} {punishInfo!.label}
                  </span>
                )}
              </div>

              {/* Username */}
              <p className="text-xs text-muted-foreground">@{user.username}</p>

              {/* Email + provider */}
              {user.email && (
                <div className="flex items-center gap-1.5 mt-1">
                  {PROVIDER_ICON[user.auth_provider] ?? PROVIDER_ICON['email']}
                  <span className="text-xs text-muted-foreground truncate max-w-[200px]">{user.email}</span>
                  {user.auth_provider === 'google' && (
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 rounded-full">Google</span>
                  )}
                </div>
              )}

              {/* Informações adicionais */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
                {/* Data de criação */}
                <div className="flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  <span>Criou em {format(new Date(user.created_at), "dd/MM/yyyy", { locale: ptBR })}</span>
                </div>
                {/* Último login */}
                {user.last_sign_in && (
                  <div className="flex items-center gap-1">
                    <LogIn className="h-3 w-3" />
                    <span>Visto {formatDistanceToNow(new Date(user.last_sign_in), { addSuffix: true, locale: ptBR })}</span>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/20">
                  <Coins className="h-3 w-3 text-yellow-500" />
                  <span className="text-xs font-semibold text-yellow-500">{(user.vgg_points ?? 0).toLocaleString()} pts</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="h-3 w-3" />
                  <span>Rep: {user.reputation_score ?? 0}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {user.total_sales ?? 0} vendas · {user.total_purchases ?? 0} compras
                </div>
                <div className="text-xs text-muted-foreground">
                  Saldo: R$ {Number(user.balance ?? 0).toFixed(2)}
                </div>
              </div>

              {/* Punição ativa */}
              {activePunish && user.punishment_reason && (
                <p className="text-[11px] text-red-400/80 mt-1.5 italic">
                  Motivo: {user.punishment_reason}
                  {user.punishment_expires_at && (
                    <span className="ml-2 not-italic text-muted-foreground">
                      · Expira {formatDistanceToNow(new Date(user.punishment_expires_at), { addSuffix: true, locale: ptBR })}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Ações */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <Link href={`/perfil/${user.username}`}>
                  <Eye className="mr-2 h-4 w-4" />Ver Perfil
                </Link>
              </DropdownMenuItem>
              {!user.is_verified && (
                <DropdownMenuItem onClick={() => verifyUser(user.id)}>
                  <CheckCircle className="mr-2 h-4 w-4 text-primary" />Verificar Usuário
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => updateUserRole(user.id, 'moderator')}>
                <Shield className="mr-2 h-4 w-4 text-purple-400" />Tornar Moderador
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateUserRole(user.id, 'admin')}>
                <Shield className="mr-2 h-4 w-4 text-red-400" />Tornar Admin
              </DropdownMenuItem>
              {user.role !== 'user' && (
                <DropdownMenuItem onClick={() => updateUserRole(user.id, 'user')}>
                  <UserX className="mr-2 h-4 w-4 text-muted-foreground" />Remover Cargo
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => openVggModal(user, 'credit')}>
                <Plus className="mr-2 h-4 w-4 text-green-500" />Creditar VGG Points
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openVggModal(user, 'debit')}>
                <Minus className="mr-2 h-4 w-4 text-red-400" />Debitar VGG Points
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => openPunishModal(user)}
                className="text-orange-500 focus:text-orange-500 focus:bg-orange-500/10"
              >
                <Gavel className="mr-2 h-4 w-4" />Punir Usuário
              </DropdownMenuItem>
              {user.punishment_type && (
                <DropdownMenuItem
                  onClick={() => removePunishment(user.id)}
                  className="text-green-500 focus:text-green-500 focus:bg-green-500/10"
                >
                  <RotateCcw className="mr-2 h-4 w-4" />Remover Punição
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    )
  }

  function UserList({ list }: { list: User[] }) {
    if (loading) return <p className="text-center text-muted-foreground py-10 text-sm">Carregando...</p>
    if (list.length === 0) return <p className="text-center text-muted-foreground py-10 text-sm">Nenhum usuário encontrado.</p>
    return (
      <div className="space-y-2">
        {list.map(u => <UserCard key={u.id} user={u} />)}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Gerenciar Usuários</h1>
        <p className="text-sm text-muted-foreground">Gerencie usuários, punições e permissões da plataforma</p>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: users.length, icon: <Users className="h-4 w-4" />, color: 'text-foreground' },
          { label: 'Admins & Mods', value: staffUsers.length, icon: <ShieldCheck className="h-4 w-4" />, color: 'text-purple-400' },
          { label: 'Punidos', value: users.filter(u => u.punishment_type && !(u.punishment_expires_at && new Date(u.punishment_expires_at) < new Date())).length, icon: <Ban className="h-4 w-4" />, color: 'text-red-400' },
          { label: 'Via Google', value: users.filter(u => u.auth_provider === 'google').length, icon: <Chrome className="h-4 w-4" />, color: 'text-blue-400' },
        ].map(stat => (
          <Card key={stat.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={cn("shrink-0", stat.color)}>{stat.icon}</div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className={cn("text-xl font-bold", stat.color)}>{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Busca */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por usuário, nome ou email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Abas */}
      <Tabs defaultValue="todos">
        <TabsList className="mb-4">
          <TabsTrigger value="todos">Todos ({allUsers.length})</TabsTrigger>
          <TabsTrigger value="staff">Admins & Mods ({staffUsers.length})</TabsTrigger>
          <TabsTrigger value="punidos">Punidos ({punishedUsers.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="todos"><UserList list={allUsers} /></TabsContent>
        <TabsContent value="staff"><UserList list={staffUsers} /></TabsContent>
        <TabsContent value="punidos"><UserList list={punishedUsers} /></TabsContent>
      </Tabs>

      {/* Modal VGG Points */}
      <Dialog open={vggModal.open} onOpenChange={o => !o && setVggModal(prev => ({ ...prev, open: false, result: null }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className={cn("flex items-center gap-2", vggModal.mode === 'credit' ? 'text-green-500' : 'text-red-400')}>
              {vggModal.mode === 'credit' ? <Plus className="h-5 w-5" /> : <Minus className="h-5 w-5" />}
              {vggModal.mode === 'credit' ? 'Creditar' : 'Debitar'} VGG Points
            </DialogTitle>
            <DialogDescription>
              {vggModal.user && <>Usuário: <strong>@{vggModal.user.username}</strong> · Saldo atual: <strong>{(vggModal.user.vgg_points ?? 0).toLocaleString()} pts</strong></>}
            </DialogDescription>
          </DialogHeader>
          {vggModal.result ? (
            <div className={cn("rounded-xl p-4 text-sm font-medium", vggModal.result.success ? "bg-green-500/10 border border-green-500/30 text-green-400" : "bg-red-500/10 border border-red-500/30 text-red-400")}>
              {vggModal.result.message}
            </div>
          ) : (
            <div className="space-y-4 py-1">
              <div className="space-y-2">
                <Label>Valor predefinido</Label>
                <div className="flex flex-wrap gap-2">
                  {presetAmounts.map(v => (
                    <button key={v} type="button" onClick={() => setVggModal(prev => ({ ...prev, amount: String(v) }))}
                      className={cn("px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors",
                        vggModal.amount === String(v) ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-accent")}>
                      {v.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Quantidade personalizada</Label>
                <Input type="number" placeholder="Ex: 750" value={vggModal.amount} onChange={e => setVggModal(prev => ({ ...prev, amount: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Motivo <span className="text-red-500">*</span></Label>
                <Input placeholder="Ex: Bônus de boas-vindas" value={vggModal.reason} onChange={e => setVggModal(prev => ({ ...prev, reason: e.target.value }))} />
              </div>
            </div>
          )}
          <DialogFooter>
            {vggModal.result ? (
              <Button onClick={() => setVggModal(prev => ({ ...prev, result: null, open: false }))}>Fechar</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setVggModal(prev => ({ ...prev, open: false }))}>Cancelar</Button>
                <Button onClick={submitVggPoints} disabled={vggModal.loading || !vggModal.amount || !vggModal.reason}
                  className={vggModal.mode === 'credit' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}>
                  {vggModal.loading ? 'Processando...' : vggModal.mode === 'credit' ? 'Creditar' : 'Debitar'}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Punir */}
      <Dialog open={punishModal.open} onOpenChange={o => !o && setPunishModal(prev => ({ ...prev, open: false, result: null }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-500">
              <Gavel className="h-5 w-5" />Punir Usuário
            </DialogTitle>
            <DialogDescription>
              {punishModal.user && <>Aplicar punição a <strong>@{punishModal.user.username}</strong></>}
            </DialogDescription>
          </DialogHeader>
          {punishModal.result ? (
            <div className={cn("rounded-xl p-4 text-sm font-medium", punishModal.result.success ? "bg-green-500/10 border border-green-500/30 text-green-400" : "bg-red-500/10 border border-red-500/30 text-red-400")}>
              {punishModal.result.message}
            </div>
          ) : (
            <div className="space-y-4 py-1">
              <div className="space-y-2">
                <Label>Tipo de Punição</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.entries(PUNISHMENT_LABELS) as [string, typeof PUNISHMENT_LABELS[string]][]).map(([key, info]) => (
                    <button key={key} type="button"
                      onClick={() => setPunishModal(prev => ({ ...prev, type: key as any }))}
                      className={cn("flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-medium transition-colors",
                        punishModal.type === key ? info.color : "border-border text-muted-foreground hover:bg-accent")}>
                      {info.icon}<span>{info.label}</span>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{PUNISHMENT_LABELS[punishModal.type]?.description}</p>
              </div>
              <div className="space-y-1.5">
                <Label>Motivo <span className="text-red-500">*</span></Label>
                <Textarea placeholder="Descreva o motivo..." value={punishModal.reason}
                  onChange={e => setPunishModal(prev => ({ ...prev, reason: e.target.value }))}
                  className="resize-none h-20 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label>Duração</Label>
                <div className="flex flex-wrap gap-2">
                  {[['1', '1 dia'], ['3', '3 dias'], ['7', '7 dias'], ['30', '30 dias'], ['', 'Permanente']].map(([val, label]) => (
                    <button key={label} type="button"
                      onClick={() => setPunishModal(prev => ({ ...prev, duration: val }))}
                      className={cn("px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors",
                        punishModal.duration === val ? "bg-orange-500 text-white border-orange-500" : "border-border text-muted-foreground hover:bg-accent")}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            {punishModal.result ? (
              <Button onClick={() => setPunishModal(prev => ({ ...prev, result: null, open: false }))}>Fechar</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setPunishModal(prev => ({ ...prev, open: false }))}>Cancelar</Button>
                <Button onClick={submitPunishment} disabled={punishModal.loading || !punishModal.reason.trim()}
                  className="bg-orange-600 hover:bg-orange-700">
                  {punishModal.loading ? 'Aplicando...' : 'Aplicar Punição'}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
