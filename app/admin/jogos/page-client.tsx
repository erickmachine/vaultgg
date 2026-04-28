'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { 
  Field,
  FieldGroup,
  FieldLabel
} from '@/components/ui/field'
import { 
  Gamepad2, 
  Plus, 
  Edit, 
  Trash2, 
  Upload,
  Save,
  CheckCircle2,
  XCircle
} from 'lucide-react'

interface Game {
  id: string
  name: string
  slug: string
  cover_url: string | null
  icon_url: string | null
  description: string | null
  is_active: boolean
  created_at: string
}

type Toast = { type: 'success' | 'error'; message: string }

export default function AdminGamesPage() {
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingGame, setEditingGame] = useState<Game | null>(null)
  const [newGame, setNewGame] = useState({ name: '', slug: '', description: '' })
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [uploadingCover, setUploadingCover] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)

  const coverInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({})
  const supabase = createClient()

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    fetchGames()
  }, [])

  async function fetchGames() {
    setLoading(true)
    const { data, error } = await supabase
      .from('games')
      .select('*')
      .order('name')

    if (error) {
      showToast('error', 'Erro ao carregar jogos: ' + error.message)
    }

    setGames(data || [])
    setLoading(false)
  }

  async function handleCoverUpload(gameId: string, file: File) {
    setUploadingCover(gameId)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'games')

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao fazer upload da imagem')
      }

      const { error: updateError } = await supabase
        .from('games')
        .update({ cover_url: data.url })
        .eq('id', gameId)

      if (updateError) {
        throw new Error('Erro ao salvar no banco: ' + updateError.message)
      }

      // Revalidar cache da home
      await fetch('/api/revalidate?tag=games', { method: 'POST' }).catch(() => null)

      setGames(prev => prev.map(g =>
        g.id === gameId ? { ...g, cover_url: data.url } : g
      ))

      showToast('success', 'Capa atualizada com sucesso!')
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erro desconhecido'
      showToast('error', msg)
    } finally {
      setUploadingCover(null)
    }
  }

  async function handleAddGame() {
    if (!newGame.name || !newGame.slug) return

    setSaving(true)

    const { data, error } = await supabase
      .from('games')
      .insert({
        name: newGame.name,
        slug: newGame.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        description: newGame.description || null,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      showToast('error', 'Erro ao adicionar jogo: ' + error.message)
    } else if (data) {
      setGames(prev => [...prev, data])
      setNewGame({ name: '', slug: '', description: '' })
      setIsAddDialogOpen(false)
      showToast('success', 'Jogo adicionado com sucesso!')
      await fetch('/api/revalidate?tag=games', { method: 'POST' }).catch(() => null)
    }

    setSaving(false)
  }

  async function handleUpdateGame(game: Game) {
    setSaving(true)

    const { error } = await supabase
      .from('games')
      .update({
        name: game.name,
        description: game.description,
        is_active: game.is_active,
      })
      .eq('id', game.id)

    if (error) {
      showToast('error', 'Erro ao salvar: ' + error.message)
    } else {
      setGames(prev => prev.map(g => g.id === game.id ? game : g))
      setEditingGame(null)
      showToast('success', 'Jogo atualizado com sucesso!')
      await fetch('/api/revalidate?tag=games', { method: 'POST' }).catch(() => null)
    }

    setSaving(false)
  }

  async function handleToggleActive(gameId: string, isActive: boolean) {
    const { error } = await supabase
      .from('games')
      .update({ is_active: !isActive })
      .eq('id', gameId)

    if (error) {
      showToast('error', 'Erro ao alterar status: ' + error.message)
    } else {
      setGames(prev => prev.map(g =>
        g.id === gameId ? { ...g, is_active: !isActive } : g
      ))
      showToast('success', isActive ? 'Jogo desativado.' : 'Jogo ativado!')
      await fetch('/api/revalidate?tag=games', { method: 'POST' }).catch(() => null)
    }
  }

  async function handleDeleteGame(gameId: string) {
    if (!confirm('Tem certeza que deseja excluir este jogo?')) return

    const { error } = await supabase
      .from('games')
      .delete()
      .eq('id', gameId)

    if (error) {
      showToast('error', 'Erro ao excluir: ' + error.message)
    } else {
      setGames(prev => prev.filter(g => g.id !== gameId))
      showToast('success', 'Jogo excluido com sucesso.')
      await fetch('/api/revalidate?tag=games', { method: 'POST' }).catch(() => null)
    }
  }

  const gameColors: Record<string, string> = {
    'valorant': 'from-red-600 to-red-900',
    'lol': 'from-blue-600 to-yellow-600',
    'fortnite': 'from-purple-600 to-blue-600',
    'cs2': 'from-orange-600 to-yellow-600',
    'freefire': 'from-orange-500 to-red-600',
  }

  return (
    <div className="space-y-6">
      {/* Toast notification */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl border text-sm font-medium transition-all ${
          toast.type === 'success'
            ? 'bg-green-950 border-green-700 text-green-300'
            : 'bg-red-950 border-red-700 text-red-300'
        }`}>
          {toast.type === 'success'
            ? <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            : <XCircle className="h-4 w-4 flex-shrink-0" />}
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gerenciar Jogos</h1>
          <p className="text-muted-foreground">Adicione, edite e gerencie os jogos do catalogo</p>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Jogo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Novo Jogo</DialogTitle>
            </DialogHeader>
            <FieldGroup className="space-y-4 py-4">
              <Field>
                <FieldLabel>Nome do Jogo</FieldLabel>
                <Input
                  value={newGame.name}
                  onChange={(e) => setNewGame(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Valorant"
                />
              </Field>
              <Field>
                <FieldLabel>Slug (URL)</FieldLabel>
                <Input
                  value={newGame.slug}
                  onChange={(e) => setNewGame(prev => ({
                    ...prev,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                  }))}
                  placeholder="Ex: valorant"
                />
              </Field>
              <Field>
                <FieldLabel>Descrição (opcional)</FieldLabel>
                <Input
                  value={newGame.description}
                  onChange={(e) => setNewGame(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descrição breve do jogo"
                />
              </Field>
              <Button onClick={handleAddGame} disabled={saving || !newGame.name || !newGame.slug}>
                {saving ? <Spinner className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Adicionar Jogo
              </Button>
            </FieldGroup>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-primary" />
            Jogos do Catalogo ({games.length})
          </CardTitle>
          <CardDescription>
            Passe o mouse sobre a capa e clique para trocar a imagem
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Spinner className="h-8 w-8" />
            </div>
          ) : games.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum jogo cadastrado</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((game) => {
                const gradientColor = gameColors[game.slug] || 'from-primary to-primary/50'

                return (
                  <div
                    key={game.id}
                    className={`relative rounded-xl border overflow-hidden transition-all ${
                      game.is_active ? 'border-border' : 'border-destructive/50 opacity-60'
                    }`}
                  >
                    {/* Cover Image */}
                    <div
                      className="aspect-video relative cursor-pointer group"
                      onClick={() => coverInputRefs.current[game.id]?.click()}
                    >
                      {game.cover_url ? (
                        <img
                          src={game.cover_url}
                          alt={game.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className={`w-full h-full bg-gradient-to-br ${gradientColor} flex items-center justify-center`}>
                          <Gamepad2 className="h-12 w-12 text-white/30" />
                        </div>
                      )}

                      {/* Upload overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                        {uploadingCover === game.id ? (
                          <Spinner className="h-8 w-8 text-white" />
                        ) : (
                          <>
                            <Upload className="h-7 w-7 text-white" />
                            <p className="text-xs text-white font-medium">Clique para alterar capa</p>
                          </>
                        )}
                      </div>

                      {/* Uploading badge */}
                      {uploadingCover === game.id && (
                        <div className="absolute bottom-2 left-2">
                          <Badge className="bg-primary/90 text-primary-foreground text-xs">
                            <Spinner className="h-3 w-3 mr-1" /> Enviando...
                          </Badge>
                        </div>
                      )}

                      {!game.is_active && (
                        <div className="absolute top-2 right-2">
                          <Badge variant="destructive">Inativo</Badge>
                        </div>
                      )}

                      <input
                        ref={(el) => { coverInputRefs.current[game.id] = el }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) handleCoverUpload(game.id, file)
                          // Reset input só same file can be uploaded again
                          e.target.value = ''
                        }}
                      />
                    </div>

                    {/* Game Info */}
                    <div className="p-4">
                      {editingGame?.id === game.id ? (
                        <div className="space-y-3">
                          <Input
                            value={editingGame.name}
                            onChange={(e) => setEditingGame(prev => prev ? { ...prev, name: e.target.value } : null)}
                            placeholder="Nome do jogo"
                          />
                          <Input
                            value={editingGame.description || ''}
                            onChange={(e) => setEditingGame(prev => prev ? { ...prev, description: e.target.value } : null)}
                            placeholder="Descrição"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleUpdateGame(editingGame)}
                              disabled={saving}
                            >
                              {saving ? <Spinner className="h-4 w-4 mr-1" /> : <Save className="h-4 w-4 mr-1" />}
                              Salvar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingGame(null)}
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold text-foreground">{game.name}</h3>
                            <span className="text-xs text-muted-foreground">/{game.slug}</span>
                          </div>
                          {game.description && (
                            <p className="text-sm text-muted-foreground mb-3">{game.description}</p>
                          )}
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingGame(game)}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Editar
                            </Button>
                            <Button
                              size="sm"
                              variant={game.is_active ? 'secondary' : 'default'}
                              onClick={() => handleToggleActive(game.id, game.is_active)}
                            >
                              {game.is_active ? 'Desativar' : 'Ativar'}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteGame(game.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
