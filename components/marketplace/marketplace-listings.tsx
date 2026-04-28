import { createClient } from "@/lib/supabase/server"
import { ListingCard } from "@/components/listings/listing-card"
import { Button } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import Link from "next/link"
import { Package, ArrowLeft, ArrowRight } from "lucide-react"
import type { ListingWithDetails } from "@/lib/types/database"

interface MarketplaceListingsProps {
  filters: {
    game?: string
    minPrice?: string
    maxPrice?: string
    rank?: string
    sort?: string
    search?: string
    page?: string
  }
}

const ITEMS_PER_PAGE = 12

export async function MarketplaceListings({ filters }: MarketplaceListingsProps) {
  const supabase = await createClient()
  const currentPage = parseInt(filters.page || "1", 10)
  const offset = (currentPage - 1) * ITEMS_PER_PAGE

  // Build query
  let query = supabase
    .from('listings')
    .select(`
      *,
      game:games(*),
      seller:profiles(id,username,display_name,avatar_url,is_verified,is_admin,reputation_score,equipped_nickname_color,equipped_nickname_style)
    `, { count: 'exact' })
    .eq('status', 'active')

  // Apply filters
  if (filters.game) {
    const { data: gameData } = await supabase
      .from('games')
      .select('id')
      .eq('slug', filters.game)
      .single()
    
    if (gameData) {
      query = query.eq('game_id', gameData.id)
    }
  }

  if (filters.minPrice) {
    query = query.gte('price', parseFloat(filters.minPrice))
  }

  if (filters.maxPrice) {
    query = query.lte('price', parseFloat(filters.maxPrice))
  }

  if (filters.search) {
    query = query.ilike('title', `%${filters.search}%`)
  }

  // Apply sorting
  switch (filters.sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true })
      break
    case 'price_desc':
      query = query.order('price', { ascending: false })
      break
    case 'rating':
      query = query.order('created_at', { ascending: false }) // TODO: sort by seller rating
      break
    default:
      query = query.order('created_at', { ascending: false })
  }

  // Apply págination
  query = query.range(offset, offset + ITEMS_PER_PAGE - 1)

  const { data: listings, count } = await query

  const totalPages = Math.ceil((count || 0) / ITEMS_PER_PAGE)

  if (!listings || listings.length === 0) {
    return (
      <Empty
        icon={Package}
        title="Nenhum anúncio encontrado"
        description="Tente ajustar os filtros ou volte mais tarde para ver novos anúncios."
        action={
          <Button asChild variant="outline">
            <Link href="/marketplace">Limpar filtros</Link>
          </Button>
        }
      />
    )
  }

  // Build págination URLs
  const buildPageUrl = (page: number) => {
    const params = new URLSearchParams()
    if (filters.game) params.set("game", filters.game)
    if (filters.minPrice) params.set("minPrice", filters.minPrice)
    if (filters.maxPrice) params.set("maxPrice", filters.maxPrice)
    if (filters.rank) params.set("rank", filters.rank)
    if (filters.sort) params.set("sort", filters.sort)
    if (filters.search) params.set("search", filters.search)
    params.set("page", page.toString())
    return `/marketplace?${params.toString()}`
  }

  return (
    <div className="space-y-6">
      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {count} {count === 1 ? "anúncio encontrado" : "anúncios encontrados"}
        </p>
      </div>

      {/* Listings Grid — 2 colunas no mobile */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-3">
        {listings.map((listing) => (
          <ListingCard 
            key={listing.id} 
            listing={listing as unknown as ListingWithDetails} 
          />
        ))}
      </div>

      {/* Págination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            asChild={currentPage > 1}
          >
            {currentPage > 1 ? (
              <Link href={buildPageUrl(currentPage - 1)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Anterior
              </Link>
            ) : (
              <>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Anterior
              </>
            )}
          </Button>

          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (currentPage <= 3) {
                pageNum = i + 1
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = currentPage - 2 + i
              }

              return (
                <Button
                  key={pageNum}
                  variant={pageNum === currentPage ? "default" : "outline"}
                  size="sm"
                  className="w-10"
                  asChild={pageNum !== currentPage}
                >
                  {pageNum === currentPage ? (
                    <span>{pageNum}</span>
                  ) : (
                    <Link href={buildPageUrl(pageNum)}>{pageNum}</Link>
                  )}
                </Button>
              )
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            asChild={currentPage < totalPages}
          >
            {currentPage < totalPages ? (
              <Link href={buildPageUrl(currentPage + 1)}>
                Proximo
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            ) : (
              <>
                Proximo
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  )
}
