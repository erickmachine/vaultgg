'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Search, MoreVertical, Eye, Trash2, CheckCircle, XCircle,
  Star, Pause, KeyRound, Copy, Check, Zap, ShieldAlert,
} from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Listing, Game, Profile } from '@/lib/types/database'

interface ListingWithRelations extends Listing {
  seller: Profile
  game: Game
  has_auto_delivery?: boolean
  auto_delivery_encrypted?: string | null
}

interface DeliveryCredentials {
  username?: string
  password?: string
  email?: string
  email_password?: string
  extra?: string
}

function CredentialRow({ label, value }: { label: string; value?: string }) {
  const [copied, setCopied] = useState(false)
  if (!value) return null

  function copy() {
    navigator.clipboard.writeText(value!)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex items-center justify-between rounded-lg bg-accent/40 border border-border/50 px-3 py-2.5 gap-3">
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">{label}</p>
        <p className="text-sm font-mono text-foreground break-all">{value}</p>
      </div>
      <button
        onClick={copy}
        className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  )
}

function CredentialsModal({
  listing,
  open,
  onClose,
}: {
  listing: ListingWithRelations | null
  open: boolean
  onClose: () => void
}) {
  const [credentials, setCredentials] = useState<DeliveryCredentials | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !listing?.auto_delivery_encrypted) return
    setLoading(true)
    setError(null)
    setCredentials(null)

    fetch(`/api/admin/delivery-credentials?listing_id=${listing.id}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) setError(data.error)
        else setCredentials(data)
      })
      .catch(() => setError('Erro ao buscar credenciais'))
      .finally(() => setLoading(false))
  }, [open, listing])

  if (!listing) return null

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-500" />
            Credenciais de Entrega
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Info do anúncio */}
          <div className="rounded-lg border border-border/50 bg-accent/20 px-3 py-2">
            <p className="text-xs text-muted-foreground">Anúncio</p>
            <p className="text-sm font-medium text-foreground truncate">{listing.title}</p>
            <p className="text-xs text-muted-foreground">@{listing.seller?.username} • {listing.game?.name}</p>
          </div>

          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-400">
              Dados criptografados. Exibido apenas para administradores. Não compartilhe.
            </p>
          </div>

          {loading && (
            <p className="text-center text-sm text-muted-foreground py-4">Descriptografando...</p>
          )}

          {error && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/30 px-3 py-2">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {credentials && (
            <div className="space-y-2">
              <CredentialRow label="Usuário / Login do jogo" value={credentials.username} />
              <CredentialRow label="Senha da conta" value={credentials.password} />
              <CredentialRow label="E-mail vinculado" value={credentials.email} />
              <CredentialRow label="Senha do e-mail" value={credentials.email_password} />
              {credentials.extra && (
                <div className="rounded-lg bg-accent/40 border border-border/50 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Dados adicionais</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{credentials.extra}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default function AdminListingsPage() {
  const [listings, setListings] = useState<ListingWithRelations[]>([])
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [gameFilter, setGameFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [deliveryFilter, setDeliveryFilter] = useState<string>('all')
  const [selectedListing, setSelectedListing] = useState<ListingWithRelations | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchGames()
    fetchListings()
  }, [])

  async function fetchGames() {
    const { data } = await supabase.from('games').select('*').eq('is_active', true)
    setGames(data || [])
  }

  async function fetchListings() {
    setLoading(true)
    const { data } = await supabase
      .from('listings')
      .select('*, seller:profiles!listings_seller_id_fkey(*), game:games(*)')
      .order('created_at', { ascending: false })

    setListings((data as ListingWithRelations[]) || [])
    setLoading(false)
  }

  async function updateListingStatus(listingId: string, status: 'active' | 'paused' | 'sold' | 'removed' | 'inactive') {
    const { error } = await supabase
      .from('listings')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', listingId)

    if (error) { alert('Erro: ' + error.message); return }
    setListings(listings.map(l => l.id === listingId ? { ...l, status } : l))
  }

  async function toggleFeatured(listingId: string, currentFeatured: boolean) {
    const { error } = await supabase
      .from('listings')
      .update({ is_featured: !currentFeatured, updated_at: new Date().toISOString() })
      .eq('id', listingId)

    if (error) { alert('Erro: ' + error.message); return }
    setListings(listings.map(l => l.id === listingId ? { ...l, is_featured: !currentFeatured } : l))
  }

  async function deleteListing(listingId: string) {
    if (!confirm('Tem certeza que deseja remover este anúncio permanentemente?')) return
    const { error } = await supabase.from('listings').delete().eq('id', listingId)
    if (error) { alert('Erro: ' + error.message); return }
    setListings(listings.filter(l => l.id !== listingId))
  }

  const filteredListings = listings.filter(listing => {
    const matchesSearch = listing.title.toLowerCase().includes(search.toLowerCase()) ||
      listing.seller?.username?.toLowerCase().includes(search.toLowerCase())
    const matchesGame = gameFilter === 'all' || listing.game_id === gameFilter
    const matchesStatus = statusFilter === 'all' || listing.status === statusFilter
    const matchesDelivery = deliveryFilter === 'all'
      ? true
      : deliveryFilter === 'auto'
        ? !!listing.has_auto_delivery
        : !listing.has_auto_delivery
    return matchesSearch && matchesGame && matchesStatus && matchesDelivery
  })

  const autoDeliveryCount = listings.filter(l => l.has_auto_delivery).length

  const statusConfig: Record<string, { label: string; color: string }> = {
    active: { label: 'Ativo', color: 'bg-green-500/20 text-green-500' },
    paused: { label: 'Pausado', color: 'bg-yellow-500/20 text-yellow-500' },
    sold: { label: 'Vendido', color: 'bg-blue-500/20 text-blue-500' },
    removed: { label: 'Removido', color: 'bg-red-500/20 text-red-500' },
    inactive: { label: 'Inativo', color: 'bg-muted text-muted-foreground' },
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gerenciar Anúncios</h1>
          <p className="text-muted-foreground">Visualize, modere e acesse credenciais dos anúncios</p>
        </div>
        {autoDeliveryCount > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
            <Zap className="h-4 w-4 text-emerald-500" />
            <div>
              <p className="text-xs font-semibold text-emerald-400">{autoDeliveryCount} com entrega auto</p>
            </div>
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Anúncios ({filteredListings.length})</CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar por título ou vendedor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={gameFilter} onValueChange={setGameFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Jogo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os jogos</SelectItem>
                  {games.map(game => (
                    <SelectItem key={game.id} value={game.id}>{game.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Ativos</SelectItem>
                  <SelectItem value="paused">Pausados</SelectItem>
                  <SelectItem value="sold">Vendidos</SelectItem>
                  <SelectItem value="removed">Removidos</SelectItem>
                </SelectContent>
              </Select>
              <Select value={deliveryFilter} onValueChange={setDeliveryFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Entrega" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="auto">Com entrega automática</SelectItem>
                  <SelectItem value="manual">Sem entrega automática</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Carregando...</p>
          ) : filteredListings.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum anúncio encontrado</p>
          ) : (
            <div className="space-y-2">
              {filteredListings.map((listing) => {
                const status = statusConfig[listing.status] || statusConfig.active

                return (
                  <div
                    key={listing.id}
                    className="flex items-center justify-between rounded-lg border border-border p-4 hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="h-14 w-14 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                        {listing.images?.[0] && (
                          <img
                            src={listing.images[0].startsWith('/api/file') ? listing.images[0] : `/api/file?pathname=${encodeURIComponent(listing.images[0])}`}
                            alt={listing.title}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground truncate">{listing.title}</span>
                          {listing.is_featured && (
                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500 shrink-0" />
                          )}
                          <Badge className={status.color}>{status.label}</Badge>
                          {listing.has_auto_delivery && (
                            <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 gap-1 border">
                              <Zap className="h-3 w-3" />
                              Entrega Auto
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {listing.game?.name} &bull; @{listing.seller?.username} &bull; R$ {listing.price?.toLocaleString('pt-BR')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(listing.created_at), { addSuffix: true, locale: ptBR })} &bull; {listing.views ?? 0} views
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {listing.has_auto_delivery && listing.auto_delivery_encrypted && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300"
                          onClick={() => setSelectedListing(listing)}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Credenciais</span>
                        </Button>
                      )}

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/anuncio/${listing.id}`} target="_blank">
                              <Eye className="mr-2 h-4 w-4" />
                              Ver Anúncio
                            </Link>
                          </DropdownMenuItem>
                          {listing.has_auto_delivery && listing.auto_delivery_encrypted && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setSelectedListing(listing)}>
                                <KeyRound className="mr-2 h-4 w-4 text-emerald-500" />
                                Ver Credenciais
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                            </>
                          )}
                          <DropdownMenuItem onClick={() => toggleFeatured(listing.id, listing.is_featured)}>
                            <Star className="mr-2 h-4 w-4" />
                            {listing.is_featured ? 'Remover Destaque' : 'Destacar'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => updateListingStatus(listing.id, 'active')}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Ativar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => updateListingStatus(listing.id, 'paused')}>
                            <Pause className="mr-2 h-4 w-4" />
                            Pausar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => updateListingStatus(listing.id, 'removed')}>
                            <XCircle className="mr-2 h-4 w-4" />
                            Remover
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => deleteListing(listing.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Deletar Permanente
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <CredentialsModal
        listing={selectedListing}
        open={!!selectedListing}
        onClose={() => setSelectedListing(null)}
      />
    </div>
  )
}
