import { createClient } from "@/lib/supabase/server"

export const VGG_BONUSES = {
  SIGNUP: 100,
  FIRST_PURCHASE: 300,
  REVIEW: 50,
  SALE_PERCENT: 0.02, // 2% do valor da venda em pontos (ex: R$100 = 200 pts)
}

export const VGG_PURCHASE_RATE = 100 // R$1 = 100 VGG Points

export async function awardPoints(
  userId: string,
  amount: number,
  type: string,
  description: string,
  referenceId?: string
) {
  const supabase = await createClient()

  // Inserir transação
  await supabase.from("vgg_points_transactions").insert({
    user_id: userId,
    amount,
    type,
    description,
    reference_id: referenceId || null,
  })

  // Atualizar saldo
  const { data: profile } = await supabase
    .from("profiles")
    .select("vgg_points")
    .eq("id", userId)
    .single()

  const newBalance = (profile?.vgg_points ?? 0) + amount
  await supabase.from("profiles").update({ vgg_points: newBalance }).eq("id", userId)

  return newBalance
}

export async function hasReceivedBonus(userId: string, type: string): Promise<boolean> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("vgg_points_transactions")
    .select("id")
    .eq("user_id", userId)
    .eq("type", type)
    .maybeSingle()
  return !!data
}

export async function awardSignupBonus(userId: string) {
  const already = await hasReceivedBonus(userId, "bonus_signup")
  if (already) return
  await awardPoints(userId, VGG_BONUSES.SIGNUP, "bonus_signup", "Bonus de boas-vindas ao VaultGG!")
}

export async function awardFirstPurchaseBonus(userId: string) {
  const already = await hasReceivedBonus(userId, "bonus_first_purchase")
  if (already) return
  await awardPoints(userId, VGG_BONUSES.FIRST_PURCHASE, "bonus_first_purchase", "Bonus da sua primeira compra!")
}

export async function awardReviewBonus(userId: string, reviewId: string) {
  await awardPoints(userId, VGG_BONUSES.REVIEW, "bonus_review", "Bonus por avaliar um vendedor", reviewId)
}

export async function awardSaleBonus(sellerId: string, saleValueBRL: number, transactionId: string) {
  const points = Math.floor(saleValueBRL * VGG_BONUSES.SALE_PERCENT * VGG_PURCHASE_RATE)
  if (points <= 0) return
  await awardPoints(
    sellerId,
    points,
    "bonus_sale",
    `Bonus de venda: +${points} VGG Points`,
    transactionId
  )
}
