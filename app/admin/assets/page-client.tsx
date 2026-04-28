"use client"

import { useState, useEffect, useRef } from "react"
import { mutate } from "swr"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Upload, CheckCircle, AlertCircle, Image as ImageIcon, RefreshCw, Eye } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"

interface SiteAsset {
  id: string
  key: string
  url: string
  label: string
  category: string
  updated_at: string
}

const ASSET_DESCRIPTIONS: Record<string, string> = {
  logo_principal: "Aparece no header, footer e em todos os lugares que exibem a logo do site.",
  favicon: "Ícone pequeno exibido na aba do navegador.",
  og_image: "Imagem usada ao compartilhar o site em redes sociais (WhatsApp, Twitter, etc.).",
  logo_dark: "Versão da logo para fundos escuros.",
  logo_light: "Versão da logo para fundos claros.",
}

export function AssetsPageClient() {
  const [assets, setAssets] = useState<SiteAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState<Record<string, boolean>>({})
  const [success, setSuccess] = useState<Record<string, boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    fetchAssets()
  }, [])

  async function fetchAssets() {
    setLoading(true)
    const res = await fetch("/api/admin/site-assets")
    const data = await res.json()
    if (Array.isArray(data)) setAssets(data)
    setLoading(false)
  }

  function handleFileSelect(assetKey: string, file: File) {
    const previewUrl = URL.createObjectURL(file)
    setPreviews(prev => ({ ...prev, [assetKey]: previewUrl }))
  }

  async function handleUpload(assetKey: string, label: string) {
    const input = fileRefs.current[assetKey]
    if (!input?.files?.[0]) return

    setUploading(prev => ({ ...prev, [assetKey]: true }))
    setErrors(prev => { const n = { ...prev }; delete n[assetKey]; return n })

    try {
      const formData = new FormData()
      formData.append("file", input.files[0])
      formData.append("key", assetKey)
      formData.append("label", label)

      const res = await fetch("/api/admin/site-assets", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()

      if (!res.ok) {
        setErrors(prev => ({ ...prev, [assetKey]: data.error || "Erro no upload" }))
        return
      }

      // Mostra warning se o banco falhou mas o arquivo foi enviado
      if (data.warning) {
        setErrors(prev => ({ ...prev, [assetKey]: data.warning }))
      }

      setSuccess(prev => ({ ...prev, [assetKey]: true }))
      setTimeout(() => setSuccess(prev => { const n = { ...prev }; delete n[assetKey]; return n }), 4000)

      // Atualiza o estado local dos assets imediatamente com a nova URL + timestamp
      // Isso garante que a imagem muda na tela sem depender do banco nem de refetch
      const versionedUrl = `${data.url}?v=${new Date(data.updated_at).getTime()}`
      setAssets(prev => prev.map(a =>
        a.key === assetKey
          ? { ...a, url: versionedUrl, updated_at: data.updated_at }
          : a
      ))

      // Mantém o preview ativo mostrando o objeto local enquanto a página não fecha
      // (o preview é do arquivo local — sem cache do navegador)

      // Notifica o SWR para atualizar a logo no header imediatamente
      mutate(
        "/api/admin/site-assets?key=logo_principal",
        { url: versionedUrl, key: data.key, updated_at: data.updated_at, label: "Logo Principal", category: "branding" },
        { revalidate: false }
      )

      if (input) input.value = ""
    } catch (e: any) {
      setErrors(prev => ({ ...prev, [assetKey]: e?.message || "Erro inesperado ao enviar o arquivo" }))
    } finally {
      setUploading(prev => ({ ...prev, [assetKey]: false }))
    }
  }

  const ASSET_ORDER = ["logo_principal", "favicon", "og_image", "logo_dark", "logo_light"]
  const sorted = [...assets].sort((a, b) => ASSET_ORDER.indexOf(a.key) - ASSET_ORDER.indexOf(b.key))

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Assets do Site</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie logo, favicon, imagens e outros arquivos visuais do VaultGG.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAssets}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-24 bg-muted rounded mb-4" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sorted.map(asset => {
            const preview = previews[asset.key]
            const isUploading = uploading[asset.key]
            const isSuccess = success[asset.key]
            const errorMsg = errors[asset.key]
            const description = ASSET_DESCRIPTIONS[asset.key]

            return (
              <Card key={asset.id} className={cn("border-border/60 transition-all", isSuccess && "border-primary/40")}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">{asset.label}</CardTitle>
                    <Badge variant="outline" className="text-[10px]">{asset.category}</Badge>
                  </div>
                  {description && (
                    <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Preview atual */}
                  <div className="relative w-full h-28 rounded-lg border border-border/40 bg-muted/30 overflow-hidden flex items-center justify-center">
                    {(preview || asset.url) ? (
                      <img
                        src={preview || asset.url}
                        alt={asset.label}
                        className="max-h-full max-w-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <ImageIcon className="h-8 w-8" />
                        <span className="text-xs">Sem imagem</span>
                      </div>
                    )}
                    {preview && (
                      <div className="absolute top-2 right-2">
                        <Badge className="text-[10px] bg-amber-500/90">Preview</Badge>
                      </div>
                    )}
                  </div>

                  {/* URL atual */}
                  <div className="flex items-center gap-2">
                    <Eye className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-[10px] text-muted-foreground truncate">{asset.url}</span>
                  </div>

                  {/* Upload */}
                  <div className="space-y-2">
                    <input
                      type="file"
                      accept="image/*,.ico,.svg"
                      className="hidden"
                      ref={el => { fileRefs.current[asset.key] = el }}
                      onChange={e => { if (e.target.files?.[0]) handleFileSelect(asset.key, e.target.files[0]) }}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => fileRefs.current[asset.key]?.click()}
                    >
                      <Upload className="h-3.5 w-3.5 mr-2" />
                      Selecionar arquivo
                    </Button>

                    {preview && (
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => handleUpload(asset.key, asset.label)}
                        disabled={isUploading}
                      >
                        {isUploading ? (
                          <><RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />Enviando...</>
                        ) : (
                          <><CheckCircle className="h-3.5 w-3.5 mr-2" />Salvar e aplicar no site</>
                        )}
                      </Button>
                    )}
                  </div>

                  {/* Feedback */}
                  {isSuccess && (
                    <div className="flex items-center gap-2 text-primary text-xs">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Asset atualizado com sucesso!
                    </div>
                  )}
                  {errorMsg && (
                    <div className="flex items-center gap-2 text-destructive text-xs">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {errorMsg}
                    </div>
                  )}

                  {/* Ultima atualização */}
                  <p className="text-[10px] text-muted-foreground">
                    Atualizado em: {new Date(asset.updated_at).toLocaleString("pt-BR")}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Nota sobre logo no site */}
      <Card className="border-amber-500/20 bg-amber-500/5">
        <CardContent className="p-4 flex items-start gap-3">
          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">Como funciona a troca de logo</p>
            <p>Ao fazer upload da <strong>Logo Principal</strong>, ela é armazenada no Vercel Blob e a URL é salva no banco de dados. O header do site carrega a logo dinamicamente do banco, então a mudança aparece imediatamente sem precisar de novo deploy.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
