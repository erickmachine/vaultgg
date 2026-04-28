// VGG Badges system — escudos de conquista baseados em tempo de conta e role

export type ShieldTier = "bronze" | "prata" | "ouro" | "diamante" | "moderador"

export interface ShieldBadge {
  tier: ShieldTier
  label: string
  description: string
  spriteX: number // coluna: 0 = esquerda, 1 = direita
  spriteY: number // linha:  0 = cima,    1 = baixo
  glowColor: string
  borderColor: string
}

export const SHIELD_BADGES: Record<ShieldTier, ShieldBadge> = {
  bronze: {
    tier: "bronze",
    label: "Membro Bronze",
    description: "Conta criada ha pelo menos 1 mes",
    spriteX: 0, spriteY: 0,
    glowColor: "rgba(180,100,30,0.4)",
    borderColor: "#b46420",
  },
  prata: {
    tier: "prata",
    label: "Membro Prata",
    description: "Conta criada ha pelo menos 3 meses",
    spriteX: 1, spriteY: 0,
    glowColor: "rgba(140,150,160,0.4)",
    borderColor: "#9aa3ad",
  },
  ouro: {
    tier: "ouro",
    label: "Membro Ouro",
    description: "Conta criada ha pelo menos 1 ano",
    spriteX: 0, spriteY: 1,
    glowColor: "rgba(220,160,20,0.5)",
    borderColor: "#dcaa14",
  },
  diamante: {
    tier: "diamante",
    label: "Membro Diamante",
    description: "Conta criada ha pelo menos 2 anos",
    spriteX: 1, spriteY: 1,
    glowColor: "rgba(80,180,255,0.5)",
    borderColor: "#4ab4ff",
  },
  moderador: {
    tier: "moderador",
    label: "Moderador VaultGG",
    description: "Membro da equipe VaultGG",
    spriteX: 0, spriteY: 1,
    glowColor: "rgba(220,160,20,0.8)",
    borderColor: "#f59e0b",
  },
}

export function getAccountShield(
  createdAt: string,
  isAdmin?: boolean
): ShieldBadge | null {
  if (isAdmin) return SHIELD_BADGES.moderador

  const created = new Date(createdAt)
  const now = new Date()
  const diffDays = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)

  if (diffDays >= 730) return SHIELD_BADGES.diamante
  if (diffDays >= 365) return SHIELD_BADGES.ouro
  if (diffDays >= 90)  return SHIELD_BADGES.prata
  if (diffDays >= 30)  return SHIELD_BADGES.bronze
  return null
}

export const NICKNAME_COLOR_MAP: Record<string, string> = {
  cyan:   "text-cyan-400",
  pink:   "text-pink-400",
  gold:   "text-yellow-400",
  green:  "text-emerald-400",
}

// Oculos: imagens individuais geradas em /public/vgg/badges/glasses_*.png
// Premium: premium-badges.png — 497×274px, 3 colunas × 2 linhas (~165.7×137px por celula)
export type BadgeSpriteInfo = {
  label: string
  color: string
  /** "solo" = imagem individual; "premium" = sprite sheet premium-badges.png */
  image: "solo" | "premium"
  /** Apenas para "premium" */
  col?: number
  row?: number
  totalCols?: number
  totalRows?: number
  /** Apenas para "solo" */
  src?: string
}

