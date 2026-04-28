"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { createClient } from "@/lib/supabase/client"
import { checkUserPunishment, getPunishmentMessage } from "@/lib/check-punishment"
import { 
  Send, 
  Loader2, 
  ShieldAlert, 
  Package, 
  CheckCircle2, 
  AlertTriangle,
  Bot,
  Star,
  HelpCircle,
  Shield,
  User,
  Ban
} from "lucide-react"
import { cn } from "@/lib/utils"
import { notifyByEmail } from "@/lib/notify"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent } from "@/components/ui/card"

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  is_read: boolean
  created_at: string
}

interface Transaction {
  id: string
  status: string
  seller_marked_delivered_at: string | null
  delivery_confirmed_at: string | null
  buyer_id: string
  seller_id: string
}

interface UserProfile {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  role?: string
}

interface ChatMessagesProps {
  conversationId: string
  currentUserId: string
  currentUserAvatar?: string | null
  currentUserName?: string
  currentUserUsername?: string
  otherUserId: string
  otherUserName: string
  otherUserAvatar?: string | null
  otherUserUsername?: string
  initialMessages: Message[]
  transaction?: Transaction | null
  listingTitle?: string
  buyerId?: string
  sellerId?: string
}

function formatTime(date: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date))
}

function formatDate(date: string): string {
  const today = new Date()
  const msgDate = new Date(date)
  
  if (today.toDateString() === msgDate.toDateString()) {
    return "Hoje"
  }
  
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (yesterday.toDateString() === msgDate.toDateString()) {
    return "Ontem"
  }
  
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long'
  }).format(msgDate)
}

