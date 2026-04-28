import { type NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

async function checkAdmin() {
  // Auth: lê sessão via cookie (anon client)
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return { user: null, isAdmin: false }

  // Permissão: usa service client para bypassar RLS na tabela profiles
  const service = createServiceClient()
  const { data: profile } = await service
    .from('profiles')
    .select('role, is_admin')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.role === 'admin' || profile?.role === 'moderator' || profile?.is_admin === true
  return { user, isAdmin, service }
}

// Create post
export async function POST(request: NextRequest) {
  const { user, isAdmin, service } = await checkAdmin()
  if (!isAdmin || !service) return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })

  const body = await request.json()
  const { title, slug, description, content, image_url, category, read_time, published } = body

  if (!title || !slug || !description || !content) {
    return NextResponse.json({ error: 'Campos obrigatórios: título, slug, descrição e conteúdo.' }, { status: 400 })
  }

  const { data, error } = await service
    .from('blog_posts')
    .insert({ title, slug, description, content, image_url, category, read_time, published: published ?? false, author_id: user!.id })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'Já existe um artigo com esse slug.' }, { status: 400 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ post: data })
}

// Update post
export async function PUT(request: NextRequest) {
  const { isAdmin, service } = await checkAdmin()
  if (!isAdmin || !service) return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })

  const body = await request.json()
  const { id, ...fields } = body

  if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 })

  const { data, error } = await service
    .from('blog_posts')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ post: data })
}

// Delete post
export async function DELETE(request: NextRequest) {
  const { isAdmin, service } = await checkAdmin()
  if (!isAdmin || !service) return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })

  const { id } = await request.json()
  if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 })

  const { error } = await service.from('blog_posts').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
