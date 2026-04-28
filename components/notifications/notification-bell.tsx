'use client'

import { useState, useEffect } from 'react'
import { Bell, MessageSquare, ShoppingCart, Package, Star, Shield, CheckCircle, AlertTriangle, X, Ban, Megaphone, DollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn } from '@/lib/utils'

interface Notification {
  id: string
  type: string
  title: string
  message: string
  data: Record<string, unknown>
  is_read: boolean
  created_at: string
}

const notificationConfig: Record<string, { 
  icon: typeof Bell
  color: string
  bgColor: string
}> = {
  message: { 
    icon: MessageSquare, 
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10'
  },
  purchase: { 
    icon: ShoppingCart, 
    color: 'text-green-500',
    bgColor: 'bg-green-500/10'
  },
  sale: { 
    icon: Package, 
    color: 'text-primary',
    bgColor: 'bg-primary/10'
  },
  delivery: { 
    icon: CheckCircle, 
    color: 'text-green-500',
    bgColor: 'bg-green-500/10'
  },
  review: { 
    icon: Star, 
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-500/10'
  },
  verification: { 
    icon: Shield, 
    color: 'text-primary',
    bgColor: 'bg-primary/10'
  },
  dispute: { 
    icon: AlertTriangle, 
    color: 'text-orange-500',
    bgColor: 'bg-orange-500/10'
  },
  punishment: { 
    icon: Ban, 
    color: 'text-red-500',
    bgColor: 'bg-red-500/10'
  },
  listing: { 
    icon: Megaphone, 
    color: 'text-purple-500',
    bgColor: 'bg-purple-500/10'
  },
  balance: { 
    icon: DollarSign, 
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10'
  },
  system: { 
    icon: Bell, 
    color: 'text-muted-foreground',
    bgColor: 'bg-muted'
  },
}

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    initializeNotifications()
  }, [])

  async function initializeNotifications() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    
    setUserId(user.id)
    loadNotifications(user.id)

    // Subscribe to new notifications for this user
    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotification = payload.new as Notification
          setNotifications(prev => [newNotification, ...prev.slice(0, 19)])
          setUnreadCount(prev => prev + 1)
          
          // Play notification sound (optional)
          try {
            const audio = new Audio('/sounds/notification.mp3')
            audio.volume = 0.3
            audio.play().catch(() => {})
          } catch {}
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }

  async function loadNotifications(uid?: string) {
    const targetUserId = uid || userId
    if (!targetUserId) return

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(20)

    if (data) {
      setNotifications(data)
      setUnreadCount(data.filter(n => !n.is_read).length)
    }
  }

  async function markAsRead(notificationId: string) {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)

    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  async function markAllAsRead() {
    if (!userId) return

    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false)

    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    setUnreadCount(0)
  }

  async function deleteNotification(notificationId: string) {
    await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)

    setNotifications(prev => {
      const notification = prev.find(n => n.id === notificationId)
      if (notification && !notification.is_read) {
        setUnreadCount(c => Math.max(0, c - 1))
      }
      return prev.filter(n => n.id !== notificationId)
    })
  }

  function getNotificationLink(notification: Notification): string {
    const data = notification.data as Record<string, string>
    switch (notification.type) {
      case 'message':
        return `/dashboard/mensagens/${data.conversation_id || ''}`
      case 'purchase':
        return `/dashboard/compras/${data.transaction_id || ''}`
      case 'sale':
        return `/dashboard/vendas/${data.transaction_id || ''}`
      case 'delivery':
        return `/dashboard/compras/${data.transaction_id || ''}`
      case 'review':
        return '/dashboard/avaliacoes'
      case 'verification':
        return '/dashboard/configuracoes'
      case 'dispute':
        return `/dashboard/mensagens/${data.conversation_id || ''}`
      default:
        return '/dashboard/notificacoes'
    }
  }

  const config = (type: string) => notificationConfig[type] || notificationConfig.system

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center px-1 rounded-full bg-primary text-primary-foreground text-xs font-bold animate-pulse">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 p-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <span className="font-semibold text-foreground">Notificações</span>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="bg-primary/10 text-primary">
                {unreadCount} novas
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs text-primary hover:text-primary"
              onClick={markAllAsRead}
            >
              Marcar todas como lidas
            </Button>
          )}
        </div>
        
        {/* Notifications List */}
        {notifications.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Bell className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">Nenhuma notificação</p>
            <p className="text-sm text-muted-foreground/70">Voce vera suas notificações aqui</p>
          </div>
        ) : (
          <div className="max-h-[450px] overflow-y-auto">
            {notifications.map((notification) => {
              const notifConfig = config(notification.type)
              const IconComponent = notifConfig.icon
              
              return (
                <div 
                  key={notification.id} 
                  className={cn(
                    "relative group",
                    !notification.is_read && "bg-primary/5"
                  )}
                >
                  <Link
                    href={getNotificationLink(notification)}
                    className="flex gap-3 px-4 py-3 hover:bg-accent/50 transition-colors"
                    onClick={() => {
                      markAsRead(notification.id)
                      setIsOpen(false)
                    }}
                  >
                    {/* Icon */}
                    <div className={cn(
                      "flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center",
                      notifConfig.bgColor
                    )}>
                      <IconComponent className={cn("h-5 w-5", notifConfig.color)} />
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-sm text-foreground",
                        !notification.is_read && "font-semibold"
                      )}>
                        {notification.title}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground/70 mt-1">
                        {formatDistanceToNow(new Date(notification.created_at), { 
                          addSuffix: true,
                          locale: ptBR 
                        })}
                      </p>
                    </div>
                    
                    {/* Unread indicator */}
                    {!notification.is_read && (
                      <div className="flex-shrink-0 h-2.5 w-2.5 rounded-full bg-primary mt-2" />
                    )}
                  </Link>
                  
                  {/* Delete button */}
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      deleteNotification(notification.id)
                    }}
                    className="absolute top-2 right-2 p-1 rounded-full bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10"
                  >
                    <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
        
        {/* Footer */}
        <DropdownMenuSeparator />
        <div className="p-2">
          <Button variant="ghost" className="w-full justify-center" asChild>
            <Link 
              href="/dashboard/notificacoes" 
              onClick={() => setIsOpen(false)}
            >
              Ver todas as notificações
            </Link>
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