export function ChatMessages({
  conversationId,
  currentUserId,
  currentUserAvatar,
  currentUserName,
  currentUserUsername,
  otherUserId,
  otherUserName,
  otherUserAvatar,
  otherUserUsername,
  initialMessages,
  transaction: initialTransaction,
  listingTitle,
  buyerId,
  sellerId
}: ChatMessagesProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [newMessage, setNewMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [transaction, setTransaction] = useState<Transaction | null>(initialTransaction || null)
  const [showHelpDialog, setShowHelpDialog] = useState(false)
  const [showDeliveryDialog, setShowDeliveryDialog] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [showReviewDialog, setShowReviewDialog] = useState(false)
  const [helpReason, setHelpReason] = useState("")
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState("")
  const [actionLoading, setActionLoading] = useState(false)
  const [userProfiles, setUserProfiles] = useState<Map<string, UserProfile>>(new Map())
  const [punishmentMsg, setPunishmentMsg] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  const isSeller = transaction?.seller_id === currentUserId
  const isBuyer = transaction?.buyer_id === currentUserId
  const canMarkDelivered = isSeller && transaction?.status === 'escrow' && !transaction?.seller_marked_delivered_at
  const canConfirmDelivery = isBuyer && transaction?.seller_marked_delivered_at && !transaction?.delivery_confirmed_at
  const isCompleted = transaction?.status === 'completed'

  // Check punishment on mount
  useEffect(() => {
    checkUserPunishment(supabase, currentUserId).then(status => {
      if (status.cannotChat) setPunishmentMsg(getPunishmentMessage(status))
    })
  }, [currentUserId])

  // Load user profiles for messages
  useEffect(() => {
    async function loadProfiles() {
      const senderIds = [...new Set(messages.map(m => m.sender_id))]
      const unknownIds = senderIds.filter(id => !userProfiles.has(id))
      
      if (unknownIds.length === 0) return

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, role')
        .in('id', unknownIds)

      if (profiles) {
        const newProfiles = new Map(userProfiles)
        profiles.forEach(p => newProfiles.set(p.id, p))
        setUserProfiles(newProfiles)
      }
    }

    loadProfiles()
  }, [messages, supabase])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Subscribe to new messages
  useEffect(() => {
    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          const newMsg = payload.new as Message
          setMessages(prev => {
            if (prev.some(m => m.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId, supabase])

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || sending || punishmentMsg) return

    setSending(true)
    const content = newMessage.trim()
    setNewMessage("")

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: currentUserId,
          content,
        })
        .select()
        .single()

      if (error) throw error

      setMessages(prev => [...prev, data])

      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', conversationId)

      // Send notification to other user
      await supabase.from('notifications').insert({
        user_id: otherUserId,
        type: 'message',
        title: 'Nova mensagem',
        message: `${currentUserName || 'Usuário'} enviou uma mensagem`,
        data: { conversation_id: conversationId }
      })

      // Smart email notification logic:
      // 1. Always notify first message from buyer (new conversation)
      // 2. Always notify first reply from seller
      // 3. For subsequent messages, only notify if 2+ hours since recipient's last message
      const isSeller = transaction?.seller_id === currentUserId
      
      // Count how many messages current user has sent in this conversation
      const myMessageCount = messages.filter(m => m.sender_id === currentUserId).length
      
      // Find the last message from the recipient (other user)
      const recipientMessages = messages.filter(m => m.sender_id === otherUserId)
      const lastRecipientMessage = recipientMessages[recipientMessages.length - 1]
      
      // Determine if we should send email notification
      let shouldSendEmail = false
      
      if (myMessageCount === 0) {
        // First message from this user in the conversation - always notify
        shouldSendEmail = true
      } else if (lastRecipientMessage) {
        // Check if 2+ hours since recipient's last message
        const lastMessageTime = new Date(lastRecipientMessage.created_at).getTime()
        const twoHoursAgo = Date.now() - (2 * 60 * 60 * 1000)
        shouldSendEmail = lastMessageTime < twoHoursAgo
      } else {
        // Recipient never responded - don't spam them
        shouldSendEmail = false
      }
      
      if (shouldSendEmail) {
        notifyByEmail(
          isSeller ? 'message_reply' : 'new_message',
          otherUserId,
          {
            chatId: conversationId,
            listingTitle: listingTitle || 'Anúncio',
            buyerName: !isSeller ? currentUserName : otherUserName,
            sellerName: isSeller ? currentUserName : otherUserName,
            messagePreview: content.length > 150 ? content.slice(0, 150) + '...' : content,
          }
        )
      }

    } catch (error) {
      console.error("Error sending message:", error)
      setNewMessage(content)
    } finally {
      setSending(false)
    }
  }

  const requestModeratorHelp = async () => {
    if (!helpReason.trim()) return
    setActionLoading(true)

    try {
      await supabase.from('moderator_requests').insert({
        conversation_id: conversationId,
        requester_id: currentUserId,
        reason: helpReason.trim(),
      })

      // Send system message
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        content: `[SISTEMA] ${isSeller ? 'Vendedor' : 'Comprador'} solicitou ajuda de um moderador. Motivo: ${helpReason.trim()}`,
      })

      setShowHelpDialog(false)
      setHelpReason("")
      alert("Pedido de ajuda enviado! Um moderador entrara em contato em breve.")
    } catch (error) {
      console.error("Error requesting help:", error)
      alert("Erro ao enviar pedido. Tente novamente.")
    } finally {
      setActionLoading(false)
    }
  }

  const markAsDelivered = async () => {
    if (!transaction) return
    setActionLoading(true)

    try {
      await supabase
        .from('transactions')
        .update({ seller_marked_delivered_at: new Date().toISOString() })
        .eq('id', transaction.id)

      // Send notification to buyer
      await supabase.from('notifications').insert({
        user_id: transaction.buyer_id,
        type: 'delivery',
        title: 'Conta entregue',
        message: 'O vendedor marcou o pedido como entregue. Por favor, confirme o recebimento.',
        data: { transaction_id: transaction.id }
      })

      // Send system message
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        content: `[SISTEMA] Vendedor marcou o pedido como ENTREGUE. Comprador, por favor confirme o recebimento para liberar o pagamento.`,
      })

      setTransaction({ ...transaction, seller_marked_delivered_at: new Date().toISOString() })
      setShowDeliveryDialog(false)
    } catch (error) {
      console.error("Error marking as delivered:", error)
      alert("Erro ao marcar como entregue. Tente novamente.")
    } finally {
      setActionLoading(false)
    }
  }

  const confirmDelivery = async () => {
    if (!transaction) return
    setActionLoading(true)

    try {
      await supabase
        .from('transactions')
        .update({ 
          delivery_confirmed_at: new Date().toISOString(),
          status: 'completed'
        })
        .eq('id', transaction.id)

      // Update listing status to sold
      const { data: txData } = await supabase
        .from('transactions')
        .select('listing_id')
        .eq('id', transaction.id)
        .single()

      if (txData?.listing_id) {
        await supabase
          .from('listings')
          .update({ status: 'sold' })
          .eq('id', txData.listing_id)
      }

      // Send notification to seller
      await supabase.from('notifications').insert({
        user_id: transaction.seller_id,
        type: 'delivery',
        title: 'Entrega confirmada',
        message: 'O comprador confirmou o recebimento. O pagamento será liberado.',
        data: { transaction_id: transaction.id }
      })

      // Send system message
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        content: `[SISTEMA] Comprador CONFIRMOU o recebimento! Transação concluida com sucesso. O pagamento será liberado para o vendedor.`,
      })

      setTransaction({ ...transaction, delivery_confirmed_at: new Date().toISOString(), status: 'completed' })
      setShowConfirmDialog(false)
      setShowReviewDialog(true)
    } catch (error) {
      console.error("Error confirming delivery:", error)
      alert("Erro ao confirmar. Tente novamente.")
    } finally {
      setActionLoading(false)
    }
  }

  const submitReview = async () => {
    if (!transaction) return
    setActionLoading(true)

    try {
      // Check if review already exists
      const { data: existingReview } = await supabase
        .from('reviews')
        .select('id')
        .eq('transaction_id', transaction.id)
        .eq('reviewer_id', currentUserId)
        .single()

      if (existingReview) {
        alert("Voce já avaliou está transação.")
        setShowReviewDialog(false)
        return
      }

      await supabase.from('reviews').insert({
        transaction_id: transaction.id,
        reviewer_id: currentUserId,
        reviewed_id: transaction.seller_id,
        rating: reviewRating,
        comment: reviewComment.trim() || null,
      })

      // Update seller reputation
      const { data: reviews } = await supabase
        .from('reviews')
        .select('rating')
        .eq('reviewed_id', transaction.seller_id)

      if (reviews && reviews.length > 0) {
        const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        await supabase
          .from('profiles')
          .update({ reputation_score: Math.round(avgRating * 10) / 10 })
          .eq('id', transaction.seller_id)
      }

      // Send notification to seller
      await supabase.from('notifications').insert({
        user_id: transaction.seller_id,
        type: 'review',
        title: 'Nova avaliação',
        message: `Voce recebeu uma avaliação de ${reviewRating} estrelas.`,
        data: { transaction_id: transaction.id }
      })

      setShowReviewDialog(false)
      alert("Avaliação enviada com sucesso!")
    } catch (error) {
      console.error("Error submitting review:", error)
      alert("Erro ao enviar avaliação. Tente novamente.")
    } finally {
      setActionLoading(false)
    }
  }

  // Group messages by date
  const groupedMessages = messages.reduce((groups, message) => {
    const date = new Date(message.created_at).toDateString()
    if (!groups[date]) {
      groups[date] = []
    }
    groups[date].push(message)
    return groups
  }, {} as Record<string, Message[]>)

  // Get user info for a message
  const getUserInfo = (senderId: string) => {
    // Determine role (buyer/seller)
    const actualBuyerId = buyerId || transaction?.buyer_id
    const actualSellerId = sellerId || transaction?.seller_id
    const role = senderId === actualBuyerId ? 'buyer' : senderId === actualSellerId ? 'seller' : null
    
    if (senderId === currentUserId) {
      return {
        name: currentUserName || 'Voce',
        avatar: currentUserAvatar,
        username: currentUserUsername,
        isModerator: false,
        role
      }
    }
    
    const profile = userProfiles.get(senderId)
    if (profile) {
      const isMod = profile.role === 'admin' || profile.role === 'moderator'
      return {
        name: profile.display_name || profile.username,
        avatar: profile.avatar_url,
        username: profile.username,
        isModerator: isMod,
        role: isMod ? null : role
      }
    }

    if (senderId === otherUserId) {
      return {
        name: otherUserName,
        avatar: otherUserAvatar,
        username: otherUserUsername,
        isModerator: false,
        role
      }
    }

    return {
      name: 'Usuário',
      avatar: null,
      username: null,
      isModerator: false,
      role: null
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Safety Bot Message */}
      <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-primary/25 bg-gradient-to-r from-primary/10 to-primary/5 px-3 py-2.5">
        <div className="shrink-0 mt-0.5 w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
          <Bot className="h-3 w-3 text-primary" />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground flex-1">
          <span className="font-semibold text-primary">VaultGG Segurança:</span>{" "}
          <span className="hidden sm:inline">Nunca compartilhe senhas fora desta plataforma. Confirme o recebimento antes de finalizar qualquer transação.</span>
          <span className="sm:hidden">Não compartilhe dados fora do site.</span>{" "}
          <button onClick={() => setShowHelpDialog(true)} className="text-primary underline font-medium hover:no-underline">
            Precisa de ajuda?
          </button>
        </p>
      </div>

      {/* Transaction Status Bar */}
      {transaction && (
        <div className={cn(
          "mb-3 rounded-xl border px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2",
          isCompleted
            ? "border-green-500/25 bg-green-500/5"
            : transaction.seller_marked_delivered_at && !transaction.delivery_confirmed_at
              ? "border-orange-500/25 bg-orange-500/5"
              : "border-yellow-500/25 bg-yellow-500/5"
        )}>
          <div className="flex items-center gap-2">
            {transaction.status === "escrow" && !transaction.seller_marked_delivered_at && (
              <>
                <Package className="h-4 w-4 text-yellow-500 shrink-0" />
                <span className="text-xs font-medium text-yellow-500/90">Em escrow — aguardando entrega</span>
              </>
            )}
            {transaction.seller_marked_delivered_at && !transaction.delivery_confirmed_at && (
              <>
                <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0" />
                <span className="text-xs font-medium text-orange-500/90">Entregue — aguardando sua confirmação</span>
              </>
            )}
            {isCompleted && (
              <>
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                <span className="text-xs font-medium text-green-500">Transação concluida com sucesso</span>
              </>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {canMarkDelivered && (
              <Button size="sm" onClick={() => setShowDeliveryDialog(true)} className="text-xs h-7 px-3">
                <Package className="h-3.5 w-3.5 mr-1.5" />
                Marcar como Entregue
              </Button>
            )}
            {canConfirmDelivery && (
              <Button size="sm" onClick={() => setShowConfirmDialog(true)} className="bg-green-600 hover:bg-green-700 text-xs h-7 px-3">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                Confirmar Recebimento
              </Button>
            )}
            {isBuyer && isCompleted && (
              <Button size="sm" variant="outline" onClick={() => setShowReviewDialog(true)} className="text-xs h-7 px-3">
                <Star className="h-3.5 w-3.5 mr-1.5" />
                Avaliar Vendedor
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto py-2 space-y-2 min-h-0">
        {Object.entries(groupedMessages).map(([date, dateMessages]) => (
          <div key={date}>
            <div className="flex items-center gap-4 my-3">
              <div className="flex-1 h-px bg-border/50" />
              <span className="text-[10px] sm:text-xs text-muted-foreground">
                {formatDate(dateMessages[0].created_at)}
              </span>
              <div className="flex-1 h-px bg-border/50" />
            </div>

            {dateMessages.map((message) => {
              const isOwn = message.sender_id === currentUserId
              const isSystem = message.content.startsWith('[SISTEMA]')
              const isModerator = message.content.startsWith('[MODERADOR]')
              const userInfo = getUserInfo(message.sender_id)
              
              // Clean content
              const displayContent = message.content
                .replace('[SISTEMA] ', '')
                .replace('[MODERADOR] ', '')

              if (isSystem) {
                return (
                  <div key={message.id} className="flex justify-center my-2">
                    <div className="bg-muted/50 border border-border/50 rounded-lg px-3 py-1.5 max-w-[90%]">
                      <p className="text-[10px] sm:text-xs text-muted-foreground text-center">
                        {displayContent}
                      </p>
                    </div>
                  </div>
                )
              }

              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-2 mb-2",
                    isOwn ? "justify-end" : "justify-start"
                  )}
                >
                  {/* Avatar for other users */}
                  {!isOwn && (
                    userInfo.username ? (
                      <Link href={`/perfil/${userInfo.username}`} className="shrink-0 mt-1">
                        <Avatar className="h-8 w-8 hover:ring-2 hover:ring-primary/50 transition-all">
                          <AvatarImage src={userInfo.avatar || undefined} />
                          <AvatarFallback className={cn(
                            userInfo.isModerator || isModerator ? "bg-primary text-primary-foreground" : "bg-muted"
                          )}>
                            {userInfo.isModerator || isModerator ? (
                              <Shield className="h-4 w-4" />
                            ) : (
                              <User className="h-4 w-4" />
                            )}
                          </AvatarFallback>
                        </Avatar>
                      </Link>
                    ) : (
                      <Avatar className="h-8 w-8 shrink-0 mt-1">
                        <AvatarImage src={userInfo.avatar || undefined} />
                        <AvatarFallback className={cn(
                          userInfo.isModerator || isModerator ? "bg-primary text-primary-foreground" : "bg-muted"
                        )}>
                          {userInfo.isModerator || isModerator ? (
                            <Shield className="h-4 w-4" />
                          ) : (
                            <User className="h-4 w-4" />
                          )}
                        </AvatarFallback>
                      </Avatar>
                    )
                  )}
                  
                  <div className={cn("max-w-[75%] sm:max-w-[70%]", isOwn ? "items-end" : "items-start")}>
                    {/* Name label */}
                    {!isOwn && (
                      <div className="flex items-center gap-1.5 mb-0.5 ml-1">
                        {(userInfo.isModerator || isModerator) && (
                          <Shield className="h-3 w-3 text-primary" />
                        )}
                        {userInfo.username ? (
                          <Link 
                            href={`/perfil/${userInfo.username}`}
                            className={cn(
                              "text-xs font-medium hover:underline",
                              (userInfo.isModerator || isModerator) ? "text-primary" : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {userInfo.name}
                            {(userInfo.isModerator || isModerator) && ' (Moderador)'}
                          </Link>
                        ) : (
                          <span className={cn(
                            "text-xs font-medium",
                            (userInfo.isModerator || isModerator) ? "text-primary" : "text-muted-foreground"
                          )}>
                            {userInfo.name}
                            {(userInfo.isModerator || isModerator) && ' (Moderador)'}
                          </span>
                        )}
                        {userInfo.role && !userInfo.isModerator && !isModerator && (
                          <span className={cn(
                            "text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                            userInfo.role === 'seller' 
                              ? "bg-green-500/15 text-green-500 border border-green-500/30" 
                              : "bg-blue-500/15 text-blue-500 border border-blue-500/30"
                          )}>
                            {userInfo.role === 'seller' ? 'Vendedor' : 'Comprador'}
                          </span>
                        )}
                      </div>
                    )}
                    
                    <div
                      className={cn(
                        "rounded-2xl px-3 py-2",
                        isOwn
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : (userInfo.isModerator || isModerator)
                            ? "bg-primary/20 border border-primary/30 text-foreground rounded-bl-md"
                            : "bg-muted text-foreground rounded-bl-md"
                      )}
                    >
                      <p className="text-sm whitespace-pre-wrap break-words">
                        {displayContent}
                      </p>
                      <p className={cn(
                        "text-[10px] mt-0.5",
                        isOwn ? "text-primary-foreground/70" : "text-muted-foreground"
                      )}>
                        {formatTime(message.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Avatar for current user */}
                  {isOwn && (
                    <Avatar className="h-8 w-8 shrink-0 mt-1">
                      <AvatarImage src={currentUserAvatar || undefined} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              )
            })}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input + Help */}
      <div className="pt-2 border-t border-border/50 space-y-2">
        {punishmentMsg ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/8 px-3 py-3">
            <Ban className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-400 leading-relaxed">{punishmentMsg}</p>
          </div>
        ) : (
          <form onSubmit={sendMessage}>
            <div className="flex gap-2 items-end">
              <Input
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="Digite sua mensagem..."
                disabled={sending}
                className="flex-1 h-10 bg-muted/30 border-border/60 focus-visible:ring-primary/40 rounded-xl text-sm"
              />
              <Button
                type="submit"
                disabled={!newMessage.trim() || sending}
                size="icon"
                className="h-10 w-10 shrink-0 rounded-xl bg-primary hover:bg-primary/90"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </form>
        )}
        {!punishmentMsg && (
          <button
            onClick={() => setShowHelpDialog(true)}
            className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-destructive transition-colors mx-auto"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Reportar problema ou pedir ajuda de moderador
          </button>
        )}
      </div>

      {/* Help Dialog */}
      <Dialog open={showHelpDialog} onOpenChange={setShowHelpDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pedir Ajuda de Moderador</DialogTitle>
            <DialogDescription>
              Descreva o problema e um moderador entrara em contato para ajudar.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={helpReason}
            onChange={(e) => setHelpReason(e.target.value)}
            placeholder="Descreva o motivo do seu pedido de ajuda..."
            rows={4}
          />
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowHelpDialog(false)} className="w-full sm:w-auto">
              Cancelar
            </Button>
            <Button onClick={requestModeratorHelp} disabled={!helpReason.trim() || actionLoading} className="w-full sm:w-auto">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Enviar Pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mark Delivered Dialog */}
      <Dialog open={showDeliveryDialog} onOpenChange={setShowDeliveryDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar Entrega</DialogTitle>
            <DialogDescription>
              Ao marcar como entregue, o comprador será notificado para confirmar o recebimento da conta.
              Certifique-se de que já enviou todos os dados de acesso.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowDeliveryDialog(false)} className="w-full sm:w-auto">
              Cancelar
            </Button>
            <Button onClick={markAsDelivered} disabled={actionLoading} className="w-full sm:w-auto">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Package className="h-4 w-4 mr-2" />}
              Marcar como Entregue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Delivery Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar Recebimento</DialogTitle>
            <DialogDescription>
              Ao confirmar, você atesta que recebeu a conta conforme anunciado.
              O pagamento será liberado para o vendedor e a transação será concluida.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)} className="w-full sm:w-auto">
              Cancelar
            </Button>
            <Button onClick={confirmDelivery} disabled={actionLoading} className="bg-green-600 hover:bg-green-700 w-full sm:w-auto">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
              Confirmar Recebimento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Avaliar Vendedor</DialogTitle>
            <DialogDescription>
              Como foi sua experiência com este vendedor? Sua avaliação ajuda outros compradores.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Stars */}
            <div className="flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={cn(
                      "h-8 w-8 transition-colors",
                      star <= reviewRating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground"
                    )}
                  />
                </button>
              ))}
            </div>
            
            <Textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Deixe um comentario (opcional)..."
              rows={3}
            />
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowReviewDialog(false)} className="w-full sm:w-auto">
              Pular
            </Button>
            <Button onClick={submitReview} disabled={actionLoading} className="w-full sm:w-auto">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Star className="h-4 w-4 mr-2" />}
              Enviar Avaliação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
