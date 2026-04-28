import type { SupabaseClient } from "@supabase/supabase-js"

export type PunishmentType = "mute" | "restrict" | "ban" | null

export interface PunishmentStatus {
  isPunished: boolean
  type: PunishmentType
  reason: string | null
  expiresAt: string | null
  isExpired: boolean
  /** Não pode enviar mensagens */
  cannotChat: boolean
  /** Não pode criar anúncios ou comprar */
  cannotTrade: boolean
}

export async function checkUserPunishment(
  supabase: SupabaseClient,
  userId: string
): Promise<PunishmentStatus> {
  const { data } = await supabase
    .from("profiles")
    .select("punishment_type, punishment_reason, punishment_expires_at, is_banned")
    .eq("id", userId)
    .single()

  if (!data) {
    return { isPunished: false, type: null, reason: null, expiresAt: null, isExpired: false, cannotChat: false, cannotTrade: false }
  }

  const type = data.punishment_type as PunishmentType
  const expiresAt = data.punishment_expires_at as string | null
  const isExpired = expiresAt ? new Date(expiresAt) < new Date() : false
  const isActive = !!type && !isExpired

  return {
    isPunished: isActive,
    type: isActive ? type : null,
    reason: data.punishment_reason as string | null,
    expiresAt,
    isExpired,
    cannotChat: isActive && (type === "mute" || type === "restrict" || type === "ban"),
    cannotTrade: isActive && (type === "restrict" || type === "ban"),
  }
}

export function getPunishmentMessage(status: PunishmentStatus): string {
  if (!status.isPunished) return ""
  const expiry = status.expiresAt
    ? ` Expira em: ${new Date(status.expiresAt).toLocaleDateString("pt-BR")}.`
    : " Punição permanente."

  if (status.type === "mute") return `Sua conta está silenciada e você não pode enviar mensagens.${expiry}`
  if (status.type === "restrict") return `Sua conta está restrita. Você não pode vender, comprar ou enviar mensagens.${expiry}`
  if (status.type === "ban") return `Sua conta está banida da plataforma.${expiry}`
  return "Sua conta possui restrições ativas."
}
