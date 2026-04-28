"use client"

import { useRouter } from "next/navigation"
import { useState, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search, X, SlidersHorizontal } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet"

interface GameField {
  name: string
  label: string
  type: string
  options?: string[]
}

interface Game {
  id: string
  name: string
  slug: string
  fields: GameField[] | null
}

interface MarketplaceFiltersProps {
  games: Game[]
  currentFilters: {
    game?: string
    minPrice?: string
    maxPrice?: string
    rank?: string
    sort?: string
    search?: string
  }
}

export function MarketplaceFilters({ games, currentFilters }: MarketplaceFiltersProps) {
  const router = useRouter()
  
  const [search, setSearch] = useState(currentFilters.search || "")
  const [game, setGame] = useState(currentFilters.game || "all")
  const [minPrice, setMinPrice] = useState(currentFilters.minPrice || "")
  const [maxPrice, setMaxPrice] = useState(currentFilters.maxPrice || "")
  const [rank, setRank] = useState(currentFilters.rank || "all")
  const [sort, setSort] = useState(currentFilters.sort || "recent")

  const selectedGame = games.find(g => g.slug === game)
  
  // Extract rank tiers from game fields
  const rankTiers = useMemo(() => {
    if (!selectedGame?.fields) return []
    const rankField = selectedGame.fields.find(f => f.name === 'rank' && f.type === 'select')
    return rankField?.options || []
  }, [selectedGame])

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams()
    
    if (search) params.set("search", search)
    if (game && game !== "all") params.set("game", game)
    if (minPrice) params.set("minPrice", minPrice)
    if (maxPrice) params.set("maxPrice", maxPrice)
    if (rank && rank !== "all") params.set("rank", rank)
    if (sort && sort !== "recent") params.set("sort", sort)
    
    router.push(`/marketplace?${params.toString()}`)
  }, [router, search, game, minPrice, maxPrice, rank, sort])

  const clearFilters = () => {
    setSearch("")
    setGame("all")
    setMinPrice("")
    setMaxPrice("")
    setRank("all")
    setSort("recent")
    router.push("/marketplace")
  }

  // Reset rank when game changes
  const handleGameChange = (newGame: string) => {
    setGame(newGame)
    setRank("all") // Reset rank when game changes
  }

  const hasActiveFilters = search || (game && game !== "all") || minPrice || maxPrice || (rank && rank !== "all")

  const FilterContent = ({ onApply }: { onApply?: () => void }) => (
    <div className="space-y-6">
      {/* Search */}
      <div className="space-y-2">
        <Label>Buscar</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar anúncios..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                applyFilters()
                onApply?.()
              }
            }}
          />
        </div>
      </div>

      {/* Game */}
      <div className="space-y-2">
        <Label>Jogo</Label>
        <Select value={game} onValueChange={handleGameChange}>
          <SelectTrigger>
            <SelectValue placeholder="Todos os jogos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os jogos</SelectItem>
            {games.map((g) => (
              <SelectItem key={g.id} value={g.slug}>
                {g.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <Label>Faixa de Preço</Label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full"
            min="0"
          />
          <span className="text-muted-foreground flex-shrink-0">-</span>
          <Input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full"
            min="0"
          />
        </div>
      </div>

      {/* Rank (if game selected and has rank options) */}
      {rankTiers.length > 0 && (
        <div className="space-y-2">
          <Label>Rank</Label>
          <Select value={rank} onValueChange={setRank}>
            <SelectTrigger>
              <SelectValue placeholder="Todos os ranks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os ranks</SelectItem>
              {rankTiers.map((tier) => (
                <SelectItem key={tier} value={tier.toLowerCase()}>
                  {tier}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Sort */}
      <div className="space-y-2">
        <Label>Ordenar por</Label>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Mais recentes</SelectItem>
            <SelectItem value="price_asc">Menor preço</SelectItem>
            <SelectItem value="price_desc">Maior preço</SelectItem>
            <SelectItem value="views">Mais vistos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-4">
        <Button onClick={() => {
          applyFilters()
          onApply?.()
        }}>
          Aplicar Filtros
        </Button>
        {hasActiveFilters && (
          <Button variant="outline" onClick={() => {
            clearFilters()
            onApply?.()
          }}>
            <X className="mr-2 h-4 w-4" />
            Limpar Filtros
          </Button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Filters */}
      <Card className="hidden lg:block sticky top-24">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FilterContent />
        </CardContent>
      </Card>

      {/* Mobile Filters */}
      <div className="lg:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full">
              <SlidersHorizontal className="mr-2 h-4 w-4" />
              Filtros
              {hasActiveFilters && (
                <span className="ml-2 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                  !
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5" />
                Filtros
              </SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <FilterContent />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}
