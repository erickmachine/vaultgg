import useSWR from "swr"

const DEFAULT_LOGO = "/logo.png"
const fetcher = (url: string) => fetch(url).then(r => r.json())

export function useSiteLogo() {
  const { data } = useSWR("/api/admin/site-assets?key=logo_principal", fetcher, {
    revalidateOnFocus: true,
    dedupingInterval: 0,
    revalidateOnMount: true,
  })

  if (!data?.url) return DEFAULT_LOGO

  // Adiciona ?v= baseado no updated_at para forçar o browser a recarregar quando mudar
  const version = data.updated_at
    ? new Date(data.updated_at).getTime()
    : Date.now()

  const baseUrl = data.url.split("?")[0]

  // Se ainda é a logo padrão local, usa direto sem versão
  if (baseUrl === DEFAULT_LOGO) return DEFAULT_LOGO

  return `${baseUrl}?v=${version}`
}
