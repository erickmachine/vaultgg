import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Mesma lógica de criptografia da rota /api/listings/auto-delivery
function decrypt(data: string): string {
  try {
    const secret = process.env.ENCRYPTION_SECRET || "vaultgg-default-secret-key-2024"
    const key = Buffer.from(secret)
    const buf = Buffer.from(data, "base64")
    const out = Buffer.alloc(buf.length)
    for (let i = 0; i < buf.length; i++) {
      out[i] = buf[i] ^ key[i % key.length]
    }
    return Buffer.from(out.toString("utf-8"), "base64").toString("utf-8")
  } catch {
    return ""
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()

    // Verifica autenticação e permissão de admin
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 })

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_admin")
      .eq("id", user.id)
      .single()

    const isAdmin = profile?.is_admin === true || profile?.role === "admin" || profile?.role === "moderator"
    if (!isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 })

    const listingId = req.nextUrl.searchParams.get("listing_id")
    if (!listingId) return NextResponse.json({ error: "listing_id obrigatório" }, { status: 400 })

    // Busca as credenciais criptografadas
    const serviceSupabase = await import("@/lib/supabase/server").then(m => m.createServiceClient())
    const { data: listing, error } = await serviceSupabase
      .from("listings")
      .select("id, has_auto_delivery, auto_delivery_encrypted, seller_id")
      .eq("id", listingId)
      .single()

    if (error || !listing) return NextResponse.json({ error: "Anúncio não encontrado" }, { status: 404 })
    if (!listing.has_auto_delivery || !listing.auto_delivery_encrypted) {
      return NextResponse.json({ error: "Este anúncio não possui entrega automática" }, { status: 404 })
    }

    // Descriptografa
    const raw = decrypt(listing.auto_delivery_encrypted)
    let credentials: Record<string, string>

    try {
      credentials = JSON.parse(raw)
    } catch {
      return NextResponse.json({ error: "Erro ao descriptografar credenciais" }, { status: 500 })
    }

    return NextResponse.json(credentials)
  } catch (err: any) {
    console.error("[delivery-credentials]", err.message)
    return NextResponse.json({ error: "Erro interno" }, { status: 500 })
  }
}
