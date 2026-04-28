"use client"

export const dynamic = 'force-dynamic'

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Spinner } from "@/components/ui/spinner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  ArrowLeft, 
  Send, 
  Loader2, 
  Shield, 
  User,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Mail,
  Bell
} from "lucide-react"
import { notifyByEmail } from "@/lib/notify"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
  sender?: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
    role: string
  }
}

interface ModeratorRequest {
  id: string
  conversation_id: string
  requester_id: string
  reason: string
  status: string
  created_at: string
}

interface Profile {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  role: string
  email?: string
}

interface Conversation {
  id: string
  buyer_id: string
  seller_id: string
  listing_id: string
  listing?: {
    id: string
    title: string
  }
}

export default function AdminChamadoDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [request, setRequest] = useState<ModeratorRequest | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map())
  const [currentAdmin, setCurrentAdmin] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [newMessage, setNewMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [buyerProfile, setBuyerProfile] = useState<Profile | null>(null)
  const [sellerProfile, setSellerProfile] = useState<Profile | null>(null)
  
  // Alert modal state
  const [alertModalOpen, setAlertModalOpen] = useState(false)
  const [alertTarget, setAlertTarget] = useState<'buyer' | 'seller' | 'both'>('both')
  const [alertTitle, setAlertTitle] = useState("Ação Necessária na Sua Negociação")
  const [alertMessage, setAlertMessage] = useState("")
  const [sendingAlert, setSendingAlert] = useState(false)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [params.id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Subscribe to new messages
  useEffect(() => {
    if (!request?.conversation_id) return

    const channel = supabase
      .channel(`mod-conversation:${request.conversation_id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${request.conversation_id}`
        },
        async (payload) => {
          const newMsg = payload.new as Message
          
          // Fetch sender profile if not cached
          if (!profiles.has(newMsg.sender_id)) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id, username, display_name, avatar_url, role')
              .eq('id', newMsg.sender_id)
              .single()
            
            if (profile) {
              setProfiles(prev => new Map(prev).set(profile.id, profile))
            }
          }

          setMessages(prev => {
            if (prev.some(m => m.id === newMsg.id)) return prev
            return [...prev, { ...newMsg, sender: profiles.get(newMsg.sender_id) }]
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [request?.conversation_id, supabase, profiles])

  async function fetchData() {
    setLoading(true)

    // Get current admin
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: adminProfile } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, role')
        .eq('id', user.id)
        .single()
      
      setCurrentAdmin(adminProfile)
    }

    // Fetch request
    const { data: requestData } = await supabase
      .from('moderator_requests')
      .select('*')
      .eq('id', params.id)
      .single()

    if (!requestData) {
      router.push('/admin/chamados')
      return
    }

    setRequest(requestData)

    // Fetch conversation with listing info
    const { data: conversationData, error: convError } = await supabase
      .from('conversations')
      .select('id, buyer_id, seller_id, listing_id, listing:listings(id, title)')
      .eq('id', requestData.conversation_id)
      .single()

    if (conversationData) {
      setConversation(conversationData as any)

      // Fetch buyer and seller profiles with email
      const { data: buyer, error: buyerError } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, role, email')
        .eq('id', conversationData.buyer_id)
        .single()
      
      const { data: seller, error: sellerError } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, role, email')
        .eq('id', conversationData.seller_id)
        .single()
      
      if (buyer) setBuyerProfile(buyer)
      if (seller) setSellerProfile(seller)
    }

    // Fetch messages
    const { data: messagesData } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', requestData.conversation_id)
      .order('created_at', { ascending: true })

    if (messagesData) {
      // Fetch all unique sender profiles
      const senderIds = [...new Set(messagesData.map(m => m.sender_id))]
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, role')
        .in('id', senderIds)

      const profileMap = new Map(profilesData?.map(p => [p.id, p]) || [])
      setProfiles(profileMap)

      const enrichedMessages = messagesData.map(msg => ({
        ...msg,
        sender: profileMap.get(msg.sender_id)
      }))

      setMessages(enrichedMessages)
    }

    setLoading(false)
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!newMessage.trim() || sending || !request || !currentAdmin) return

    setSending(true)
    const content = newMessage.trim()
    setNewMessage("")

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: request.conversation_id,
          sender_id: currentAdmin.id,
          content: `[MODERADOR] ${content}`,
        })
        .select()
        .single()

      if (error) throw error

      const newMsg = { ...data, sender: currentAdmin }
      setMessages(prev => [...prev, newMsg])

      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', request.conversation_id)

    } catch (error) {
      console.error("Error sending message:", error)
      setNewMessage(content)
    } finally {
      setSending(false)
    }
  }

  async function sendAlert() {
    if (!alertMessage.trim() || !conversation || sendingAlert) return
    
    setSendingAlert(true)
    
    const alertData = {
      alertTitle,
      alertMessage: alertMessage.trim(),
      listingTitle: conversation.listing?.title,
      chatId: conversation.id
    }
    
    const targets: Profile[] = []
    if ((alertTarget === 'buyer' || alertTarget === 'both') && buyerProfile) {
      targets.push(buyerProfile)
    }
    if ((alertTarget === 'seller' || alertTarget === 'both') && sellerProfile) {
      targets.push(sellerProfile)
    }
    
    // Send email to each target
    for (const target of targets) {
      await notifyByEmail('moderator_alert', target.id, alertData)
      
      // Also send in-app notification
      await supabase.from('notifications').insert({
        user_id: target.id,
        type: 'moderator_alert',
        title: alertTitle,
        message: alertMessage.trim(),
        data: { conversation_id: conversation.id }
      })
    }
    
    // Send system message in chat
    const targetNames = targets.map(t => t.display_name || t.username).join(' e ')
    await supabase.from('messages').insert({
      conversation_id: conversation.id,
      sender_id: currentAdmin?.id,
      content: `[SISTEMA] Moderador enviou um alerta para ${targetNames}: "${alertTitle}"`,
    })
    
    // Refresh messages
    const { data: newMessages } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true })
    
    if (newMessages) {
      const enrichedMessages = newMessages.map(msg => ({
        ...msg,
        sender: profiles.get(msg.sender_id)
      }))
      setMessages(enrichedMessages)
    }
    
    setSendingAlert(false)
    setAlertModalOpen(false)
    setAlertMessage("")
    setAlertTitle("Ação Necessária na Sua Negociação")
  }

  async function resolveRequest() {
    if (!request || !currentAdmin) return

    await supabase
      .from('moderator_requests')
      .update({ 
        status: 'resolved',
        resolved_at: new Date().toISOString(),
        assigned_to: currentAdmin.id
      })
      .eq('id', request.id)

    // Send system message
    await supabase.from('messages').insert({
      conversation_id: request.conversation_id,
      sender_id: currentAdmin.id,
      content: `[SISTEMA] Chamado resolvido pelo moderador ${currentAdmin.display_name || currentAdmin.username}.`,
    })

    setRequest({ ...request, status: 'resolved' })
  }

  function formatTime(date: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date))
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!request) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Chamado não encontrado.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 max-w-4xl flex flex-col h-[calc(100vh-8rem)] sm:h-[calc(100vh-10rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8" asChild>
            <Link href="/admin/chamados">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-foreground">Chamado de Suporte</h1>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] h-5 px-2",
                  request.status === "pending"
                    ? "border-yellow-500/40 text-yellow-500 bg-yellow-500/10"
                    : "border-green-500/40 text-green-500 bg-green-500/10"
                )}
              >
                {request.status === "pending" ? (
                  <><AlertTriangle className="h-2.5 w-2.5 mr-1" />Pendente</>
                ) : (
                  <><CheckCircle2 className="h-2.5 w-2.5 mr-1" />Resolvido</>
                )}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <Clock className="h-3 w-3" />
              Aberto {formatDistanceToNow(new Date(request.created_at), { addSuffix: true, locale: ptBR })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Alert Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5 border-yellow-500/30 bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20">
                <Bell className="h-3.5 w-3.5" />
                Enviar Alerta
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-xs">Notificar por Email</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => { setAlertTarget('buyer'); setAlertModalOpen(true) }}
                disabled={!buyerProfile}
              >
                <Mail className="h-4 w-4 mr-2" />
                <div className="flex flex-col">
                  <span>Alertar Comprador</span>
                  {buyerProfile && <span className="text-xs text-muted-foreground">{buyerProfile.display_name || buyerProfile.username}</span>}
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => { setAlertTarget('seller'); setAlertModalOpen(true) }}
                disabled={!sellerProfile}
              >
                <Mail className="h-4 w-4 mr-2" />
                <div className="flex flex-col">
                  <span>Alertar Vendedor</span>
                  {sellerProfile && <span className="text-xs text-muted-foreground">{sellerProfile.display_name || sellerProfile.username}</span>}
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => { setAlertTarget('both'); setAlertModalOpen(true) }}
                disabled={!buyerProfile || !sellerProfile}
              >
                <Bell className="h-4 w-4 mr-2" />
                Alertar Ambos
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {request.status === "pending" && (
            <Button size="sm" onClick={resolveRequest} className="h-8 text-xs gap-1.5 border-green-500/30 bg-green-500/10 text-green-500 hover:bg-green-500/20 hover:text-green-400 border" variant="ghost">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Marcar como Resolvido
            </Button>
          )}
        </div>
      </div>

      {/* Reason */}
      <div className="rounded-xl border border-yellow-500/25 bg-yellow-500/5 px-4 py-3 flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-semibold text-yellow-500 uppercase tracking-wide mb-0.5">Motivo do chamado</p>
          <p className="text-sm text-foreground/80">{request.reason}</p>
        </div>
      </div>

      {/* Chat */}
      <div className="rounded-xl border border-border/50 bg-card flex flex-col flex-1 min-h-[450px] lg:min-h-[500px] overflow-hidden">
        <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">Conversa</span>
          </div>
          <div className="flex items-center gap-3">
            {buyerProfile && (
              <span className="text-xs text-blue-500 flex items-center gap-1">
                <User className="h-3 w-3" />
                <span className="hidden sm:inline">Comprador:</span> {buyerProfile.display_name || buyerProfile.username}
              </span>
            )}
            {sellerProfile && (
              <span className="text-xs text-green-500 flex items-center gap-1">
                <User className="h-3 w-3" />
                <span className="hidden sm:inline">Vendedor:</span> {sellerProfile.display_name || sellerProfile.username}
              </span>
            )}
            <span className="text-xs text-muted-foreground">{messages.length} msg</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {messages.map(message => {
            const isSystem = message.content.startsWith("[SISTEMA]")
            const isModerator = message.content.startsWith("[MODERADOR]") || message.sender?.role === "admin" || message.sender?.role === "moderator"
            const isCurrentUser = message.sender_id === currentAdmin?.id
            const displayContent = message.content.replace("[SISTEMA] ", "").replace("[MODERADOR] ", "")

            if (isSystem) {
              return (
                <div key={message.id} className="flex justify-center my-2">
                  <div className="bg-muted/40 border border-border/30 rounded-lg px-3 py-1.5 max-w-[90%]">
                    <p className="text-[10px] text-muted-foreground text-center">{displayContent}</p>
                  </div>
                </div>
              )
            }

            // Check if this user is buyer or seller
            const isBuyer = message.sender_id === buyerProfile?.id
            const isSeller = message.sender_id === sellerProfile?.id

            return (
              <div key={message.id} className={cn("flex gap-2.5", isCurrentUser ? "justify-end" : "justify-start")}>
                {!isCurrentUser && (
                  <Avatar className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 mt-1">
                    <AvatarImage src={message.sender?.avatar_url || undefined} />
                    <AvatarFallback className={cn("text-xs", isModerator ? "bg-primary text-primary-foreground" : "bg-muted")}>
                      {isModerator ? <Shield className="h-4 w-4" /> : <User className="h-4 w-4" />}
                    </AvatarFallback>
                  </Avatar>
                )}
                <div className={cn("max-w-[80%] sm:max-w-[75%] flex flex-col", isCurrentUser ? "items-end" : "items-start")}>
                  {!isCurrentUser && (
                    <div className="flex items-center gap-1.5 mb-0.5 ml-1">
                      {isModerator && <Shield className="h-3 w-3 text-primary" />}
                      <span className={cn("text-xs font-medium", isModerator ? "text-primary" : "text-muted-foreground")}>
                        {message.sender?.display_name || message.sender?.username || "Usuário"}
                      </span>
                      {isModerator && <span className="text-xs text-primary">(Moderador)</span>}
                      {!isModerator && isBuyer && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500 border border-blue-500/30 font-medium">
                          Comprador
                        </span>
                      )}
                      {!isModerator && isSeller && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-500 border border-green-500/30 font-medium">
                          Vendedor
                        </span>
                      )}
                    </div>
                  )}
                  <div className={cn(
                    "rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words leading-relaxed",
                    isCurrentUser
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : isModerator
                        ? "bg-primary/15 border border-primary/25 text-foreground rounded-bl-md"
                        : "bg-muted text-foreground rounded-bl-md"
                  )}>
                    {displayContent}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 mx-1">
                    {formatTime(message.created_at)}
                  </span>
                </div>
                {isCurrentUser && (
                  <Avatar className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 mt-1">
                    <AvatarImage src={currentAdmin?.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      <Shield className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            )
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} className="p-3 sm:p-4 border-t border-border/40">
          <div className="flex gap-2 items-end">
            <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-primary/10 border border-primary/20 shrink-0">
              <Shield className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-primary hidden sm:inline">Moderador</span>
              <span className="text-xs font-semibold text-primary sm:hidden">MOD</span>
            </div>
            <Input
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              placeholder="Responder como moderador..."
              disabled={sending}
              className="flex-1 h-10 text-sm rounded-xl bg-muted/30 border-border/50"
            />
            <Button type="submit" disabled={!newMessage.trim() || sending} size="icon" className="h-10 w-10 rounded-xl shrink-0">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </form>
      </div>

      {/* Alert Modal */}
      <Dialog open={alertModalOpen} onOpenChange={setAlertModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-yellow-500" />
              Enviar Alerta por Email
            </DialogTitle>
            <DialogDescription>
              {alertTarget === 'both' 
                ? 'Este alerta será enviado para o comprador e vendedor.'
                : alertTarget === 'buyer'
                  ? `Alerta para o comprador: ${buyerProfile?.display_name || buyerProfile?.username}`
                  : `Alerta para o vendedor: ${sellerProfile?.display_name || sellerProfile?.username}`
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-2">
            {conversation?.listing?.title && (
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground mb-1">Anúncio</p>
                <p className="text-sm font-medium">{conversation.listing.title}</p>
              </div>
            )}
            
            <div>
              <label className="text-sm font-medium mb-1.5 block">Título do Alerta</label>
              <Input
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="Ex: Ação Necessária na Sua Negociação"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-1.5 block">Mensagem</label>
              <Textarea
                value={alertMessage}
                onChange={(e) => setAlertMessage(e.target.value)}
                placeholder="Ex: Você tem uma negociação em aberto. Por favor, verifique e tome as ações necessárias."
                rows={4}
              />
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setAlertMessage("Você tem uma negociação em aberto. Por favor, verifique e responda o mais rápido possível.")}
              >
                Negociação em aberto
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setAlertMessage("Há uma pendência na sua negociação que precisa de atenção. Por favor, verifique e tome as ações necessárias.")}
              >
                Pendência
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setAlertMessage("Por favor, entregue os dados da conta ao comprador o mais rápido possível para concluir a negociação.")}
              >
                Entregar dados
              </Button>
            </div>
          </div>
          
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setAlertModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={sendAlert}
              disabled={!alertMessage.trim() || sendingAlert}
              className="bg-yellow-500 hover:bg-yellow-600 text-black"
            >
              {sendingAlert ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Mail className="h-4 w-4 mr-2" />}
              Enviar Alerta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
