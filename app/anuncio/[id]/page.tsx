"use client"

import { notFound, useParams } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { createClient } from "@/lib/supabase/client"
import { 
  Shield, 
  Star, 
  MessageSquare, 
  User,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Lock,
  Gamepad2,
  Crown,
  RefreshCw,
  ShieldCheck,
  KeyRound
} from "lucide-react"
import { PurchaseButton } from "@/components/listings/purchase-button"
import { ListingQuestions } from "@/components/listings/listing-questions"
import { ListingImageGallery } from "@/components/listings/listing-image-gallery"
import { ShareButtons } from "@/components/listings/share-buttons"

function formatPrice(price: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(price)
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(new Date(date))
}

export default function ListingPage() {
  const params = useParams()
  const id = params.id as string
  const supabase = createClient()
  
  const [loading, setLoading] = useState(true)
  const [listing, setListing] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [user, setUser] = useState<any>(null)
  const [reviews, setReviews] = useState<any[]>([])
  const [reviewCount, setReviewCount] = useState(0)
  const [transactionCount, setTransactionCount] = useState(0)

  useEffect(() => {
    async function load() {
      // Get current user
      const { data: { user: authUser } } = await supabase.auth.getUser()
      setUser(authUser)
      
      if (authUser) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .single()
        setProfile(data)
      }

      // Get listing with details
      const { data: listingData, error } = await supabase
        .from('listings')
        .select(`
          *,
          game:games(*),
          seller:profiles(*)
        `)
        .eq('id', id)
        .single()

      if (error || !listingData) {
        setLoading(false)
        return
      }
      
      setListing(listingData)

      // Get seller reviews
      const { data: reviewsData, count } = await supabase
        .from('reviews')
        .select('*', { count: 'exact' })
        .eq('reviewed_id', listingData.seller_id)
        .order('created_at', { ascending: false })
        .limit(5)

      setReviews(reviewsData || [])
      setReviewCount(count || 0)

      // Get seller transaction count
      const { count: txCount } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', listingData.seller_id)
        .eq('status', 'completed')

      setTransactionCount(txCount || 0)
      setLoading(false)
    }

    load()
  }, [id, supabase])

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header user={profile} />
        <main className="flex-1 flex items-center justify-center">
          <Spinner className="h-8 w-8" />
        </main>
        <Footer />
      </div>
    )
  }

  if (!listing) {
    notFound()
  }

  const isOwner = user?.id === listing.seller_id
  const sellerRating = listing.seller?.reputation_score || 0
  const isVerified = listing.seller?.is_verified || false

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header user={profile} />
      
      <main className="flex-1 pb-8">
        <div className="mx-auto max-w-7xl">
          {/* Breadcrumb - hidden on small mobile */}
          <nav className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground px-4 lg:px-8 py-4">
            <Link href="/marketplace" className="hover:text-primary transition-colors">
              Marketplace
            </Link>
            <ChevronRight className="h-4 w-4" />
            <Link 
              href={`/marketplace?game=${listing.game?.slug}`} 
              className="hover:text-primary transition-colors"
            >
              {listing.game?.name}
            </Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-foreground truncate max-w-[200px]">{listing.title}</span>
          </nav>

          {/* Mobile Layout: Images -> Title/Price -> Description */}
          <div className="lg:hidden">
            {/* Full-width Image Gallery */}
            <div className="w-full">
              <ListingImageGallery 
                images={listing.images || []} 
                title={listing.title}
              />
            </div>

            {/* Title, Price, Escrow Info */}
            <div className="px-4 pt-4 pb-2 space-y-3">
              {/* Game badge */}
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs gap-1">
                  <Gamepad2 className="h-3 w-3" />
                  {listing.game?.name}
                </Badge>
                {listing.status === 'sold' && (
                  <Badge variant="secondary" className="bg-muted text-muted-foreground text-xs">
                    VENDIDO
                  </Badge>
                )}
              </div>

              {/* Title */}
              <h1 className="text-lg font-bold text-foreground leading-tight">
                {listing.title}
              </h1>

              {/* Price */}
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-primary">
                  {formatPrice(listing.price)}
                </span>
              </div>

              {/* Account Origin & Warranty Badges */}
              <div className="flex flex-wrap gap-2">
                {listing.game_data?.account_origin === 'original_owner' ? (
                  <Badge variant="outline" className="border-amber-500/30 text-amber-600 bg-amber-500/10 gap-1">
                    <Crown className="h-3 w-3" />
                    Criador Original
                  </Badge>
                ) : listing.game_data?.account_origin === 'reseller' ? (
                  <Badge variant="outline" className="border-blue-500/30 text-blue-600 bg-blue-500/10 gap-1">
                    <RefreshCw className="h-3 w-3" />
                    Revenda
                  </Badge>
                ) : null}
                
                {listing.game_data?.has_recovery_data && (
                  <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/10 gap-1">
                    <KeyRound className="h-3 w-3" />
                    Com Dados de Recuperação
                  </Badge>
                )}

                {listing.game_data?.warranty && listing.game_data?.warranty !== 'none' && (
                  <Badge variant="outline" className="border-purple-500/30 text-purple-600 bg-purple-500/10 gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    {listing.game_data?.warranty === 'lifetime' ? 'Garantia Vitalícia' :
                     listing.game_data?.warranty === '30_days' ? 'Garantia 30 Dias' :
                     listing.game_data?.warranty === '15_days' ? 'Garantia 15 Dias' :
                     listing.game_data?.warranty === '7_days' ? 'Garantia 7 Dias' : 'Com Garantia'}
                  </Badge>
                )}
              </div>

              {/* Badges Escrow + Entrega Automática */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20">
                  <Lock className="h-4 w-4 text-primary shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Protegido por Escrow</p>
                    <p className="text-xs text-muted-foreground">Seu dinheiro fica seguro até confirmar</p>
                  </div>
                </div>
                {listing.has_auto_delivery && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                    <KeyRound className="h-4 w-4 text-emerald-500 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-emerald-400">Entrega Automática</p>
                      <p className="text-xs text-muted-foreground">Credenciais entregues na hora após o pagamento</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Seção de Perguntas */}
            <div className="px-4 pb-4">
              <ListingQuestions
                listingId={listing.id}
                sellerId={listing.seller_id}
                currentUserId={user?.id ?? null}
                isLoggedIn={!!user}
              />
            </div>

            {/* Seller Info (compact) */}
            <div className="px-4 py-3 border-y border-border/50 bg-muted/30">
              <Link 
                href={`/perfil/${listing.seller?.username || listing.seller_id}`}
                className="flex items-center gap-3"
              >
                <img
                  src={listing.seller?.avatar_url || "/images/default-avatar.png"}
                  alt={listing.seller?.display_name || "Vendedor"}
                  className="h-10 w-10 rounded-full object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground text-sm truncate">
                      {listing.seller?.display_name || listing.seller?.username || "Usuário"}
                    </span>
                    {isVerified && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-warning fill-warning" />
                      {sellerRating.toFixed(1)}
                    </span>
                    <span>{transactionCount} vendas</span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </div>

            {/* Actions */}
            <div className="px-4 py-4 space-y-2">
              {listing.status === 'sold' ? (
                <div className="p-4 rounded-lg bg-muted/50 border border-border text-center">
                  <CheckCircle2 className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                  <p className="font-medium text-sm text-foreground">Anúncio Vendido</p>
                </div>
              ) : isOwner ? (
                <Button variant="outline" className="w-full" asChild>
                  <Link href={`/dashboard/anuncios/${listing.id}/editar`}>
                    Editar Anúncio
                  </Link>
                </Button>
              ) : (
                <>
                  <PurchaseButton 
                    listingId={listing.id}
                    sellerId={listing.seller_id}
                    price={listing.price}
                    isLoggedIn={!!user}
                  />
                  <Button variant="outline" className="w-full" asChild>
                    <Link href={user ? `/mensagens/${listing.seller_id}?listing=${listing.id}` : "/auth/login?redirect=/anuncio/" + listing.id}>
                      <MessageSquare className="mr-2 h-4 w-4" />
                      Enviar Mensagem
                    </Link>
                  </Button>
                </>
              )}
              {/* Share Button */}
              <ShareButtons 
                listingId={listing.id}
                listingTitle={listing.title}
                price={formatPrice(listing.price)}
                className="w-full"
              />
            </div>

            {/* Description */}
            <div className="px-4 py-4 border-t border-border/50">
              <h2 className="text-base font-semibold text-foreground mb-2">Descrição</h2>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {listing.description}
              </p>
            </div>

            {/* Game Data / Attributes */}
            {listing.game_data && Object.keys(listing.game_data).length > 0 && (
              <div className="px-4 py-4 border-t border-border/50">
                <h2 className="text-base font-semibold text-foreground mb-3">Detalhes da Conta</h2>
                <dl className="grid gap-3 grid-cols-2">
                  {Object.entries(listing.game_data).map(([key, value]) => {
                    // Filter out internal fields that are displayed as badges above
                    const internalFields = ['account_origin', 'has_recovery_data', 'warranty']
                    if (internalFields.includes(key)) return null
                    if (value === null || value === undefined || value === '') return null
                    
                    const field = listing.game?.fields?.find((f: { name: string }) => f.name === key)
                    const label = field?.label || key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ')
                    const displayValue = typeof value === 'boolean' ? (value ? 'Sim' : 'Não') : String(value)
                    
                    return (
                      <div key={key} className="bg-muted/30 rounded-lg p-2.5">
                        <dt className="text-xs text-muted-foreground">{label}</dt>
                        <dd className="text-sm font-semibold text-foreground">{displayValue}</dd>
                      </div>
                    )
                  })}
                </dl>
              </div>
            )}

            {/* Safety Tips */}
            <div className="px-4 py-4 border-t border-border/50">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <h2 className="text-sm font-semibold text-foreground">Dicas de Segurança</h2>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1.5">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  Nunca pague fora da plataforma
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  Verifique a conta antes de confirmar
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  Use o chat da plataforma
                </li>
              </ul>
            </div>

            {/* Reviews (if any) */}
            {reviews && reviews.length > 0 && (
              <div className="px-4 py-4 border-t border-border/50">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-foreground">Avaliações do Vendedor</h2>
                  <Badge variant="secondary" className="text-xs">{reviewCount}</Badge>
                </div>
                <div className="space-y-3">
                  {reviews.slice(0, 3).map((review) => (
                    <div key={review.id} className="border-b border-border/30 pb-3 last:border-0 last:pb-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="flex">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star 
                              key={i}
                              className={`h-3 w-3 ${i < review.rating ? 'text-warning fill-warning' : 'text-muted'}`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(review.created_at)}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="text-xs text-muted-foreground line-clamp-2">{review.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop Layout: 2 columns */}
          <div className="hidden lg:grid gap-8 lg:grid-cols-3 px-4 lg:px-8">
            {/* Left Column - Images and Description */}
            <div className="lg:col-span-2 space-y-6">
              {/* Images */}
              <ListingImageGallery 
                images={listing.images || []} 
                title={listing.title}
              />

              {/* Description */}
              <Card>
                <CardHeader>
                  <CardTitle>Descrição</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {listing.description}
                  </p>
                </CardContent>
              </Card>

              {/* Game Data / Attributes */}
              {listing.game_data && Object.keys(listing.game_data).length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Detalhes da Conta</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <dl className="grid gap-4 sm:grid-cols-2">
                      {Object.entries(listing.game_data).map(([key, value]) => {
                        if (value === null || value === undefined || value === '') return null
                        const field = listing.game?.fields?.find((f: { name: string }) => f.name === key)
                        const label = field?.label || key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ')
                        const displayValue = typeof value === 'boolean' ? (value ? 'Sim' : 'Nao') : String(value)
                        
                        return (
                          <div key={key}>
                            <dt className="text-sm text-muted-foreground">{label}</dt>
                            <dd className="text-lg font-semibold text-foreground">{displayValue}</dd>
                          </div>
                        )
                      })}
                    </dl>
                  </CardContent>
                </Card>
              )}

              {/* Seller Reviews */}
              {reviews && reviews.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      Avaliações do Vendedor
                      <Badge variant="secondary">{reviewCount} avaliações</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {reviews.map((review) => (
                      <div key={review.id} className="border-b border-border/50 pb-4 last:border-0 last:pb-0">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star 
                                key={i}
                                className={`h-4 w-4 ${i < review.rating ? 'text-warning fill-warning' : 'text-muted'}`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(review.created_at)}
                          </span>
                        </div>
                        {review.comment && (
                          <p className="text-sm text-muted-foreground">{review.comment}</p>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Price and Seller Info */}
            <div className="space-y-6">
              {/* Price Card */}
              <Card className="sticky top-24">
                <CardContent className="p-6">
                  {/* Title */}
                  <div className="flex items-start gap-2 mb-2">
                    <h1 className="text-xl font-bold text-foreground">
                      {listing.title}
                    </h1>
                    {listing.status === 'sold' && (
                      <Badge variant="secondary" className="bg-muted text-muted-foreground shrink-0">
                        VENDIDO
                      </Badge>
                    )}
                  </div>
                  
                  {/* Game Badge */}
                  <Badge variant="secondary" className="mb-4">
                    {listing.game?.name}
                  </Badge>

                  {/* Price */}
                  <div className="mb-6">
                    <span className="text-3xl font-bold text-primary">
                      {formatPrice(listing.price)}
                    </span>
                  </div>

                  {/* Escrow Info */}
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/10 mb-6">
                    <Lock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Protegido por Escrow
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Seu dinheiro fica seguro até você confirmar o recebimento da conta.
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  {listing.status === 'sold' ? (
                    <div className="space-y-3">
                      <div className="p-4 rounded-lg bg-muted/50 border border-border text-center">
                        <CheckCircle2 className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="font-medium text-foreground">Anúncio Vendido</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Este anúncio já foi vendido e não está mais disponível.
                        </p>
                      </div>
                      <Button variant="outline" className="w-full" asChild>
                        <Link href="/marketplace">
                          Ver outros anúncios
                        </Link>
                      </Button>
                    </div>
                  ) : isOwner ? (
                    <div className="space-y-3">
                      <Button variant="outline" className="w-full" asChild>
                        <Link href={`/dashboard/anuncios/${listing.id}/editar`}>
Editar Anúncio
                        </Link>
                      </Button>
                      <p className="text-xs text-muted-foreground text-center">
                        Este e seu anúncio
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <PurchaseButton 
                        listingId={listing.id}
                        sellerId={listing.seller_id}
                        price={listing.price}
                        isLoggedIn={!!user}
                      />
                      <Button variant="outline" className="w-full" asChild>
                        <Link href={user ? `/mensagens/${listing.seller_id}?listing=${listing.id}` : "/auth/login?redirect=/anuncio/" + listing.id}>
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Enviar Mensagem
                        </Link>
                      </Button>
                    </div>
                  )}
                  
                  {/* Share Button */}
                  <ShareButtons 
                    listingId={listing.id}
                    listingTitle={listing.title}
                    price={formatPrice(listing.price)}
                    className="w-full mt-3"
                  />

                  <Separator className="my-6" />

                  {/* Seller Info */}
                  <div>
                    <h3 className="text-sm font-medium text-foreground mb-4">
                      Vendedor
                    </h3>
                    <Link 
                      href={`/perfil/${listing.seller?.username || listing.seller_id}`}
                      className="flex items-start gap-3 p-3 -m-3 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <img
                        src={listing.seller?.avatar_url || "/images/default-avatar.png"}
                        alt={listing.seller?.display_name || "Vendedor"}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground group-hover:text-primary transition-colors">
{listing.seller?.display_name || listing.seller?.username || "Usuário"}
                          </span>
                          {isVerified && (
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 text-warning fill-warning" />
                            {sellerRating.toFixed(1)}
                          </span>
                          <span>{transactionCount || 0} vendas</span>
                        </div>
                        <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity mt-1 inline-block">
                          Ver perfil completo
                        </span>
                      </div>
                    </Link>

                    {isVerified && (
                      <div className="flex items-center gap-2 mt-4 p-3 rounded-lg bg-success/10 text-success">
                        <Shield className="h-4 w-4" />
                        <span className="text-sm">Vendedor Verificado</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Safety Tips */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    Dicas de Segurança
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      Nunca pague fora da plataforma
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      Verifique a conta antes de confirmar
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      Use o chat da plataforma
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      Reporte comportamento suspeito
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
