// VaultGG Database Types

export interface Profile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  is_verified: boolean
  is_seller: boolean
  reputation_score: number
  total_sales: number
  total_purchases: number
  created_at: string
  updated_at: string
}

export interface GameField {
  name: string
  label: string
  type: 'text' | 'number' | 'select' | 'boolean'
  required: boolean
  options?: string[]
}

export interface Game {
  id: string
  name: string
  slug: string
  icon_url: string | null
  cover_url: string | null
  fields: GameField[]
  rank_tiers?: string[] // Derived from fields for convenience
  is_active: boolean
  created_at: string
}

// Helper to extract rank options from game fields
export function getRankTiers(game: Game): string[] {
  const rankField = game.fields?.find(f => f.name === 'rank' && f.type === 'select')
  return rankField?.options || []
}

export type ListingStatus = 'active' | 'sold' | 'paused' | 'removed'

export interface Listing {
  id: string
  seller_id: string
  game_id: string
  title: string
  description: string | null
  price: number
  game_data: Record<string, unknown>
  images: string[]
  status: ListingStatus
  is_featured: boolean
  views: number
  has_auto_delivery: boolean
  auto_delivery_encrypted: string | null
  created_at: string
  updated_at: string
  // Joined relations
  seller?: Profile
  game?: Game
}

// Listing with all relations populated
export interface ListingWithDetails extends Listing {
  seller: Profile
  game: Game
}

export type TransactionStatus = 
  | 'pending' 
  | 'paid' 
  | 'escrow' 
  | 'delivered' 
  | 'confirmed' 
  | 'disputed' 
  | 'refunded' 
  | 'completed'

export interface Transaction {
  id: string
  listing_id: string
  buyer_id: string
  seller_id: string
  amount: number
  platform_fee: number
  status: TransactionStatus
  payment_method: string | null
  payment_id: string | null
  escrow_released_at: string | null
  created_at: string
  updated_at: string
  // Joined relations
  listing?: Listing
  buyer?: Profile
  seller?: Profile
}

export interface Review {
  id: string
  transaction_id: string
  reviewer_id: string
  reviewed_id: string
  rating: number
  comment: string | null
  is_buyer_review: boolean
  created_at: string
  // Joined relations
  reviewer?: Profile
  reviewed?: Profile
}

export interface Conversation {
  id: string
  listing_id: string | null
  participant_1: string
  participant_2: string
  last_message_at: string
  created_at: string
  // Joined relations
  listing?: Listing
  other_participant?: Profile
  last_message?: Message
  unread_count?: number
}

export interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  is_read: boolean
  created_at: string
  // Joined relations
  sender?: Profile
}

export type DisputeStatus = 
  | 'open' 
  | 'investigating' 
  | 'resolved_buyer' 
  | 'resolved_seller' 
  | 'closed'

export interface Dispute {
  id: string
  transaction_id: string
  opened_by: string
  reason: string
  evidence: string[]
  status: DisputeStatus
  admin_notes: string | null
  resolved_at: string | null
  created_at: string
  // Joined relations
  transaction?: Transaction
  opener?: Profile
}

// Helper types for forms
export interface CreateListingInput {
  game_id: string
  title: string
  description?: string
  price: number
  game_data: Record<string, unknown>
  images?: string[]
}

export interface UpdateListingInput extends Partial<CreateListingInput> {
  status?: ListingStatus
}

export interface CreateTransactionInput {
  listing_id: string
  payment_method: string
}

export interface CreateReviewInput {
  transaction_id: string
  rating: number
  comment?: string
}

export interface CreateMessageInput {
  conversation_id: string
  content: string
}
