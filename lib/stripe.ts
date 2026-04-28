import 'server-only'

import Stripe from 'stripe'

// Lazy initialization to avoid errors during build
let stripeClient: Stripe | null = null

export function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) {
      throw new Error('STRIPE_SECRET_KEY is not set. Please configure your Stripe API key.')
    }
    stripeClient = new Stripe(key)
  }
  return stripeClient
}

// For backwards compatibility
export const stripe = {
  get checkout() { return getStripe().checkout },
  get customers() { return getStripe().customers },
  get paymentIntents() { return getStripe().paymentIntents },
}