export const SHOP_BADGE_IMAGE_MAP: Record<string, BadgeSpriteInfo> = {
  // Oculos — imagens individuais (sem sprite sheet)
  glasses_gray:    { label: "Oculos Cinza",      color: "#9ca3af", image: "solo", src: "/vgg/badges/glasses_gray.png" },
  glasses_blue:    { label: "Oculos Azul",       color: "#38bdf8", image: "solo", src: "/vgg/badges/glasses_blue.png" },
  glasses_green:   { label: "Oculos Verde",      color: "#4ade80", image: "solo", src: "/vgg/badges/glasses_green.png" },
  glasses_orange:  { label: "Oculos Laranja",    color: "#fb923c", image: "solo", src: "/vgg/badges/glasses_orange.png" },
  glasses_red:     { label: "Oculos Vermelho",   color: "#f87171", image: "solo", src: "/vgg/badges/glasses_red.png" },
  glasses_pink:    { label: "Oculos Rosa",       color: "#f472b6", image: "solo", src: "/vgg/badges/glasses_pink.png" },
  glasses_purple:  { label: "Oculos Roxo",       color: "#c084fc", image: "solo", src: "/vgg/badges/glasses_purple.png" },
  glasses_rainbow: { label: "Oculos Arco-iris",  color: "#f0abfc", image: "solo", src: "/vgg/badges/glasses_rainbow.png" },

  // Premium — sprite sheet premium-badges.png (497×274, 3×2)
  // Linha 0: col 0=teal, col 1=magenta, col 2=skull
  // Linha 1: col 0=neon_pink, col 1=swords_pink, col 2=swords_gold
  premium_teal:        { label: "Ghost Teal",      color: "#2dd4bf", image: "premium", col: 0, row: 0, totalCols: 3, totalRows: 2 },
  premium_magenta:     { label: "Ghost Magenta",   color: "#e879f9", image: "premium", col: 1, row: 0, totalCols: 3, totalRows: 2 },
  premium_skull:       { label: "Ghost Skull",     color: "#a855f7", image: "premium", col: 2, row: 0, totalCols: 3, totalRows: 2 },
  premium_neon_pink:   { label: "Neon Ghost",      color: "#f472b6", image: "premium", col: 0, row: 1, totalCols: 3, totalRows: 2 },
  premium_swords_pink: { label: "Ghost Swords",    color: "#e879f9", image: "premium", col: 1, row: 1, totalCols: 3, totalRows: 2 },
  premium_swords_gold: { label: "VGG Gold",        color: "#f59e0b", image: "premium", col: 2, row: 1, totalCols: 3, totalRows: 2 },

  // Ultra Raros — imagens individuais geradas
  dragon_slayer:  { label: "Dragon Slayer",   color: "#ef4444", image: "solo", src: "/vgg/badges/dragon_slayer.png" },
  cyber_phantom:  { label: "Cyber Phantom",   color: "#22d3ee", image: "solo", src: "/vgg/badges/cyber_phantom.png" },
  dark_overlord:  { label: "Dark Overlord",   color: "#a855f7", image: "solo", src: "/vgg/badges/dark_overlord.png" },
  vgg_champion:   { label: "VGG Champion",    color: "#f59e0b", image: "solo", src: "/vgg/badges/vgg_champion.png" },
  neon_reaper:    { label: "Neon Reaper",     color: "#ec4899", image: "solo", src: "/vgg/badges/neon_reaper.png" },
  galaxy_warrior: { label: "Galaxy Warrior",  color: "#818cf8", image: "solo", src: "/vgg/badges/galaxy_warrior.png" },
}

// Mapa de banners de perfil
export type BannerInfo = {
  key: string
  label: string
  src: string
  tier: number
  tierLabel: string
  tierColor: string
}

export const PROFILE_BANNER_MAP: Record<string, BannerInfo> = {
  vgg_classic:   { key: "vgg_classic",    label: "VaultGG Classic",    src: "/vgg/banners/vgg_classic.jpg",   tier: 1, tierLabel: "Comum",     tierColor: "#9ca3af" },
  cyber_city:    { key: "cyber_city",     label: "Cyber City",         src: "/vgg/banners/cyber_city.jpg",    tier: 2, tierLabel: "Incomum",   tierColor: "#38bdf8" },
  dragon_fire:   { key: "dragon_fire",    label: "Dragon Fire",        src: "/vgg/banners/dragon_fire.jpg",   tier: 3, tierLabel: "Raro",      tierColor: "#ef4444" },
  galaxy_storm:  { key: "galaxy_storm",   label: "Galaxy Storm",       src: "/vgg/banners/galaxy_storm.jpg",  tier: 3, tierLabel: "Raro",      tierColor: "#a855f7" },
  neon_arena:    { key: "neon_arena",     label: "Neon Arena",         src: "/vgg/banners/neon_arena.jpg",    tier: 4, tierLabel: "Epico",     tierColor: "#4ade80" },
  dark_throne:   { key: "dark_throne",    label: "Dark Throne",        src: "/vgg/banners/dark_throne.jpg",   tier: 5, tierLabel: "Lendario",  tierColor: "#c084fc" },
  vgg_gold_elite:{ key: "vgg_gold_elite", label: "VGG Gold Elite",     src: "/vgg/banners/vgg_gold_elite.jpg",tier: 6, tierLabel: "Exclusivo", tierColor: "#f59e0b" },
}

/** Gera o CSS correto para exibir um badge sem distorcao */
export function getBadgeSpriteCss(
  info: BadgeSpriteInfo,
  size: number
): React.CSSProperties {
  // Imagem individual — ocupa o container inteiro sem corte
  if (info.image === "solo") {
    return {
      backgroundImage: `url('${info.src}')`,
      backgroundSize: "contain",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    }
  }

  // Sprite sheet premium-badges.png — recorta a celula correta em px absolutos
  const cols = info.totalCols!
  const rows = info.totalRows!
  const col  = info.col!
  const row  = info.row!

  return {
    backgroundImage: "url('/vgg/badges/premium-badges.png')",
    backgroundSize:     `${cols * size}px ${rows * size}px`,
    backgroundPosition: `-${col * size}px -${row * size}px`,
    backgroundRepeat: "no-repeat",
  }
}
