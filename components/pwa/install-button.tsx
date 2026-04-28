"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Download, Smartphone, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

interface PWAInstallButtonProps {
  variant?: "default" | "sidebar" | "card" | "banner"
  className?: string
}

export function PWAInstallButton({ variant = "default", className }: PWAInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Verifica se já está instalado
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true)
      return
    }

    // Verifica se foi dispensado recentemente
    const dismissedAt = localStorage.getItem("pwa-dismissed")
    if (dismissedAt) {
      const dismissedTime = parseInt(dismissedAt, 10)
      // Mostra novamente após 7 dias
      if (Date.now() - dismissedTime < 7 * 24 * 60 * 60 * 1000) {
        setDismissed(true)
      }
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setIsInstallable(true)
    }

    window.addEventListener("beforeinstallprompt", handler)

    // Detecta quando foi instalado
    window.addEventListener("appinstalled", () => {
      setIsInstalled(true)
      setIsInstallable(false)
      setDeferredPrompt(null)
    })

    return () => {
      window.removeEventListener("beforeinstallprompt", handler)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return

    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice

    if (outcome === "accepted") {
      setIsInstalled(true)
    }

    setDeferredPrompt(null)
    setIsInstallable(false)
  }

  const handleDismiss = () => {
    setDismissed(true)
    localStorage.setItem("pwa-dismissed", Date.now().toString())
  }

  // Não mostra se já instalado, não instalável, ou dispensado
  if (isInstalled || !isInstallable || dismissed) {
    return null
  }

  if (variant === "banner") {
    return (
      <div className={cn(
        "relative bg-gradient-to-r from-primary/20 via-primary/10 to-emerald-500/20 border border-primary/30 rounded-xl p-4",
        className
      )}>
        <button
          onClick={handleDismiss}
          className="absolute top-2 right-2 p-1 rounded-full hover:bg-background/50 transition-colors"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
        
        <div className="flex items-center gap-4">
          <div className="flex-shrink-0 p-3 bg-primary/20 rounded-xl">
            <Smartphone className="h-8 w-8 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground">Instalar App VaultGG</h3>
            <p className="text-sm text-muted-foreground">
              Acesso rápido pelo celular, notificações e mais!
            </p>
          </div>
          <Button onClick={handleInstall} className="flex-shrink-0">
            <Download className="mr-2 h-4 w-4" />
            Instalar
          </Button>
        </div>
      </div>
    )
  }

  if (variant === "card") {
    return (
      <div className={cn(
        "bg-card border border-border rounded-xl p-4 space-y-3",
        className
      )}>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Smartphone className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h4 className="font-medium text-sm">App VaultGG</h4>
            <p className="text-xs text-muted-foreground">Instale no seu dispositivo</p>
          </div>
        </div>
        <Button onClick={handleInstall} size="sm" className="w-full">
          <Download className="mr-2 h-4 w-4" />
          Instalar Aplicativo
        </Button>
      </div>
    )
  }

  if (variant === "sidebar") {
    return (
      <button
        onClick={handleInstall}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors w-full",
          "text-primary hover:bg-primary/10 border border-primary/30 bg-primary/5",
          className
        )}
      >
        <Download className="h-5 w-5" />
        Instalar App
      </button>
    )
  }

  // Default variant
  return (
    <Button onClick={handleInstall} className={className}>
      <Download className="mr-2 h-4 w-4" />
      Instalar App
    </Button>
  )
}
