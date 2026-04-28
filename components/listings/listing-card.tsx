import Link from "next/link"
import Image from "next/image"
import { Card } from "@/components/ui/card"
import { Star, Shield } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ListingWithDetails } from "@/lib/types/database"
import { NICKNAME_COLOR_MAP } from "@/lib/vgg-badges"

// Mapeamento de slugs de jogos para seus logos (tamanhos compactos)
const gameLogoMap: Record<string, { src: string; alt: string; width: number; height: number }> = {
  'valorant': { src: '/games/valorant.png', alt: 'Valorant', width: 36, height: 12 },
  'league-of-legends': { src: '/games/lol.png', alt: 'League of Legends', width: 44, height: 14 },
  'cs2': { src: '/games/cs2.png', alt: 'CS2', width: 28, height: 12 },
  'fortnite': { src: '/games/fortnite.png', alt: 'Fortnite', width: 16, height: 16 },
  'free-fire': { src: '/games/freefire.png', alt: 'Free Fire', width: 36, height: 10 },
}

function getGameLogo(gameSlug?: string, gameName?: string) {
  if (!gameSlug && !gameName) return null
  const slug = gameSlug?.toLowerCase() || gameName?.toLowerCase().replace(/\s+/g, '-') || ''
  return gameLogoMap[slug] || null
}

interface ListingCardProps {
  listing: ListingWithDetails
  className?: string
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(price)
}

const rankColorMap: Record<string, string> = {
  'iron': 'text-rank-iron',
  'bronze': 'text-rank-bronze',
  'silver': 'text-rank-silver',
  'gold': 'text-rank-gold',
  'platinum': 'text-rank-platinum',
  'diamond': 'text-rank-diamond',
  'immortal': 'text-rank-immortal',
  'radiant': 'text-rank-radiant',
  'challenger': 'text-rank-radiant',
  'grandmaster': 'text-rank-immortal',
  'master': 'text-rank-diamond',
}

function getRankColor(rank: string | null | undefined): string {
  if (!rank || typeof rank !== 'string') return 'text-foreground'
  const lowerRank = rank.toLowerCase()
  for (const [key, color] of Object.entries(rankColorMap)) {
    if (lowerRank.includes(key)) return color
  }
  return 'text-foreground'
}

export function ListingCard({ listing, className }: ListingCardProps) {
  const mainImage = listing.images?.[0] || '/images/placeholder-game.jpg'
  const rank = (listing.game_data?.rank as string) || null
  const sellerRating = listing.seller?.reputation_score || 0
  const isVerified = listing.seller?.is_verified || false

  const sellerColorKey = (listing.seller as any)?.equipped_nickname_color as string | undefined
  const sellerStyle = (listing.seller as any)?.equipped_nickname_style as string | undefined
  const sellerNameColor = sellerColorKey ? NICKNAME_COLOR_MAP[sellerColorKey] ?? "text-muted-foreground" : "text-muted-foreground"
  const sellerNeonClass = sellerStyle === "neon" ? "animate-pulse drop-shadow-[0_0_6px_currentColor]" : ""

  return (
    <Link href={`/anuncio/${listing.id}`} className="block">
      <Card className={cn(
        "group overflow-hidden bg-card border-border transition-all duration-200 hover:border-primary/40",
        className
      )}>
        {/* Imagem landscape 16/10 no topo — sem overlay de texto */}
        <div className="relative w-full aspect-[16/10] overflow-hidden bg-muted">
          <Image
            src={mainImage}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {isVerified && (
            <div className="absolute top-2 right-2 bg-black/60 rounded-full p-1">
              <Shield className="h-3.5 w-3.5 text-primary" />
            </div>
          )}
        </div>

        {/* Conteúdo abaixo da imagem */}
        <div className="p-3 flex flex-col gap-2">
          {/* Título em caixa alta, bold, legível */}
          <h3 className="text-xs sm:text-sm font-bold text-foreground uppercase leading-snug line-clamp-3">
            {listing.title}
          </h3>

          {/* Rank se existir */}
          {rank && (
            <p className={cn("text-[10px] sm:text-xs font-semibold", getRankColor(rank))}>
              {rank}
            </p>
          )}

          {/* Preço com borda, estilo GGMax */}
          <div className="rounded-lg border border-primary/60 py-1.5 px-3 text-center">
            <span className="text-sm sm:text-base font-extrabold text-primary">
              {formatPrice(listing.price)}
            </span>
          </div>

          {/* Vendedor + avaliação */}
          <div className="flex items-center gap-1.5">
            {listing.seller?.username && (
              <span className={cn("text-[10px] sm:text-xs font-medium truncate", sellerNameColor, sellerNeonClass)}>
                {listing.seller.username}
              </span>
            )}
            <div className="flex items-center gap-0.5 ml-auto shrink-0">
              <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
              <span className="text-[10px] text-muted-foreground">{sellerRating.toFixed(1)}</span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  )
}
