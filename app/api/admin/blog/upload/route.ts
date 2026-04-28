import { put } from '@vercel/blob'
import { type NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    // 1. Autenticar com client de cookie (lê sessão do browser)
    const authClient = await createClient()
    const { data: { user } } = await authClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    // 2. Verificar permissão com service client (bypassa RLS)
    const service = createServiceClient()
    const { data: profile } = await service
      .from('profiles')
      .select('role, is_admin')
      .eq('id', user.id)
      .single()

    const isAdmin =
      profile?.role === 'admin' ||
      profile?.role === 'moderator' ||
      profile?.is_admin === true

    if (!isAdmin) {
      return NextResponse.json({ error: 'Sem permissão de admin' }, { status: 403 })
    }

    // 3. Ler e validar arquivo
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 })
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Tipo de arquivo inválido. Use JPG, PNG, WebP ou GIF.' }, { status: 400 })
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Arquivo muito grande. Máximo 5MB.' }, { status: 400 })
    }

    const ext = file.name.split('.').pop() || 'jpg'
    const filename = `blog/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    // 4. Upload — tenta público, cai para privado se o store for privado
    try {
      const blob = await put(filename, file, { access: 'public' })
      return NextResponse.json({ url: blob.url })
    } catch {
      const blob = await put(filename, file, { access: 'private' })
      return NextResponse.json({
        url: `/api/file?pathname=${encodeURIComponent(blob.pathname)}`,
      })
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Erro desconhecido'
    return NextResponse.json({ error: `Falha no upload: ${msg}` }, { status: 500 })
  }
}
