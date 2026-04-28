import 'server-only'
import { Resend } from 'resend'

function getResend() {
  return new Resend(process.env.RESEND_API_KEY || 'placeholder')
}

const FROM_EMAIL = 'VaultGG <noreply@vaultgg.com.br>'
const LOGO_URL = 'https://vaultgg.com.br/logo.png'
const SITE_URL = 'https://vaultgg.com.br'

// Base template with VaultGG branding
function baseTemplate(content: string, preheader?: string) {
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VaultGG</title>
  ${preheader ? `<span style="display:none;font-size:1px;color:#0a0a0f;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${preheader}</span>` : ''}
</head>
<body style="margin:0;padding:0;background-color:#0a0a0f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a0f;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#111113;border-radius:16px;overflow:hidden;border:1px solid #1f1f23;">
          <!-- Header -->
          <tr>
            <td style="padding:32px 40px;text-align:center;border-bottom:1px solid #1f1f23;">
              <a href="${SITE_URL}" style="display:inline-block;">
                <img src="${LOGO_URL}" alt="VaultGG" height="48" style="height:48px;width:auto;" />
              </a>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:40px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px;text-align:center;border-top:1px solid #1f1f23;background-color:#0d0d0f;">
              <p style="margin:0 0 8px;font-size:13px;color:#71717a;">
                Marketplace #1 do Brasil para contas de jogos
              </p>
              <p style="margin:0;font-size:12px;color:#52525b;">
                © ${new Date().getFullYear()} VaultGG. Todos os direitos reservados.
              </p>
              <p style="margin:16px 0 0;font-size:12px;">
                <a href="${SITE_URL}" style="color:#2dd4bf;text-decoration:none;">Acessar VaultGG</a>
                <span style="color:#3f3f46;margin:0 8px;">|</span>
                <a href="${SITE_URL}/suporte" style="color:#2dd4bf;text-decoration:none;">Suporte</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

// Helper for buttons
function primaryButton(text: string, url: string) {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr>
        <td align="center">
          <a href="${url}" style="display:inline-block;background-color:#2dd4bf;color:#0a0a0f;font-weight:600;font-size:14px;padding:14px 32px;border-radius:8px;text-decoration:none;">
            ${text}
          </a>
        </td>
      </tr>
    </table>`
}

// Helper for info boxes
function infoBox(content: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') {
  const colors = {
    info: { bg: '#1e3a5f', border: '#3b82f6', text: '#93c5fd' },
    success: { bg: '#14532d', border: '#22c55e', text: '#86efac' },
    warning: { bg: '#422006', border: '#f59e0b', text: '#fcd34d' },
    error: { bg: '#450a0a', border: '#ef4444', text: '#fca5a5' }
  }
  const c = colors[type]
  return `
    <div style="background-color:${c.bg};border:1px solid ${c.border};border-radius:8px;padding:16px;margin:16px 0;">
      <p style="margin:0;font-size:14px;color:${c.text};">${content}</p>
    </div>`
}

export type EmailType = 
  | 'new_message'
  | 'message_reply'
  | 'verification_submitted'
  | 'verification_approved'
  | 'verification_rejected'
  | 'purchase_completed'
  | 'sale_completed'
  | 'vgg_points_credited'
  | 'withdrawal_approved'
  | 'withdrawal_rejected'
  | 'new_order'
  | 'order_delivered'
  | 'moderator_alert'

interface SendEmailParams {
  to: string
  type: EmailType
  data: Record<string, any>
}

export async function sendEmail({ to, type, data }: SendEmailParams) {
  if (!process.env.RESEND_API_KEY) {
    console.error('[Email] RESEND_API_KEY not configured')
    return { success: false, error: 'Email service not configured' }
  }

  const { subject, html, preheader } = getEmailContent(type, data)

  try {
    const result = await getResend().emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      html: baseTemplate(html, preheader)
    })
    return { success: true, data: result }
  } catch (error) {
    console.error('[Email] Failed to send:', error)
    return { success: false, error }
  }
}

function getEmailContent(type: EmailType, data: Record<string, any>): { subject: string; html: string; preheader?: string } {
  switch (type) {
    // ============ MENSAGENS ============
    case 'new_message':
      return {
        subject: '💬 Comprador Enviou uma Mensagem!',
        preheader: `${data.buyerName} enviou uma mensagem sobre "${data.listingTitle}"`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">
            Nova Mensagem Recebida
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Você recebeu uma mensagem de um comprador interessado.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Anúncio</p>
            <p style="margin:0 0 16px;font-size:16px;font-weight:600;color:#ffffff;">${data.listingTitle}</p>
            
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">De</p>
            <p style="margin:0 0 16px;font-size:15px;color:#ffffff;">${data.buyerName}</p>
            
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Mensagem</p>
            <p style="margin:0;font-size:15px;color:#e4e4e7;line-height:1.6;background-color:#0d0d0f;padding:12px;border-radius:8px;">${data.messagePreview}</p>
          </div>
          
          ${primaryButton('Responder Mensagem', `${SITE_URL}/dashboard/mensagens/${data.chatId}`)}
          
          <p style="margin:24px 0 0;font-size:13px;color:#71717a;text-align:center;">
            Responda rapidamente para aumentar suas chances de venda!
          </p>
        `
      }

    case 'message_reply':
      return {
        subject: '💬 Vendedor Respondeu Sua Mensagem!',
        preheader: `${data.sellerName} respondeu sobre "${data.listingTitle}"`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">
            Você Recebeu uma Resposta
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            O vendedor respondeu sua mensagem sobre o anúncio.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Anúncio</p>
            <p style="margin:0 0 16px;font-size:16px;font-weight:600;color:#ffffff;">${data.listingTitle}</p>
            
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">De</p>
            <p style="margin:0 0 16px;font-size:15px;color:#ffffff;">${data.sellerName}</p>
            
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Resposta</p>
            <p style="margin:0;font-size:15px;color:#e4e4e7;line-height:1.6;background-color:#0d0d0f;padding:12px;border-radius:8px;">${data.messagePreview}</p>
          </div>
          
          ${primaryButton('Ver Conversa', `${SITE_URL}/dashboard/mensagens/${data.chatId}`)}
        `
      }

    // ============ VERIFICAÇÃO ============
    case 'verification_submitted':
      return {
        subject: '📋 Documentos Recebidos - Em Análise',
        preheader: 'Seus documentos foram recebidos e estão sendo analisados',
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">
            Documentos em Análise
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Recebemos seus documentos de verificação e eles estão sendo analisados pela nossa equipe.
          </p>
          
          ${infoBox('O processo de verificação leva até <strong>48 horas úteis</strong>. Você receberá um email assim que a análise for concluída.', 'info')}
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin:24px 0;">
            <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#ffffff;">O que acontece agora?</p>
            <ul style="margin:0;padding-left:20px;color:#a1a1aa;font-size:14px;line-height:1.8;">
              <li>Nossa equipe irá verificar a autenticidade do documento</li>
              <li>Confirmaremos se os dados estão legíveis</li>
              <li>Você será notificado sobre o resultado</li>
            </ul>
          </div>
          
          ${primaryButton('Acompanhar Status', `${SITE_URL}/dashboard/configuracoes`)}
        `
      }

    case 'verification_approved':
      return {
        subject: '✅ Verificação Aprovada!',
        preheader: 'Parabéns! Sua conta foi verificada com sucesso',
        html: `
          <div style="text-align:center;margin-bottom:24px;">
            <div style="display:inline-block;background-color:#14532d;border-radius:50%;padding:16px;margin-bottom:16px;">
              <img src="https://api.iconify.design/lucide:shield-check.svg?color=%2322c55e" alt="" width="40" height="40" />
            </div>
          </div>
          
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#22c55e;text-align:center;">
            Conta Verificada!
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;text-align:center;">
            Parabéns, ${data.userName}! Sua identidade foi confirmada com sucesso.
          </p>
          
          ${infoBox('Agora você tem acesso a todos os recursos da plataforma, incluindo limites maiores de saque e o selo de verificado no seu perfil.', 'success')}
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin:24px 0;">
            <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#ffffff;">Benefícios da conta verificada:</p>
            <ul style="margin:0;padding-left:20px;color:#a1a1aa;font-size:14px;line-height:1.8;">
              <li>Selo de verificado no perfil</li>
              <li>Limite de saque aumentado</li>
              <li>Maior confiança dos compradores</li>
              <li>Prioridade no suporte</li>
            </ul>
          </div>
          
          ${primaryButton('Acessar Dashboard', `${SITE_URL}/dashboard`)}
        `
      }

    case 'verification_rejected':
      return {
        subject: '❌ Verificação Não Aprovada',
        preheader: 'Seus documentos não foram aprovados. Veja o motivo.',
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">
            Verificação Não Aprovada
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Infelizmente não foi possível aprovar seus documentos de verificação.
          </p>
          
          ${infoBox(`<strong>Motivo:</strong> ${data.rejectionReason || 'Documentos ilegíveis ou inválidos'}`, 'error')}
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin:24px 0;">
            <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#ffffff;">Para uma nova tentativa, certifique-se de:</p>
            <ul style="margin:0;padding-left:20px;color:#a1a1aa;font-size:14px;line-height:1.8;">
              <li>Enviar foto nítida da FRENTE e VERSO do documento</li>
              <li>Garantir que todos os dados estejam legíveis</li>
              <li>Usar documento dentro da validade</li>
              <li>Evitar reflexos e sombras na foto</li>
            </ul>
          </div>
          
          ${primaryButton('Enviar Novos Documentos', `${SITE_URL}/dashboard/configuracoes`)}
        `
      }

    // ============ COMPRAS E VENDAS ============
    case 'purchase_completed':
      return {
        subject: '🎮 Compra Realizada com Sucesso!',
        preheader: `Você comprou "${data.listingTitle}"`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">
            Compra Confirmada!
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Sua compra foi processada com sucesso.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Produto</p>
            <p style="margin:0 0 16px;font-size:18px;font-weight:600;color:#ffffff;">${data.listingTitle}</p>
            
            <div style="display:flex;justify-content:space-between;padding-top:16px;border-top:1px solid #2a2a2d;">
              <div>
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Vendedor</p>
                <p style="margin:0;font-size:14px;color:#ffffff;">${data.sellerName}</p>
              </div>
              <div style="text-align:right;">
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Valor Pago</p>
                <p style="margin:0;font-size:18px;font-weight:700;color:#2dd4bf;">${data.amount}</p>
              </div>
            </div>
          </div>
          
          ${infoBox('O vendedor tem até 24 horas para entregar os dados da conta. Acompanhe pelo chat.', 'info')}
          
          ${primaryButton('Acompanhar Pedido', `${SITE_URL}/dashboard/compras/${data.orderId}`)}
        `
      }

    case 'sale_completed':
      return {
        subject: '💰 Você Realizou uma Venda!',
        preheader: `"${data.listingTitle}" foi vendido por ${data.amount}`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#2dd4bf;">
            Nova Venda Realizada!
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Parabéns! Você acabou de realizar uma venda.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Produto Vendido</p>
            <p style="margin:0 0 16px;font-size:18px;font-weight:600;color:#ffffff;">${data.listingTitle}</p>
            
            <div style="display:flex;justify-content:space-between;padding-top:16px;border-top:1px solid #2a2a2d;">
              <div>
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Comprador</p>
                <p style="margin:0;font-size:14px;color:#ffffff;">${data.buyerName}</p>
              </div>
              <div style="text-align:right;">
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Valor da Venda</p>
                <p style="margin:0;font-size:18px;font-weight:700;color:#2dd4bf;">${data.amount}</p>
              </div>
            </div>
          </div>
          
          ${infoBox('<strong>Importante:</strong> Você tem até 24 horas para entregar os dados da conta ao comprador pelo chat.', 'warning')}
          
          ${primaryButton('Entregar Pedido', `${SITE_URL}/dashboard/vendas/${data.orderId}`)}
        `
      }

    case 'order_delivered':
      return {
        subject: '📦 Pedido Entregue!',
        preheader: `Os dados de "${data.listingTitle}" foram entregues`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">
            Dados Entregues!
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            O vendedor entregou os dados da sua compra. Verifique e confirme o recebimento.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Produto</p>
            <p style="margin:0;font-size:16px;font-weight:600;color:#ffffff;">${data.listingTitle}</p>
          </div>
          
          ${infoBox('Verifique se os dados estão corretos e confirme o recebimento para liberar o pagamento ao vendedor.', 'info')}
          
          ${primaryButton('Verificar e Confirmar', `${SITE_URL}/dashboard/compras/${data.orderId}`)}
        `
      }

    // ============ VGG POINTS ============
    case 'vgg_points_credited':
      return {
        subject: '🪙 VGG Points Creditados!',
        preheader: `${data.points} VGG Points foram adicionados à sua conta`,
        html: `
          <div style="text-align:center;margin-bottom:24px;">
            <div style="display:inline-block;background-color:#422006;border-radius:50%;padding:16px;margin-bottom:16px;">
              <img src="https://api.iconify.design/lucide:coins.svg?color=%23fbbf24" alt="" width="40" height="40" />
            </div>
          </div>
          
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#fbbf24;text-align:center;">
            +${data.points} VGG Points
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;text-align:center;">
            Seus VGG Points foram creditados com sucesso!
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;text-align:center;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Novo Saldo</p>
            <p style="margin:0;font-size:32px;font-weight:700;color:#fbbf24;">${data.newBalance} VGG</p>
          </div>
          
          <p style="margin:0 0 24px;font-size:14px;color:#a1a1aa;text-align:center;">
            ${data.reason || 'Compra de VGG Points via PIX'}
          </p>
          
          ${primaryButton('Usar Meus Points', `${SITE_URL}/dashboard/loja-vgg`)}
        `
      }

    // ============ SAQUES ============
    case 'withdrawal_approved':
      return {
        subject: '✅ Saque Aprovado!',
        preheader: `Seu saque de ${data.amount} foi aprovado`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#22c55e;">
            Saque Aprovado!
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Seu pedido de saque foi aprovado e o valor será transferido em breve.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <div style="text-align:center;padding-bottom:16px;border-bottom:1px solid #2a2a2d;margin-bottom:16px;">
              <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Valor do Saque</p>
              <p style="margin:0;font-size:28px;font-weight:700;color:#22c55e;">${data.amount}</p>
            </div>
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Chave PIX</p>
            <p style="margin:0;font-size:14px;color:#ffffff;">${data.pixKey}</p>
          </div>
          
          ${infoBox('O valor será depositado em até 24 horas úteis.', 'success')}
          
          ${primaryButton('Ver Histórico', `${SITE_URL}/dashboard/carteira`)}
        `
      }

    case 'withdrawal_rejected':
      return {
        subject: '❌ Saque Não Aprovado',
        preheader: `Seu pedido de saque não foi aprovado`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">
            Saque Não Aprovado
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Infelizmente não foi possível aprovar seu pedido de saque.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Valor Solicitado</p>
            <p style="margin:0;font-size:20px;font-weight:600;color:#ffffff;">${data.amount}</p>
          </div>
          
          ${infoBox(`<strong>Motivo:</strong> ${data.reason || 'Entre em contato com o suporte para mais informações.'}`, 'error')}
          
          <p style="margin:24px 0;font-size:14px;color:#a1a1aa;">
            O valor foi devolvido ao seu saldo na plataforma. Se você acredita que houve um erro, entre em contato com nosso suporte.
          </p>
          
          ${primaryButton('Falar com Suporte', `${SITE_URL}/suporte`)}
        `
      }

    case 'new_order':
      return {
        subject: '🛒 Novo Pedido Recebido!',
        preheader: `Você recebeu um novo pedido de ${data.buyerName}`,
        html: `
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#2dd4bf;">
            Novo Pedido!
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;">
            Você recebeu um novo pedido. Entregue os dados em até 24 horas.
          </p>
          
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Produto</p>
            <p style="margin:0 0 16px;font-size:18px;font-weight:600;color:#ffffff;">${data.listingTitle}</p>
            
            <div style="display:flex;justify-content:space-between;padding-top:16px;border-top:1px solid #2a2a2d;">
              <div>
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Comprador</p>
                <p style="margin:0;font-size:14px;color:#ffffff;">${data.buyerName}</p>
              </div>
              <div style="text-align:right;">
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Valor</p>
                <p style="margin:0;font-size:18px;font-weight:700;color:#2dd4bf;">${data.amount}</p>
              </div>
            </div>
          </div>
          
          ${infoBox('<strong>Atenção:</strong> Você tem 24 horas para entregar os dados. Após esse prazo, o pedido pode ser cancelado.', 'warning')}
          
          ${primaryButton('Entregar Dados', `${SITE_URL}/dashboard/vendas/${data.orderId}`)}
        `
      }

    // ============ ALERTA DO MODERADOR ============
    case 'moderator_alert':
      return {
        subject: `⚠️ Alerta: ${data.alertTitle || 'Ação Necessária na Sua Negociação'}`,
        preheader: data.alertMessage || 'Você tem uma pendência em uma negociação',
        html: `
          <div style="text-align:center;margin-bottom:24px;">
            <div style="display:inline-block;background-color:#422006;border-radius:50%;padding:16px;margin-bottom:16px;">
              <img src="https://api.iconify.design/lucide:alert-triangle.svg?color=%23f59e0b" alt="" width="40" height="40" />
            </div>
          </div>
          
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#f59e0b;text-align:center;">
            ${data.alertTitle || 'Atenção Necessária'}
          </h1>
          <p style="margin:0 0 24px;font-size:15px;color:#a1a1aa;text-align:center;">
            Um moderador da VaultGG enviou um alerta sobre sua negociação.
          </p>
          
          ${data.listingTitle ? `
          <div style="background-color:#1a1a1d;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:0.5px;">Anúncio</p>
            <p style="margin:0;font-size:16px;font-weight:600;color:#ffffff;">${data.listingTitle}</p>
          </div>
          ` : ''}
          
          ${infoBox(`<strong>Mensagem do Moderador:</strong><br><br>${data.alertMessage}`, 'warning')}
          
          <p style="margin:24px 0;font-size:14px;color:#a1a1aa;text-align:center;">
            Por favor, verifique sua negociação e tome as ações necessárias o mais rápido possível.
          </p>
          
          ${primaryButton('Ver Negociação', `${SITE_URL}/dashboard/mensagens/${data.chatId}`)}
          
          <p style="margin:24px 0 0;font-size:12px;color:#71717a;text-align:center;">
            Se tiver dúvidas, responda diretamente no chat da negociação.
          </p>
        `
      }

    default:
      return {
        subject: 'Notificação VaultGG',
        html: `<p style="color:#ffffff;">Você tem uma nova notificação na VaultGG.</p>${primaryButton('Ver Notificação', SITE_URL)}`
      }
  }
}
