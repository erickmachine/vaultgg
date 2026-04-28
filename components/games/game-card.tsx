"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { cn } from "@/lib/utils"

interface GameCardProps {
  name: string
  slug: string
  imageUrl?: string | null
  className?: string
}

// Fallback map for games without database images
const fallbackCoverMap: Record<string, string> = {
  'valorant': '/games/valorant-cover.jpg',
  'lol': '/games/lol-cover.jpg',
  'league-of-legends': '/games/lol-cover.jpg',
  'fortnite': '/games/fortnite-cover.jpg',
  'cs2': '/games/cs2-cover.jpg',
  'freefire': '/games/freefire-cover.jpg',
  'free-fire': '/games/freefire-cover.jpg',
}

export function GameCard({ name, slug, imageUrl, className }: GameCardProps) {
  const [imageError, setImageError] = useState(false)
  
  // Priority: database imageUrl > fallback map
  const coverImage = imageUrl || fallbackCoverMap[slug]
  const showImage = coverImage && !imageError

  return (
    <Link
      href={`/marketplace?game=${slug}`}
      className={cn(
        "group relative flex-shrink-0 overflow-hidden rounded-xl transition-all duration-300",
        "hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/10",
        "w-[130px] sm:w-[150px] md:w-[170px]",
        className
      )}
    >
      {/* Portrait aspect ratio card */}
      <div className="aspect-[3/4] relative bg-card">
        {/* Cover Image */}
        {showImage ? (
          <Image
            src={coverImage}
            alt={name}
            fill
            sizes="(max-width: 640px) 130px, (max-width: 768px) 150px, 170px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-card flex items-center justify-center">
            <span className="text-3xl font-bold text-primary/40">{name.charAt(0)}</span>
          </div>
        )}
        
        {/* Bottom gradient overlay for text */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        
        {/* Game name at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <h3 className="text-sm sm:text-base font-semibold text-white drop-shadow-md leading-tight line-clamp-2 text-center">
            {name}
          </h3>
        </div>
      </div>
    </Link>
  )
}
