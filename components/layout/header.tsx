"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { 
  Menu, 
  X, 
  User, 
  Plus,
  Shield,
  Coins,
  Bell,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { NotificationBell } from "@/components/notifications/notification-bell"
import type { Profile } from "@/lib/types/database"
import { useSiteLogo } from "@/hooks/use-site-logo"

const DEFAULT_AVATAR = "/images/default-avatar.png"

interface ExtendedProfile extends Profile {
  role?: string
  is_admin?: boolean
}

interface HeaderProps {
  user?: ExtendedProfile | null
}

const navigation = [
  { name: "Marketplace", href: "/marketplace" },
  { name: "Como Funciona", href: "/#como-funciona" },
  { name: "Segurança", href: "/#segurança" },
]

export function Header({ user }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [vggBalance, setVggBalance] = useState<number | null>(null)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const supabase = createClient()

  const logoUrl = useSiteLogo()

  useEffect(() => {
    if (!user) return
    fetch("/api/vgg-points")
      .then((r) => r.json())
      .then((d) => setVggBalance(d.balance ?? 0))
      .catch(() => {})
    
    // Load unread notifications count
    async function loadNotifications() {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
      setUnreadNotifications(count || 0)
    }
    loadNotifications()

    // Subscribe to new notifications
    const channel = supabase
      .channel(`header-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          setUnreadNotifications(prev => prev + 1)
          // Play notification sound using Web Audio API
          try {
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
            const oscillator = audioContext.createOscillator()
            const gainNode = audioContext.createGain()
            
            oscillator.connect(gainNode)
            gainNode.connect(audioContext.destination)
            
            oscillator.frequency.value = 800
            oscillator.type = 'sine'
            gainNode.gain.setValueAtTime(0.15, audioContext.currentTime)
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
            
            oscillator.start(audioContext.currentTime)
            oscillator.stop(audioContext.currentTime + 0.3)
          } catch {}
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, supabase])

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push("/")
      router.refresh()
    } catch (error) {
      console.error("Erro ao sair:", error)
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center">
          <img
            src={logoUrl}
            alt="VaultGG"
            className="h-14 sm:h-16 lg:h-20 w-auto"
          />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex lg:items-center lg:gap-8">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "text-sm font-medium transition-colors hover:text-primary",
                pathname === item.href
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden lg:flex lg:items-center lg:gap-3">
          {user ? (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link href="/vender">
                  <Plus className="mr-2 h-4 w-4" />
                  Vender Conta
                </Link>
              </Button>
              {/* VGG Points badge */}
              <Link
                href="/dashboard/loja-vgg"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 transition-colors"
              >
                <Coins className="h-3.5 w-3.5 text-yellow-500" />
                <span className="text-xs font-bold text-yellow-500">
                  {vggBalance !== null ? vggBalance.toLocaleString() : "..."}
                </span>
              </Link>
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="rounded-full focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-background">
                    <img
                      src={user.avatar_url || DEFAULT_AVATAR}
                      alt={user.display_name || "Avatar"}
                      className="h-9 w-9 rounded-full object-cover ring-2 ring-border/50 hover:ring-primary/50 transition-all"
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8} className="w-52 p-0 bg-[#1a1f24] border-border/30 rounded-xl shadow-xl">
                  {/* User Profile Header - Compact */}
                  <div className="flex items-center gap-3 p-4">
                    <img
                      src={user.avatar_url || DEFAULT_AVATAR}
                      alt={user.display_name || "Avatar"}
                      className="h-12 w-12 rounded-full object-cover ring-2 ring-primary/50"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        Olá, {user.display_name || user.username || "Usuário"}!
                      </p>
                      <Link 
                        href="/dashboard" 
                        className="text-[10px] text-muted-foreground hover:text-primary uppercase tracking-wider transition-colors"
                      >
                        Ver Minha Conta
                      </Link>
                    </div>
                  </div>
                  
                  <div className="border-t border-border/20" />
                  
                  {/* Menu Items */}
                  <div className="py-1">
                    {(user?.role === 'admin' || user?.role === 'moderator' || user?.is_admin) && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="px-4 py-2.5 text-sm text-primary cursor-pointer">
                          Painel Admin
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                      <Link href="/vender" className="px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground cursor-pointer">
                        Anunciar
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/compras" className="px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground cursor-pointer">
                        Minhas Compras
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/marketplace" className="px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground cursor-pointer">
                        Categorias
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/mensagens" className="px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground cursor-pointer">
                        Mensagens
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/configuracoes" className="px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground cursor-pointer">
                        Configurações
                      </Link>
                    </DropdownMenuItem>
                    
                    <div className="border-t border-border/20 my-1" />
                    
                    <DropdownMenuItem 
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="px-4 py-2.5 text-sm text-destructive hover:text-destructive focus:text-destructive cursor-pointer"
                    >
                      {loggingOut ? "Saindo..." : "Sair"}
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/auth/login">Entrar</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/auth/cadastro">Criar Conta</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu button with notification badge */}
        <div className="lg:hidden flex items-center gap-2">
          {user && (
            <button
              type="button"
              className="relative rounded-md p-2 text-muted-foreground hover:bg-secondary"
              onClick={() => router.push('/dashboard/notificacoes')}
            >
              <span className="sr-only">Notificações</span>
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 flex items-center justify-center px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold animate-pulse">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            className="rounded-md p-2 text-muted-foreground hover:bg-secondary"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span className="sr-only">Abrir menu</span>
            {mobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu - Floating panel */}
      {mobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="lg:hidden fixed inset-0 bg-black/50 z-40"
            onClick={() => setMobileMenuOpen(false)}
          />
          
          {/* Floating menu panel */}
          <div className="lg:hidden fixed top-16 right-4 z-50 w-56 bg-[#1a1f24] border border-border/30 rounded-xl shadow-2xl overflow-hidden">
            {user ? (
              <>
                {/* User Profile Header */}
                <div className="flex items-center gap-3 p-4 border-b border-border/20">
                  <img
                    src={user.avatar_url || DEFAULT_AVATAR}
                    alt={user.display_name || "Avatar"}
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-primary/50"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      Olá, {user.display_name || user.username || "Usuário"}!
                    </p>
                    <Link 
                      href="/dashboard" 
                      className="text-[10px] text-muted-foreground hover:text-primary uppercase tracking-wider"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Ver Minha Conta
                    </Link>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="py-1">
                  {(user?.role === 'admin' || user?.role === 'moderator' || user?.is_admin) && (
                    <Link 
                      href="/admin" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm text-primary font-medium hover:bg-primary/10 transition-colors"
                    >
                      Painel Admin
                    </Link>
                  )}
                  <Link 
                    href="/vender" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-white/5 transition-colors"
                  >
                    Anunciar
                  </Link>
                  <Link 
                    href="/dashboard/compras" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-white/5 transition-colors"
                  >
                    Minhas Compras
                  </Link>
                  <Link 
                    href="/marketplace" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-white/5 transition-colors"
                  >
                    Categorias
                  </Link>
                  <Link 
                    href="/dashboard/mensagens" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-white/5 transition-colors"
                  >
                    Mensagens
                  </Link>
                  <Link 
                    href="/dashboard/notificacoes" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-white/5 transition-colors"
                  >
                    <span>Notificações</span>
                    {unreadNotifications > 0 && (
                      <span className="h-5 min-w-5 flex items-center justify-center px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                        {unreadNotifications > 99 ? '99+' : unreadNotifications}
                      </span>
                    )}
                  </Link>
                  <Link 
                    href="/dashboard/configuracoes" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-white/5 transition-colors"
                  >
                    Configurações
                  </Link>
                  <div className="border-t border-border/20 my-1" />
                  <button 
                    onClick={() => {
                      setMobileMenuOpen(false)
                      handleLogout()
                    }}
                    disabled={loggingOut}
                    className="block w-full px-4 py-2.5 text-sm text-left text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                  >
                    {loggingOut ? "Saindo..." : "Sair"}
                  </button>
                </div>
              </>
            ) : (
              <div className="p-3 space-y-2">
                <Button variant="ghost" className="w-full justify-center" asChild>
                  <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)}>
                    Entrar
                  </Link>
                </Button>
                <Button className="w-full justify-center" asChild>
                  <Link href="/auth/cadastro" onClick={() => setMobileMenuOpen(false)}>
                    Criar Conta
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </header>
  )
}
