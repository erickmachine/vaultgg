'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  AlertTriangle,
  FileCheck,
  Settings,
  Shield,
  ChevronLeft,
  MessageSquare,
  Gamepad2,
  Banknote,
  BookOpen,
  Menu,
  X,
  Coins,
  Paintbrush,
  Database,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

const adminNavItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/chamados', label: 'Chamados', icon: MessageSquare },
  { href: '/admin/usuarios', label: 'Usuários', icon: Users },
  { href: '/admin/anuncios', label: 'Anúncios', icon: ShoppingBag },
  { href: '/admin/saques', label: 'Saques', icon: Banknote },
  { href: '/admin/jogos', label: 'Jogos', icon: Gamepad2 },
  { href: '/admin/disputas', label: 'Disputas', icon: AlertTriangle },
  { href: '/admin/verificacoes', label: 'Verificações', icon: FileCheck },
  { href: '/admin/blog', label: 'Blog', icon: BookOpen },
  { href: '/admin/documentos', label: 'Documentos', icon: BookOpen, highlight: true },
  { href: '/admin/assets', label: 'Assets do Site', icon: Paintbrush },
  { href: '/admin/migracoes', label: 'Migrações DB', icon: Database },
  { href: '/admin/configuracoes', label: 'Configurações', icon: Settings },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [adminUser, setAdminUser] = useState<{ username?: string; role?: string } | null>(null)
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  useEffect(() => {
    async function checkAdmin() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/auth/login'); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, is_admin, username')
        .eq('id', user.id)
        .single()

      const ok = profile?.role === 'admin' || profile?.role === 'moderator' || profile?.is_admin === true
      if (!ok) { router.push('/dashboard'); return }

      setAdminUser({ username: profile?.username, role: profile?.role })
      setIsAdmin(true)
    }
    checkAdmin()
  }, [router, supabase])

  // Close sidebar on route change (mobile)
  useEffect(() => { setSidebarOpen(false) }, [pathname])

  if (isAdmin === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner className="h-8 w-8 text-primary" />
      </div>
    )
  }
  if (!isAdmin) return null

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-border/50 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/30">
            <Shield className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none text-foreground">VaultGG</p>
            <p className="text-[10px] leading-none text-primary mt-0.5">Painel Interno</p>
          </div>
        </div>
        {/* Close button mobile only */}
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-md p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Admin identity chip */}
      {adminUser && (
        <div className="mx-4 mt-4 rounded-lg border border-border/50 bg-accent/30 px-3 py-2">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Logado como</p>
          <p className="text-sm font-semibold text-foreground">@{adminUser.username}</p>
          <span className="inline-block mt-0.5 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary capitalize">
            {adminUser.role === 'admin' ? 'Administrador' : 'Moderador'}
          </span>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2 text-[10px] uppercase tracking-widest text-muted-foreground/60">Gerenciamento</p>
        {adminNavItems.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-primary/15 text-primary ring-1 ring-primary/20"
                  : item.highlight
                  ? "text-amber-400 hover:bg-amber-400/10"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.highlight && (
                <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-400">
                  Normas
                </span>
              )}
              {isActive && !item.highlight && (
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-border/50 p-3 space-y-1">
        <Link
          href="/admin/usuarios"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-colors"
        >
          <Coins className="h-3.5 w-3.5 text-yellow-500" />
          Creditar VGG Points
        </Link>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-xs text-muted-foreground" asChild>
          <Link href="/dashboard">
            <ChevronLeft className="h-3.5 w-3.5" />
            Voltar ao Dashboard
          </Link>
        </Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-border/50 bg-card/95 backdrop-blur px-4 lg:hidden">
        <button
          onClick={() => setSidebarOpen(true)}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <span className="text-sm font-bold text-foreground">Admin — VaultGG</span>
        </div>
        <div className="w-8" />
      </header>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — fixed desktop, slide-in mobile */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-full w-64 border-r border-border/50 bg-card transition-transform duration-300 lg:translate-x-0 lg:z-30",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <SidebarContent />
      </aside>

      {/* Main content */}
      <main className="lg:ml-64 min-h-screen">
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
