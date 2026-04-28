// Email types - duplicated here to avoid importing from server-only lib/email.ts
export type EmailType = 
  | 'new_message'
  | 'message_reply'
  | 'verification_submitted'
  | 'verification_approved'
  | 'verification_rejected'
  | 'vgg_points_credited'
  | 'purchase_completed'
  | 'sale_completed'
  | 'moderator_alert'

/**
 * Send an email notification to a user
 * This can be called from client or server components
 * It makes a fetch call to the API route which handles the actual email sending
 */
export async function notifyByEmail(
  type: EmailType,
  userId: string,
  data: Record<string, any>
): Promise<boolean> {
  try {
    const res = await fetch('/api/notify/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, userId, data }),
    })
    
    // Don't try to parse JSON - just check if request succeeded
    if (!res.ok) {
      console.error('[Notify] Email API error:', res.status)
    }
    
    return res.ok
  } catch (error) {
    // Silently fail - email notification should not break main functionality
    console.error('[Notify] Failed to send email:', error)
    return false
  }
}
