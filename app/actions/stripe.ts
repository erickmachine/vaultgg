"use server"

import { getStripe } from "@/lib/stripe"
import { createClient } from "@/lib/supabase/server"

export async function createCheckoutSession(
  listingId: string,
  transactionId: string
) {
  const supabase = await createClient()
  
  // Get the current user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: "Voce precisa estar logado para comprar" }
  }

  // Get listing details
  const { data: listing, error: listingError } = await supabase
    .from('listings')
    .select('id, title, price, seller_id, status')
    .eq('id', listingId)
    .single()

  if (listingError || !listing) {
    return { error: "Anúncio não encontrado" }
  }

  if (listing.status === 'sold') {
    return { error: "Este anúncio já foi vendido" }
  }

  if (listing.seller_id === user.id) {
    return { error: "Voce não pode comprar seu proprio anúncio" }
  }

  // Get or create Stripe customer
  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id, email, display_name')
    .eq('id', user.id)
    .single()

  let customerId = profile?.stripe_customer_id

  if (!customerId) {
    // Create Stripe customer
    const stripe = getStripe()
    const customer = await stripe.customers.create({
      email: profile?.email || user.email,
      name: profile?.display_name || undefined,
      metadata: {
        supabase_user_id: user.id
      }
    })
    customerId = customer.id

    // Save customer ID to profile
    await supabase
      .from('profiles')
      .update({ stripe_customer_id: customerId })
      .eq('id', user.id)
  }

  // Calculate platform fee (10%)
  const platformFeePercent = 10
  const priceInCents = Math.round(listing.price * 100)
  const platformFee = Math.round(priceInCents * platformFeePercent / 100)

  // Create checkout session
  try {
    const stripe = getStripe()
    
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vaultgg.com.br'
    
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [
        {
          price_data: {
            currency: 'brl',
            product_data: {
              name: listing.title,
              description: `Compra de conta - VaultGG`,
            },
            unit_amount: priceInCents,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      payment_intent_data: {
        metadata: {
          listing_id: listingId,
          transaction_id: transactionId,
          buyer_id: user.id,
          seller_id: listing.seller_id,
          platform_fee: platformFee.toString()
        }
      },
      metadata: {
        listing_id: listingId,
        transaction_id: transactionId,
        buyer_id: user.id,
        seller_id: listing.seller_id
      },
      success_url: `${baseUrl}/pagamento/sucesso?session_id={CHECKOUT_SESSION_ID}&transaction_id=${transactionId}`,
      cancel_url: `${baseUrl}/pagamento/cancelado?transaction_id=${transactionId}`,
    })

    return { sessionId: session.id, url: session.url }
  } catch (error: unknown) {
    console.error("Stripe session creation error:", error)
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido"
    return { error: `Erro ao criar sessao de pagamento: ${errorMessage}` }
  }
}

export async function getCheckoutSession(sessionId: string) {
  try {
    const stripe = getStripe()
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    return { session }
  } catch (error) {
    console.error("Error retrieving session:", error)
    return { error: "Sessao não encontrada" }
  }
}

export async function verifyPayment(sessionId: string) {
  try {
    const stripe = getStripe()
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent']
    })

    if (session.payment_status === 'paid') {
      const transactionId = session.metadata?.transaction_id
      
      if (transactionId) {
        const supabase = await createClient()
        
        // Update transaction to escrow
        await supabase
          .from('transactions')
          .update({
            status: 'escrow',
            stripe_payment_intent_id: typeof session.payment_intent === 'string' 
              ? session.payment_intent 
              : session.payment_intent?.id,
            updated_at: new Date().toISOString()
          })
          .eq('id', transactionId)

        // Mark listing as sold
        const listingId = session.metadata?.listing_id
        if (listingId) {
          await supabase
            .from('listings')
            .update({ status: 'sold' })
            .eq('id', listingId)
        }

        // Notify seller
        const sellerId = session.metadata?.seller_id
        if (sellerId) {
          await supabase.from('notifications').insert({
            user_id: sellerId,
            type: 'sale',
            title: 'Nova venda!',
            message: 'Um comprador pagou pelo seu anúncio. Envie os dados da conta para continuar.',
            data: { transaction_id: transactionId }
          })
        }

        return { success: true, transactionId }
      }
    }

    return { success: false, status: session.payment_status }
  } catch (error) {
    console.error("Error verifying payment:", error)
    return { error: "Erro ao verificar pagamento" }
  }
}
