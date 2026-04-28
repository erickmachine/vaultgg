"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Shield, X, ChevronDown, ChevronUp } from "lucide-react"
import Link from "next/link"

const COOKIE_CONSENT_KEY = "vaultgg_cookie_consent"

type ConsentState = {
  necessary: true
  analytics: boolean
  marketing: boolean
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [consent, setConsent] = useState<ConsentState>({
    necessary: true,
    analytics: true,
    marketing: false,
  })

  useEffect(() => {
    try {
      const stored = localStorage.getItem(COOKIE_CONSENT_KEY)
      if (!stored) {
        // Small delay só banner doesn't flash on first paint
        const t = setTimeout(() => setVisible(true), 800)
        return () => clearTimeout(t)
      }
    } catch {
      // SSR safety
    }
  }, [])

  function saveConsent(values: ConsentState) {
    try {
      localStorage.setItem(
        COOKIE_CONSENT_KEY,
        JSON.stringify({ ...values, savedAt: Date.now() })
      )
    } catch {}
    setVisible(false)
  }

  function acceptAll() {
    saveConsent({ necessary: true, analytics: true, marketing: true })
  }

  function acceptSelected() {
    saveConsent(consent)
  }

  function rejectOptional() {
    saveConsent({ necessary: true, analytics: false, marketing: false })
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Preferências de cookies"
      className="fixed bottom-0 left-0 right-0 z-[9999] p-3 sm:p-4 md:p-6"
    >
      <div className="mx-auto max-w-4xl rounded-2xl border border-border/60 bg-card/95 backdrop-blur-xl shadow-2xl shadow-black/40">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Sua privacidade importa
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed max-w-lg">
                Usamos cookies para garantir o funcionamento da plataforma, melhorar sua experiência e entender como os usuários interagem com a VaultGG.{" "}
                <Link
                  href="/privacidade"
                  className="text-primary hover:underline underline-offset-2"
                >
                  Política de Privacidade
                </Link>
                .
              </p>
            </div>
          </div>
          <button
            onClick={rejectOptional}
            aria-label="Recusar cookies opcionais e fechar"
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Expanded cookie settings */}
        {expanded && (
          <div className="border-t border-border/40 px-4 sm:px-5 py-4 space-y-3">
            {/* Necessary */}
            <CookieRow
              title="Cookies Necessários"
              description="Essenciais para autenticação, segurança e funcionamento básico da plataforma. Não podem ser desativados."
              checked={true}
              disabled={true}
              onChange={() => {}}
            />
            {/* Analytics */}
            <CookieRow
              title="Cookies de Analítica"
              description="Nos ajudam a entender quais páginas são mais visitadas e como melhorar a experiência. Dados anonimizados."
              checked={consent.analytics}
              disabled={false}
              onChange={(v) => setConsent((p) => ({ ...p, analytics: v }))}
            />
            {/* Marketing */}
            <CookieRow
              title="Cookies de Marketing"
              description="Permitem exibir conteúdo relevante dentro da plataforma. Nenhum dado é compartilhado com terceiros."
              checked={consent.marketing}
              disabled={false}
              onChange={(v) => setConsent((p) => ({ ...p, marketing: v }))}
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col-reverse gap-2 border-t border-border/40 p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors self-start sm:self-auto"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Ocultar opções
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Personalizar cookies
              </>
            )}
          </button>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              size="sm"
              onClick={rejectOptional}
              className="text-xs h-8 px-4"
            >
              Recusar opcionais
            </Button>
            {expanded && (
              <Button
                variant="outline"
                size="sm"
                onClick={acceptSelected}
                className="text-xs h-8 px-4"
              >
                Salvar seleção
              </Button>
            )}
            <Button
              size="sm"
              onClick={acceptAll}
              className="text-xs h-8 px-4 bg-primary hover:bg-primary/90"
            >
              Aceitar todos
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CookieRow({
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  disabled: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl bg-muted/40 px-3 py-3">
      <div className="flex-1">
        <p className="text-xs font-medium text-foreground">{title}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
          {description}
        </p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={`${title} ${checked ? "ativado" : "desativado"}`}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={[
          "relative mt-0.5 shrink-0 h-5 w-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
          checked ? "bg-primary" : "bg-muted-foreground/30",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-4" : "translate-x-0.5",
          ].join(" ")}
        />
      </button>
    </div>
  )
}
