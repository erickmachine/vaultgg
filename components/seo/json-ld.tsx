// JSON-LD Structured Data for SEO
// Schema.org markup to help Google understand the site better

export function OrganizationJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'VaultGG',
    url: 'https://vaultgg.com.br',
    logo: 'https://vaultgg.com.br/logo.png',
    description: 'O maior marketplace brasileiro para comprar e vender contas de jogos com segurança.',
    foundingDate: '2024',
    sameAs: [
      'https://twitter.com/vaultgg',
      'https://instagram.com/vaultgg',
      'https://discord.gg/vaultgg'
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      availableLanguage: 'Portuguese'
    }
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function WebsiteJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'VaultGG',
    url: 'https://vaultgg.com.br',
    description: 'Marketplace seguro para comprar e vender contas de jogos',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://vaultgg.com.br/marketplace?search={search_term_string}'
      },
      'query-input': 'required name=search_term_string'
    }
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function MarketplaceJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': 'https://vaultgg.com.br/#webpage',
    name: 'VaultGG - Marketplace de Contas de Jogos',
    description: 'Compre e venda contas de Valorant, League of Legends, Fortnite, CS2, Free Fire com segurança total.',
    isPartOf: {
      '@type': 'WebSite',
      '@id': 'https://vaultgg.com.br/#website',
      name: 'VaultGG',
      url: 'https://vaultgg.com.br'
    },
    about: {
      '@type': 'Thing',
      name: 'Marketplace de Contas de Jogos'
    },
    mainEntity: {
      '@type': 'ItemList',
      name: 'Jogos Disponíveis',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Valorant',
          url: 'https://vaultgg.com.br/marketplace?game=valorant'
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'League of Legends',
          url: 'https://vaultgg.com.br/marketplace?game=lol'
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Fortnite',
          url: 'https://vaultgg.com.br/marketplace?game=fortnite'
        },
        {
          '@type': 'ListItem',
          position: 4,
          name: 'CS2',
          url: 'https://vaultgg.com.br/marketplace?game=cs2'
        },
        {
          '@type': 'ListItem',
          position: 5,
          name: 'Free Fire',
          url: 'https://vaultgg.com.br/marketplace?game=freefire'
        }
      ]
    }
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function GameLandingJsonLd({ 
  gameName, 
  gameSlug, 
  description 
}: { 
  gameName: string
  gameSlug: string
  description: string 
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Comprar Conta ${gameName} - VaultGG`,
    description: description,
    url: `https://vaultgg.com.br/comprar-conta-${gameSlug}`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'VaultGG',
      url: 'https://vaultgg.com.br'
    },
    about: {
      '@type': 'VideoGame',
      name: gameName
    },
    provider: {
      '@type': 'Organization',
      name: 'VaultGG',
      url: 'https://vaultgg.com.br'
    }
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function FAQJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Como funciona o sistema de escrow da VaultGG?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'O sistema de escrow protege seu dinheiro durante toda a transação. Quando você compra uma conta, o pagamento fica retido conosco até você confirmar que recebeu a conta corretamente. Só então liberamos o valor para o vendedor.'
        }
      },
      {
        '@type': 'Question',
        name: 'É seguro comprar contas de jogos na VaultGG?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sim! A VaultGG oferece proteção total com sistema de escrow, vendedores verificados, e suporte 24/7. Todas as transações são monitoradas para garantir sua segurança.'
        }
      },
      {
        '@type': 'Question',
        name: 'Quais jogos posso comprar e vender na VaultGG?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Você pode comprar e vender contas de Valorant, League of Legends, Fortnite, CS2, Free Fire e muitos outros jogos populares.'
        }
      },
      {
        '@type': 'Question',
        name: 'Como vender minha conta de jogo na VaultGG?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Para vender sua conta, basta criar uma conta na VaultGG, clicar em "Vender Conta", escolher o jogo, preencher os detalhes da conta e definir o preço. Após aprovação, seu anúncio estará disponível para compradores.'
        }
      },
      {
        '@type': 'Question',
        name: 'Quanto tempo leva para receber uma conta após a compra?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Após a confirmação do pagamento, o vendedor tem até 24 horas para entregar os dados da conta. A maioria das entregas acontece em menos de 1 hora.'
        }
      }
    ]
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

interface ProductJsonLdProps {
  name: string
  description: string
  price: number
  image?: string
  seller: string
  url: string
  game: string
}

export function ProductJsonLd({ name, description, price, image, seller, url, game }: ProductJsonLdProps) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${name} - Conta ${game}`,
    description,
    image: image || 'https://vaultgg.com.br/og-image.jpg',
    url,
    brand: {
      '@type': 'Brand',
      name: game
    },
    offers: {
      '@type': 'Offer',
      price: price,
      priceCurrency: 'BRL',
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Person',
        name: seller
      }
    }
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; url: string }[] }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}
