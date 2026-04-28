'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  X,
  BookOpen,
  ExternalLink,
  Check,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface BlogPost {
  id: string
  title: string
  slug: string
  description: string
  content: string
  image_url: string | null
  category: string
  read_time: string
  published: boolean
  created_at: string
}

const CATEGORIES = ['Valorant', 'Free Fire', 'League of Legends', 'CS2', 'Fortnite', 'Segurança', 'Guias', 'Geral']

const empty = (): Omit<BlogPost, 'id' | 'created_at'> => ({
  title: '',
  slug: '',
  description: '',
  content: '',
  image_url: null,
  category: 'Guias',
  read_time: '5 min',
  published: false,
})

export default function AdminBlogPage() {
  const supabase = createClient()
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [form, setForm] = useState(empty())
  const [editId, setEditId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  async function fetchPosts() {
    setLoading(true)
    const { data } = await supabase
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false })
    setPosts(data ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchPosts() }, [])

  function autoSlug(title: string) {
    return title
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
  }

  function handleTitleChange(title: string) {
    setForm(f => ({
      ...f,
      title,
      slug: editId ? f.slug : autoSlug(title),
    }))
  }

  async function handleImageUpload(file: File) {
    setUploadingImage(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/blog/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setForm(f => ({ ...f, image_url: data.url }))
      setImagePreview(data.url)
      showToast('Imagem enviada com sucesso!')
    } catch (e: any) {
      showToast(e.message || 'Erro ao enviar imagem', 'error')
    } finally {
      setUploadingImage(false)
    }
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleImageUpload(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title || !form.slug || !form.description || !form.content) {
      showToast('Preencha todos os campos obrigatórios.', 'error')
      return
    }

    setSaving(true)
    try {
      const method = editId ? 'PUT' : 'POST'
      const body = editId ? { id: editId, ...form } : form
      const res = await fetch('/api/admin/blog', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast(editId ? 'Artigo atualizado!' : 'Artigo criado!')
      resetForm()
      fetchPosts()
    } catch (e: any) {
      showToast(e.message || 'Erro ao salvar', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function togglePublish(post: BlogPost) {
    await fetch('/api/admin/blog', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: post.id, published: !post.published }),
    })
    showToast(post.published ? 'Artigo despublicado' : 'Artigo publicado!')
    fetchPosts()
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir este artigo?')) return
    setDeleting(id)
    await fetch('/api/admin/blog', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    showToast('Artigo excluído')
    setDeleting(null)
    fetchPosts()
  }

  function editPost(post: BlogPost) {
    setEditId(post.id)
    setForm({
      title: post.title,
      slug: post.slug,
      description: post.description,
      content: post.content,
      image_url: post.image_url,
      category: post.category,
      read_time: post.read_time,
      published: post.published,
    })
    setImagePreview(post.image_url)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setForm(empty())
    setEditId(null)
    setImagePreview(null)
    setShowForm(false)
  }

  return (
    <div className="max-w-6xl space-y-6">
      {/* Toast */}
      {toast && (
        <div className={cn(
          'fixed top-4 right-4 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-xl transition-all',
          toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-destructive text-white'
        )}>
          {toast.type === 'success' ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Blog</h1>
          <p className="text-sm text-muted-foreground">Gerencie os artigos do blog da VaultGG</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/blog" target="_blank">
              <ExternalLink className="h-4 w-4 mr-1.5" /> Ver Blog
            </Link>
          </Button>
          <Button onClick={() => { resetForm(); setShowForm(true) }} size="sm">
            <Plus className="h-4 w-4 mr-1.5" /> Novo Artigo
          </Button>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <Card className="border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <CardTitle className="text-base">
              {editId ? 'Editar Artigo' : 'Novo Artigo'}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={resetForm}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Title */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Título *</label>
                  <Input
                    value={form.title}
                    onChange={e => handleTitleChange(e.target.value)}
                    placeholder="Ex: Vale a Pena Comprar Conta de Valorant? Guia 2026"
                    required
                  />
                </div>

                {/* Slug */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Slug (URL) *</label>
                  <Input
                    value={form.slug}
                    onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                    placeholder="vale-a-pena-comprar-conta-valorant"
                    required
                  />
                  <p className="text-[11px] text-muted-foreground">
                    URL: /blog/<span className="text-primary">{form.slug || 'seu-slug'}</span>
                  </p>
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Categoria</label>
                  <select
                    value={form.category}
                    onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {/* Read time */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Tempo de leitura</label>
                  <Input
                    value={form.read_time}
                    onChange={e => setForm(f => ({ ...f, read_time: e.target.value }))}
                    placeholder="5 min"
                  />
                </div>

                {/* Published */}
                <div className="flex items-center gap-3 pt-6">
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, published: !f.published }))}
                    className={cn(
                      'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                      form.published ? 'bg-primary' : 'bg-muted'
                    )}
                  >
                    <span className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                      form.published ? 'translate-x-6' : 'translate-x-1'
                    )} />
                  </button>
                  <span className="text-sm text-muted-foreground">
                    {form.published ? 'Publicado' : 'Rascunho'}
                  </span>
                </div>

                {/* Description */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Descrição (meta) *</label>
                  <Textarea
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Breve resumo do artigo para SEO (max 160 chars)"
                    rows={2}
                    maxLength={160}
                    required
                  />
                  <p className="text-[11px] text-muted-foreground text-right">{form.description.length}/160</p>
                </div>

                {/* Image upload */}
                <div className="sm:col-span-2 space-y-2">
                  <label className="text-sm font-medium text-foreground">Imagem de capa</label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={e => e.preventDefault()}
                    onDrop={handleFileDrop}
                    className={cn(
                      'relative cursor-pointer rounded-xl border-2 border-dashed transition-colors',
                      imagePreview ? 'border-primary/40 p-0 overflow-hidden' : 'border-border/50 hover:border-primary/40 p-8'
                    )}
                  >
                    {imagePreview ? (
                      <div className="relative h-48">
                        <Image src={imagePreview} alt="Preview" fill className="object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <span className="text-white text-sm font-medium">Clique para trocar</span>
                        </div>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); setImagePreview(null); setForm(f => ({ ...f, image_url: null })) }}
                          className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80 transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        {uploadingImage ? (
                          <Spinner className="h-8 w-8 text-primary" />
                        ) : (
                          <>
                            <Upload className="h-8 w-8 text-primary/50" />
                            <p className="text-sm">Clique ou arraste uma imagem aqui</p>
                            <p className="text-xs">JPG, PNG, WebP ou GIF — máx. 5MB</p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleImageUpload(f) }}
                  />
                  {/* or URL directly */}
                  <div className="flex gap-2">
                    <Input
                      value={form.image_url ?? ''}
                      onChange={e => { setForm(f => ({ ...f, image_url: e.target.value || null })); setImagePreview(e.target.value || null) }}
                      placeholder="Ou cole a URL da imagem diretamente"
                      className="text-sm"
                    />
                  </div>
                </div>

                {/* Content */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Conteúdo * (Markdown simples)</label>
                  <div className="text-[11px] text-muted-foreground mb-1">
                    Use: ## Título H2 &nbsp;|&nbsp; ### Título H3 &nbsp;|&nbsp; **negrito** &nbsp;|&nbsp; - item de lista
                  </div>
                  <Textarea
                    value={form.content}
                    onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                    placeholder={`## Introdução\n\nTexto do artigo...\n\n### Subtítulo\n\n- Item 1\n- Item 2\n\n**Texto em negrito**`}
                    rows={16}
                    required
                    className="font-mono text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Spinner className="h-4 w-4 mr-2" /> : null}
                  {editId ? 'Salvar alterações' : 'Criar artigo'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Posts list */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            Artigos ({posts.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner className="h-6 w-6 text-primary" />
            </div>
          ) : posts.length === 0 ? (
            <div className="py-14 text-center text-muted-foreground">
              <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Nenhum artigo ainda. Crie o primeiro!</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {posts.map(post => (
                <div key={post.id} className="flex items-center gap-4 px-4 sm:px-6 py-4">
                  {/* Thumbnail */}
                  <div className="relative h-14 w-20 shrink-0 rounded-lg overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    {post.image_url ? (
                      <Image src={post.image_url} alt={post.title} fill className="object-cover" />
                    ) : (
                      <BookOpen className="h-6 w-6 text-primary/30" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{post.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={cn(
                        'text-[11px] font-medium px-2 py-0.5 rounded-full',
                        post.published ? 'bg-emerald-500/15 text-emerald-400' : 'bg-muted text-muted-foreground'
                      )}>
                        {post.published ? 'Publicado' : 'Rascunho'}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{post.category}</span>
                      <span className="text-[11px] text-muted-foreground hidden sm:inline">{post.read_time}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      asChild
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                    >
                      <Link href={`/blog/${post.slug}`} target="_blank">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => togglePublish(post)}
                      className={cn('h-8 w-8 p-0', post.published ? 'text-emerald-400 hover:text-emerald-300' : 'text-muted-foreground hover:text-foreground')}
                      title={post.published ? 'Despublicar' : 'Publicar'}
                    >
                      {post.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => editPost(post)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(post.id)}
                      disabled={deleting === post.id}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    >
                      {deleting === post.id ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
