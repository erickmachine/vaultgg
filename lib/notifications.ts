import { createClient } from '@/lib/supabase/client'

type NotificationType = 
  | 'message' 
  | 'purchase' 
  | 'sale' 
  | 'delivery' 
  | 'review' 
  | 'verification' 
  | 'dispute'
  | 'punishment'
  | 'listing'
  | 'balance'
  | 'system'

interface NotificationData {
  userId: string
  type: NotificationType
  title: string
  message: string
  data?: Record<string, string>
}

export async function sendNotification({ 
  userId, 
  type, 
  title, 
  message, 
  data = {} 
}: NotificationData) {
  const supabase = createClient()
  
  const { error } = await supabase.from('notifications').insert({
    user_id: userId,
    type,
    title,
    message,
    data,
    is_read: false
  })
  
  if (error) {
    console.error('Error sending notification:', error)
  }
  
  return !error
}

// Pre-built notification templates
export const notifications = {
  // Message notifications
  newMessage: (userId: string, senderName: string, conversationId: string) => 
    sendNotification({
      userId,
      type: 'message',
      title: 'Nova mensagem',
      message: `${senderName} enviou uma mensagem para você`,
      data: { conversation_id: conversationId }
    }),

  // Purchase notifications
  purchaseCreated: (sellerId: string, buyerName: string, listingTitle: string, transactionId: string) => 
    sendNotification({
      userId: sellerId,
      type: 'sale',
      title: 'Nova venda!',
      message: `${buyerName} comprou "${listingTitle}"`,
      data: { transaction_id: transactionId }
    }),

  purchasePaid: (sellerId: string, buyerName: string, listingTitle: string, transactionId: string) => 
    sendNotification({
      userId: sellerId,
      type: 'sale',
      title: 'Pagamento confirmado!',
      message: `${buyerName} pagou por "${listingTitle}". Entregue a conta.`,
      data: { transaction_id: transactionId }
    }),

  // Delivery notifications
  itemDelivered: (buyerId: string, sellerName: string, listingTitle: string, transactionId: string) => 
    sendNotification({
      userId: buyerId,
      type: 'delivery',
      title: 'Produto entregue!',
      message: `${sellerName} marcou "${listingTitle}" como entregue. Confirme o recebimento.`,
      data: { transaction_id: transactionId }
    }),

  deliveryConfirmed: (sellerId: string, buyerName: string, listingTitle: string, transactionId: string) => 
    sendNotification({
      userId: sellerId,
      type: 'delivery',
      title: 'Entrega confirmada!',
      message: `${buyerName} confirmou o recebimento de "${listingTitle}"`,
      data: { transaction_id: transactionId }
    }),

  // Review notifications
  newReview: (userId: string, reviewerName: string, rating: number) => 
    sendNotification({
      userId,
      type: 'review',
      title: 'Nova avaliação!',
      message: `${reviewerName} te avaliou com ${rating} estrelas`,
      data: {}
    }),

  // Verification notifications
  verificationApproved: (userId: string) => 
    sendNotification({
      userId,
      type: 'verification',
      title: 'Verificação aprovada!',
      message: 'Sua identidade foi verificada com sucesso. Agora você tem acesso a todos os recursos.',
      data: { status: 'approved' }
    }),

  verificationRejected: (userId: string) => 
    sendNotification({
      userId,
      type: 'verification',
      title: 'Verificação rejeitada',
      message: 'Seus documentos foram rejeitados. Por favor, envie documentos claros e legiveis.',
      data: { status: 'rejected' }
    }),

  // Dispute notifications
  disputeOpened: (userId: string, conversationId: string) => 
    sendNotification({
      userId,
      type: 'dispute',
      title: 'Chamado de suporte aberto',
      message: 'Um moderador foi chamado para ajudar na sua transação.',
      data: { conversation_id: conversationId }
    }),

  disputeResolved: (userId: string, conversationId: string) => 
    sendNotification({
      userId,
      type: 'dispute',
      title: 'Chamado resolvido',
      message: 'O moderador resolveu o chamado da sua transação.',
      data: { conversation_id: conversationId }
    }),

  // Punishment notifications
  punishmentApplied: (userId: string, punishmentType: string, reason: string, expiresLabel: string) =>
    sendNotification({
      userId,
      type: 'punishment',
      title: punishmentType === 'ban' ? 'Sua conta foi banida' : punishmentType === 'restrict' ? 'Sua conta foi restrita' : 'Voce foi silenciado',
      message: `Motivo: ${reason}. Duração: ${expiresLabel}. Em caso de dúvidas, abra um chamado de suporte.`,
      data: { punishment_type: punishmentType }
    }),

  punishmentRemoved: (userId: string) =>
    sendNotification({
      userId,
      type: 'punishment',
      title: 'Punição removida',
      message: 'Sua punição foi removida por um moderador. Você pode usar a plataforma normalmente.',
      data: { punishment_type: 'removed' }
    }),

  // Listing notifications
  listingApproved: (userId: string, listingTitle: string, listingId: string) =>
    sendNotification({
      userId,
      type: 'listing',
      title: 'Anúncio aprovado!',
      message: `Seu anúncio "${listingTitle}" foi aprovado e está disponível no marketplace.`,
      data: { listing_id: listingId }
    }),

  listingRejected: (userId: string, listingTitle: string, reason: string) =>
    sendNotification({
      userId,
      type: 'listing',
      title: 'Anúncio reprovado',
      message: `Seu anúncio "${listingTitle}" foi reprovado. Motivo: ${reason}`,
      data: {}
    }),

  // Balance notifications
  balanceCredited: (userId: string, amount: number) =>
    sendNotification({
      userId,
      type: 'balance',
      title: 'Saldo adicionado',
      message: `R$ ${amount.toFixed(2)} foi adicionado ao seu saldo VaultGG.`,
      data: { amount: String(amount) }
    }),

  withdrawalApproved: (userId: string, amount: number) =>
    sendNotification({
      userId,
      type: 'balance',
      title: 'Saque aprovado',
      message: `Seu saque de R$ ${amount.toFixed(2)} foi aprovado e será processado em até 2 dias úteis.`,
      data: { amount: String(amount) }
    }),

  withdrawalRejected: (userId: string, amount: number, reason: string) =>
    sendNotification({
      userId,
      type: 'balance',
      title: 'Saque recusado',
      message: `Seu saque de R$ ${amount.toFixed(2)} foi recusado. Motivo: ${reason}`,
      data: { amount: String(amount) }
    }),

  // System notifications
  welcome: (userId: string, username: string) => 
    sendNotification({
      userId,
      type: 'system',
      title: 'Bem-vindo ao VaultGG!',
      message: `Olá ${username}! Sua conta foi criada com sucesso. Explore o marketplace.`,
      data: {}
    }),
}
