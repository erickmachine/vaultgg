"use client"

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { getAccountShield, getBadgeSpriteCss, SHOP_BADGE_IMAGE_MAP, type ShieldBadge } from "@/lib/vgg-badges"
import type React from "react"

interface ShopItem {
  id: string
  name: string
  category: string
  metadata: Record<string, unknown>
  is_equipped: boolean
}

interface ProfileBadgesProps {
  createdAt: string
  isAdmin?: boolean
  equippedItems?: ShopItem[]
  shieldSize?: number
  shieldOnly?: boolean
}

export function ProfileBadges({
  createdAt,
  isAdmin,
  equippedItems = [],
  shieldSize = 40,
  shieldOnly = false,
}: ProfileBadgesProps) {
  const shield = getAccountShield(createdAt, isAdmin)

  const equippedBadges = equippedItems.filter(
    (item) => item.category === "badge" && item.is_equipped
  )

  if (!shield && equippedBadges.length === 0) return null

  return (
    <TooltipProvider>
      <div className="flex items-center gap-1.5 flex-wrap">
        {shield && <ShieldIcon shield={shield} size={shieldSize} />}

        {!shieldOnly &&
          equippedBadges.map((item) => {
            const badgeKey = item.metadata?.badge_key as string
            const info = badgeKey ? SHOP_BADGE_IMAGE_MAP[badgeKey] : null
            if (!info) return null

            const spriteCss = getBadgeSpriteCss(info, shieldSize)

            const isSolo = info.image === "solo"
            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <div
                    className={`rounded-full cursor-default border border-border/40 flex-shrink-0 ${isSolo ? "" : "overflow-hidden"}`}
                    style={{
                      width: shieldSize,
                      height: shieldSize,
                      ...spriteCss,
                      boxShadow: `0 0 8px ${info.color}66`,
                    }}
                    aria-label={info.label}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs max-w-[160px] text-center">
                  <p className="font-semibold" style={{ color: info.color }}>{info.label}</p>
                  {item.name && (
                    <p className="text-muted-foreground mt-0.5">{item.name}</p>
                  )}
                </TooltipContent>
              </Tooltip>
            )
          })}
      </div>
    </TooltipProvider>
  )
}

function ShieldIcon({ shield, size }: { shield: ShieldBadge; size: number }) {
  // shields.png — 2 colunas × 2 linhas
  const bsW = size * 2
  const bsH = size * 2
  const bpX = -(shield.spriteX * size)
  const bpY = -(shield.spriteY * size)

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className="cursor-default flex-shrink-0"
            style={{
              width: size,
              height: size,
              backgroundImage: "url('/vgg/badges/shields.png')",
              backgroundSize: `${bsW}px ${bsH}px`,
              backgroundPosition: `${bpX}px ${bpY}px`,
              backgroundRepeat: "no-repeat",
              filter: `drop-shadow(0 0 6px ${shield.glowColor})`,
            }}
          />
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs max-w-[180px] text-center">
          <p className="font-semibold" style={{ color: shield.borderColor }}>
            {shield.label}
          </p>
          <p className="text-muted-foreground">{shield.description}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
