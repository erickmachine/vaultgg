import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { ListingCard } from "@/components/listings/listing-card"
import { createClient } from "@/lib/supabase/server"
import { ArrowRight, Gamepad2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { ListingWithDetails } from "@/lib/types/database"

const gameAccentMap: Record<string, string> = {
  'valorant':          '#ff4655',
  'league-of-legends': '#c89b3c',
  'lol':               '#c89b3c',
  'fortnite':          '#6f42c1',
  'cs2':               '#f7a01b',
  'free-fire':         '#ff6600',
  'freefire':          '#ff6600',
}

interface Game {
  id: string
  name: string
  slug: string
  cover_url?: string | null
}

interface FeaturedListingsByGameProps {
  games: Game[]
}

export async function FeaturedListingsByGame({ games }: FeaturedListingsByGameProps) {
  const supabase = await createClient()

  // Get featured/recent listings for each game (max 4 per game)
  const listingsByGame: Record<string, ListingWithDetails[]> = {}

  for (const game of games) {
    const { data: listings } = await supabase
      .from('listings')
      .select(`
        *,
        game:games(*),
        seller:profiles(*)
      `)
      .eq('game_id', game.id)
      .eq('status', 'active')
      .order('views', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(4)

    if (listings && listings.length > 0) {
      listingsByGame[game.id] = listings as unknown as ListingWithDetails[]
    }
  }

  // Sort games by total views of their listings (most visited category first)
  const gameTotalViews: Record<string, number> = {}
  for (const game of games) {
    gameTotalViews[game.id] = (listingsByGame[game.id] || []).reduce(
      (sum, l) => sum + ((l as any).views || 0),
      0
    )
  }

  const gamesWithListings = games
    .filter(game => listingsByGame[game.id]?.length > 0)
    .sort((a, b) => (gameTotalViews[b.id] || 0) - (gameTotalViews[a.id] || 0))

  if (gamesWithListings.length === 0) {
    return null
  }

  return (
    <section className="py-16 md:py-20">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="text-center mb-8 md:mb-12">
          <Badge variant="secondary" className="mb-4">
            <Gamepad2 className="mr-1 h-3 w-3" />
            Anúncios em Destaque
          </Badge>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
            Contas Populares por Jogo
          </h2>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto text-sm md:text-base">
            Confira as contas mais procuradas em cada jogo
          </p>
        </div>

        <div className="space-y-10 md:space-y-14">
          {gamesWithListings.map((game) => {
            const accent = gameAccentMap[game.slug] ?? '#00c896'
            const coverSrc = game.cover_url || null
            return (
              <div key={game.id}>
                {/* Game Banner Header */}
                <div
                  className="relative w-full h-28 sm:h-36 md:h-44 rounded-xl overflow-hidden mb-5 shadow-lg"
                  style={{ boxShadow: `0 0 32px ${accent}22` }}
                >
                  {coverSrc ? (
                    <Image
                      src={coverSrc}
                      alt={game.name}
                      fill
                      className="object-cover object-center"
                      sizes="(max-width: 768px) 100vw, 1200px"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-card" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/40 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />

                  <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-6 pb-3 sm:pb-4 flex items-end justify-between">
                    <h3
                      className="text-lg sm:text-2xl md:text-3xl font-bold text-white drop-shadow-md"
                      style={{ textShadow: `0 0 20px ${accent}66` }}
                    >
                      {game.name}
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="shrink-0 border-white/30 text-white bg-white/10 hover:bg-white/20 text-xs h-8"
                    >
                      <Link href={`/marketplace?game=${game.slug}`}>
                        Ver todos
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>

                {/* Listings Grid — 2 colunas no mobile, 4 no desktop */}
                <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
                  {listingsByGame[game.id].slice(0, 4).map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* CTA */}
        <div className="text-center mt-12 md:mt-16">
          <Button size="lg" asChild>
            <Link href="/marketplace">
              Ver Todos os Anúncios
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
