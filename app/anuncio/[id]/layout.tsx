import { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"

interface LayoutProps {
  children: React.ReactNode
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  
  const { data: listing } = await supabase
    .from('listings')
    .select(`
      id,
      title,
      description,
      price,
      images,
      game:games(name, slug)
    `)
    .eq('id', id)
    .single()

  if (!listing) {
    return {
      title: 'Anúncio não encontrado',
      description: 'Este anúncio não existe ou foi removido.'
    }
  }

  const gameName = listing.game?.name || 'Jogo'
  const gameSlug = listing.game?.slug || ''
  const imageUrl = listing.images?.[0] || '/og-image.jpg'
  const price = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(listing.price)

  return {
    title: `${listing.title} - Conta ${gameName} por ${price}`,
    description: listing.description?.slice(0, 160) || `Compre esta conta de ${gameName} por ${price}. Transação segura com sistema escrow. Entrega rápida.`,
    keywords: [
      `comprar conta ${gameName.toLowerCase()}`,
      `conta ${gameName.toLowerCase()} barata`,
      `${gameName.toLowerCase()} conta à venda`,
      'comprar conta de jogo',
      'vaultgg'
    ],
    openGraph: {
      title: `${listing.title} - ${gameName} | VaultGG`,
      description: `Conta de ${gameName} por ${price}. ${listing.description?.slice(0, 100) || 'Compra segura com escrow.'}`,
      url: `https://vaultgg.com.br/anuncio/${id}`,
      type: 'website',
      images: [
        {
          url: imageUrl,
          width: 800,
          height: 600,
          alt: listing.title
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: `${listing.title} - ${gameName}`,
      description: `Por ${price} | VaultGG`,
      images: [imageUrl]
    },
    alternates: {
      canonical: `https://vaultgg.com.br/anuncio/${id}`
    }
  }
}

export default function AnuncioLayout({ children }: LayoutProps) {
  return <>{children}</>
}
