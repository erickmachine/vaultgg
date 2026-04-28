"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  MessageSquare,
  Star,
  Settings,
  Plus,
  Bell,
  Menu,
  X,
  Wallet,
  Coins,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { PWAInstallButton } from "@/components/pwa/install-button"

const navigation = [
  { name: "Visão Geral", href: "/dashboard", icon: LayoutDashboard },
  { name: "Meus Anúncios", href: "/dashboard/anuncios", icon: Package },
  { name: "Minhas Compras", href: "/dashboard/compras", icon: ShoppingBag },
  { name: "Carteira", href: "/dashboard/carteira", icon: Wallet },
  { name: "Loja VGG", href: "/dashboard/loja-vgg", icon: Coins, highlight: true },
  { name: "Mensagens", href: "/dashboard/mensagens", icon: MessageSquare },
  { name: "Notificações", href: "/dashboard/notificacoes", icon: Bell },
  { name: "Avaliações", href: "/dashboard/avaliacoes", icon: Star },
  { name: "Configurações", href: "/dashboard/configuracoes", icon: Settings },
]

// Mobile bottom bar shows only main items
const mobileNavigation = [
  { name: "Início", href: "/dashboard", icon: LayoutDashboard },
  { name: "Anúncios", href: "/dashboard/anuncios", icon: Package },
  { name: "Compras", href: "/dashboard/compras", icon: ShoppingBag },
  { name: "Mensagens", href: "/dashboard/mensagens", icon: MessageSquare },
]

export function DashboardSidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Mobile Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur-lg">
        <nav className="flex items-center justify-around px-1 py-2 safe-area-bottom">
          {mobileNavigation.map((item) => {
            const isActive = pathname === item.href || 
              (item.href !== "/dashboard" && pathname.startsWith(item.href))
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors flex-1",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon className={cn(
                  "h-5 w-5",
                  isActive && "text-primary"
                )} />
                <span className="text-[10px] font-medium">
                  {item.name}
                </span>
              </Link>
            )
          })}
          
          {/* Menu button for more options */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors flex-1 text-muted-foreground hover:text-foreground"
              >
                <Menu className="h-5 w-5" />
                <span className="text-[10px] font-medium">Mais</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-auto max-h-[70vh] rounded-t-xl">
              <SheetHeader className="pb-4">
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav className="grid grid-cols-3 gap-3 pb-6">
                {navigation.map((item) => {
                  const isActive = pathname === item.href || 
                    (item.href !== "/dashboard" && pathname.startsWith(item.href))
                  
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-xl transition-colors border",
                        isActive
                          ? "bg-primary/10 text-primary border-primary/30"
                          : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground border-border"
                      )}
                    >
                      <item.icon className="h-6 w-6" />
                      <span className="text-xs font-medium text-center">
                        {item.name}
                      </span>
                    </Link>
                  )
                })}
              </nav>
              <div className="border-t pt-4 space-y-3">
                <PWAInstallButton variant="card" />
                <Button className="w-full" size="lg" asChild onClick={() => setOpen(false)}>
                  <Link href="/vender">
                    <Plus className="mr-2 h-5 w-5" />
                    Criar Novo Anúncio
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </nav>
      </div>

      {/* Mobile Floating Action Button */}
      <div className="lg:hidden fixed bottom-20 right-4 z-40">
        <Button size="lg" className="rounded-full shadow-lg h-14 w-14" asChild>
          <Link href="/vender">
            <Plus className="h-6 w-6" />
            <span className="sr-only">Novo Anúncio</span>
          </Link>
        </Button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-border/50 bg-card/30">
        <div className="p-4">
          <Button className="w-full" asChild>
            <Link href="/vender">
              <Plus className="mr-2 h-4 w-4" />
              Novo Anúncio
            </Link>
          </Button>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href || 
              (item.href !== "/dashboard" && pathname.startsWith(item.href))
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : item.highlight
                    ? "text-yellow-500 hover:bg-yellow-500/10"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
                {item.highlight && (
                  <span className="ml-auto text-[10px] font-bold bg-yellow-500/20 text-yellow-500 px-1.5 py-0.5 rounded-full">
                    NOVO
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Botão de instalar app */}
        <div className="p-4 border-t border-border/50">
          <PWAInstallButton variant="sidebar" />
        </div>
      </aside>
    </>
  )
}
