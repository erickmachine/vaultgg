"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Lock, Zap, Eye, EyeOff, Trash2, CheckCircle, Loader2 } from "lucide-react"

interface AutoDeliveryFormProps {
  listingId: string
  initialEnabled?: boolean
}

interface Credentials {
  username: string
  password: string
  email: string
  email_password: string
  extra: string
}

const EMPTY: Credentials = { username: "", password: "", email: "", email_password: "", extra: "" }

export function AutoDeliveryForm({ listingId }: AutoDeliveryFormProps) {
  const [enabled, setEnabled] = useState(false)
  const [wasSaved, setWasSaved] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [showPasswords, setShowPasswords] = useState(false)
  const [credentials, setCredentials] = useState<Credentials>(EMPTY)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  // Carrega estado real diretamente do Supabase (sem depender de API route de autenticação)
  useEffect(() => {
    if (!listingId) return
    setFetching(true)

    supabase
      .from("listings")
      .select("has_auto_delivery, auto_delivery_encrypted")
      .eq("id", listingId)
      .single()
      .then(({ data, error }) => {
        if (error) return // coluna pode não existir ainda — ignora e mostra o form zerado
        if (data?.has_auto_delivery) {
          setEnabled(true)
          setWasSaved(true)
        }
      })
      .catch(() => {}) // nunca trava em fetching=true
      .finally(() => setFetching(false))
  }, [listingId])

  function update(field: keyof Credentials, value: string) {
    setCredentials(prev => ({ ...prev, [field]: value }))
  }

  async function handleSave() {
    setError(null)
    if (!credentials.username && !credentials.email) {
      setError("Preencha pelo menos o usuário ou e-mail da conta.")
      return
    }
    setSaving(true)
    try {
      const res = await fetch("/api/listings/auto-delivery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_id: listingId, credentials }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || "Erro ao salvar"); return }
      setSaved(true)
      setWasSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  async function handleRemove() {
    if (!confirm("Remover entrega automática? As credenciais serão apagadas.")) return
    setRemoving(true)
    try {
      await fetch("/api/listings/auto-delivery", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_id: listingId }),
      })
      setEnabled(false)
      setWasSaved(false)
      setCredentials(EMPTY)
    } finally {
      setRemoving(false)
    }
  }

  if (fetching) {
    return (
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              Entrega Automática
            </CardTitle>
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary shrink-0" />
            <CardTitle className="text-base">Entrega Automática</CardTitle>
            {wasSaved && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                ATIVO
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {wasSaved && (
              <Button
                onClick={handleRemove}
                disabled={removing}
                size="sm"
                variant="outline"
                className="text-destructive border-destructive/30 hover:bg-destructive/10 h-7 px-2"
              >
                {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              </Button>
            )}
            <Switch
              checked={enabled}
              onCheckedChange={setEnabled}
              aria-label="Ativar entrega automática"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed mt-1">
          Preencha as credenciais da conta — elas serão entregues automaticamente ao comprador após o pagamento.
        </p>
      </CardHeader>

      {enabled && (
        <CardContent className="space-y-5">
          {/* Aviso criptografia */}
          <div className="flex items-start gap-2 rounded-lg bg-primary/5 border border-primary/20 p-3">
            <Lock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Todos os dados são <strong className="text-foreground">criptografados</strong> antes de armazenados.
              Nem a equipe VaultGG tem acesso.
            </p>
          </div>

          {wasSaved && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3">
              <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
              <p className="text-xs text-emerald-400">
                Credenciais já salvas. Preencha abaixo para <strong>atualizar</strong>.
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Toggle mostrar senhas */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Exibir senhas em texto</span>
            <button
              type="button"
              onClick={() => setShowPasswords(v => !v)}
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPasswords ? "Ocultar" : "Mostrar"}
            </button>
          </div>

          {/* Conta do jogo */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-1">
              Conta do Jogo
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ad-username" className="text-xs">Usuário / Login</Label>
                <Input
                  id="ad-username"
                  placeholder="Ex: NickDoJogo123"
                  value={credentials.username}
                  onChange={e => update("username", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ad-password" className="text-xs">Senha da conta</Label>
                <Input
                  id="ad-password"
                  type={showPasswords ? "text" : "password"}
                  placeholder="Senha da conta do jogo"
                  value={credentials.password}
                  onChange={e => update("password", e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* E-mail vinculado */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-1">
              E-mail Vinculado
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ad-email" className="text-xs">E-mail</Label>
                <Input
                  id="ad-email"
                  type="email"
                  placeholder="email@exemplo.com"
                  value={credentials.email}
                  onChange={e => update("email", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ad-email-password" className="text-xs">Senha do e-mail</Label>
                <Input
                  id="ad-email-password"
                  type={showPasswords ? "text" : "password"}
                  placeholder="Senha do e-mail"
                  value={credentials.email_password}
                  onChange={e => update("email_password", e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Dados adicionais */}
          <div className="space-y-1.5">
            <Label htmlFor="ad-extra" className="text-xs">
              Dados Adicionais <span className="text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="ad-extra"
              placeholder="Ex: código de backup, PIN de segurança, resposta secreta, informações extras..."
              className="min-h-[80px] text-sm resize-none"
              value={credentials.extra}
              onChange={e => update("extra", e.target.value)}
            />
          </div>

          {/* Botão salvar */}
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full"
            size="sm"
          >
            {saving ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Salvando...</>
            ) : saved ? (
              <><CheckCircle className="h-4 w-4 mr-2" />Salvo com segurança!</>
            ) : (
              <><Lock className="h-4 w-4 mr-2" />{wasSaved ? "Atualizar credenciais" : "Salvar credenciais criptografadas"}</>
            )}
          </Button>
        </CardContent>
      )}
    </Card>
  )
}
