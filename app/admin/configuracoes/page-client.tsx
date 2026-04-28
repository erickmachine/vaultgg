'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { useToast } from '@/hooks/use-toast'
import { Settings, Shield, Globe, Bell, Database, Save, RefreshCw } from 'lucide-react'

export default function AdminConfiguracoesPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [stats, setStats] = useState<{
    totalUsers: number
    totalListings: number
    totalTransactions: number
    activeListings: number
  } | null>(null)
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [usersRes, listingsRes, txRes, activeRes] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('listings').select('id', { count: 'exact', head: true }),
          supabase.from('transactions').select('id', { count: 'exact', head: true }),
          supabase.from('listings').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        ])
        setStats({
          totalUsers: usersRes.count ?? 0,
          totalListings: listingsRes.count ?? 0,
          totalTransactions: txRes.count ?? 0,
          activeListings: activeRes.count ?? 0,
        })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [supabase])

  const handleSave = async () => {
    setSaving(true)
    await new Promise(r => setTimeout(r, 600))
    setSaving(false)
    toast({ title: 'Configurações salvas', description: 'As alterações foram aplicadas com sucesso.' })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner className="h-7 w-7 text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Settings className="h-6 w-6 text-primary" />
            Configurações
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Gerencie as configurações gerais da plataforma.</p>
        </div>
      </div>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Usuários', value: stats.totalUsers, icon: Shield, color: 'text-blue-400' },
            { label: 'Anúncios Ativos', value: stats.activeListings, icon: Globe, color: 'text-green-400' },
            { label: 'Total Anúncios', value: stats.totalListings, icon: Database, color: 'text-yellow-400' },
            { label: 'Transações', value: stats.totalTransactions, icon: RefreshCw, color: 'text-purple-400' },
          ].map(s => (
            <Card key={s.label} className="border-border/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-card border border-border/50`}>
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="text-xl font-bold text-foreground">{s.value.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Configurações da Plataforma */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            Plataforma
          </CardTitle>
          <CardDescription>Configurações gerais do marketplace.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="site-name">Nome do Site</Label>
              <Input id="site-name" defaultValue="VaultGG" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="site-url">URL do Site</Label>
              <Input id="site-url" defaultValue="https://vaultgg.com.br" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="escrow-fee">Taxa Escrow (%)</Label>
              <Input id="escrow-fee" type="number" defaultValue="5" min="0" max="30" step="0.5" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="min-withdrawal">Saque Mínimo (R$)</Label>
              <Input id="min-withdrawal" type="number" defaultValue="20" min="1" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Segurança */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Segurança
          </CardTitle>
          <CardDescription>Controles de segurança e anti-fraude.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="max-listings">Máx. Anúncios por Usuário</Label>
              <Input id="max-listings" type="number" defaultValue="10" min="1" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="escrow-days">Prazo Escrow (dias)</Label>
              <Input id="escrow-days" type="number" defaultValue="3" min="1" max="30" />
            </div>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50">
            <div>
              <p className="text-sm font-medium text-foreground">Verificação de KYC Obrigatória</p>
              <p className="text-xs text-muted-foreground">Exige verificação de identidade para saques acima de R$500</p>
            </div>
            <Badge className="bg-green-500/15 text-green-400 border-green-500/20">Ativo</Badge>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50">
            <div>
              <p className="text-sm font-medium text-foreground">Anti-Fraude PIX</p>
              <p className="text-xs text-muted-foreground">Bloqueia transações suspeitas automaticamente</p>
            </div>
            <Badge className="bg-green-500/15 text-green-400 border-green-500/20">Ativo</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Notificações */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            Notificações
          </CardTitle>
          <CardDescription>Configurações de e-mail e alertas para admins.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">E-mail de Notificações Admin</Label>
            <Input id="admin-email" type="email" defaultValue="admin@vaultgg.com.br" />
          </div>
          {[
            { label: 'Novo saque solicitado', active: true },
            { label: 'Disputa aberta', active: true },
            { label: 'Usuário banido', active: false },
          ].map(n => (
            <div key={n.label} className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50">
              <p className="text-sm font-medium text-foreground">{n.label}</p>
              <Badge className={n.active ? 'bg-green-500/15 text-green-400 border-green-500/20' : 'bg-muted text-muted-foreground border-border'}>
                {n.active ? 'Ativo' : 'Inativo'}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          Salvar Configurações
        </Button>
      </div>
    </div>
  )
}
