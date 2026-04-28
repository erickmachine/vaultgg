"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { createClient } from "@/lib/supabase/client"
import { 
  Loader2, AlertCircle, Upload, X, ImagePlus, Camera, 
  Check, Gamepad2, FileText, ShieldCheck, Info, 
  KeyRound, RefreshCw, Crown, AlertTriangle, Zap, Eye, EyeOff
} from "lucide-react"
import type { Game, GameField } from "@/lib/types/database"
import { cn } from "@/lib/utils"

interface CreateListingFormProps {
  games: Game[]
}

interface UploadedImage {
  url: string
  name: string
}

// Account origin types
type AccountOrigin = 'original_owner' | 'reseller' | null

// Warranty options
type WarrantyOption = '7_days' | '15_days' | '30_days' | 'lifetime' | 'none'

const warrantyOptions: { value: WarrantyOption; label: string; description: string; badge?: string }[] = [
  { value: 'lifetime', label: 'Garantia Vitalícia', description: 'Proteção permanente contra recuperação', badge: 'Recomendado' },
  { value: '30_days', label: '30 Dias', description: 'Garantia de 30 dias após a compra' },
  { value: '15_days', label: '15 Dias', description: 'Garantia de 15 dias após a compra' },
  { value: '7_days', label: '7 Dias', description: 'Garantia mínima de 7 dias' },
  { value: 'none', label: 'Sem Garantia', description: 'Venda sem garantia adicional' },
]

const steps = [
  { id: 1, title: 'Jogo', icon: Gamepad2 },
  { id: 2, title: 'Origem', icon: KeyRound },
  { id: 3, title: 'Detalhes', icon: FileText },
  { id: 4, title: 'Imagens', icon: Camera },
  { id: 5, title: 'Revisão', icon: ShieldCheck },
]

export function CreateListingForm({ games }: CreateListingFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Form state
  const [gameId, setGameId] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("")
  const [gameData, setGameData] = useState<Record<string, unknown>>({})
  const [images, setImages] = useState<UploadedImage[]>([])
  
  // New fields
  const [accountOrigin, setAccountOrigin] = useState<AccountOrigin>(null)
  const [warranty, setWarranty] = useState<WarrantyOption>('30_days')
  const [hasRecoveryData, setHasRecoveryData] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)

  // Auto delivery
  const [autoDelivery, setAutoDelivery] = useState(false)
  const [showPasswords, setShowPasswords] = useState(false)
  const [deliveryCredentials, setDeliveryCredentials] = useState({
    username: "",
    password: "",
    email: "",
    email_password: "",
    extra: "",
  })

  const selectedGame = games.find(g => g.id === gameId)
  const gameFields: GameField[] = selectedGame?.fields || []

  const updateGameData = (fieldName: string, value: unknown) => {
    setGameData(prev => ({ ...prev, [fieldName]: value }))
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    if (images.length + files.length > 5) {
      setError("Você pode adicionar no máximo 5 imagens")
      return
    }

    setUploading(true)
    setError(null)

    try {
      for (const file of Array.from(files)) {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
        if (!allowedTypes.includes(file.type)) {
          setError(`Arquivo ${file.name}: Tipo inválido. Use JPG, PNG, WebP ou GIF`)
          continue
        }

        if (file.size > 5 * 1024 * 1024) {
          setError(`Arquivo ${file.name}: Muito grande. Máximo 5MB`)
          continue
        }

        const formData = new FormData()
        formData.append('file', file)

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        const data = await response.json()
        
        if (!response.ok) {
          throw new Error(data.error || 'Erro ao fazer upload')
        }

        setImages(prev => [...prev, { url: data.url, name: file.name }])
      }
    } catch (err) {
      console.error('Upload error:', err)
      setError(err instanceof Error ? err.message : "Erro ao fazer upload das imagens")
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index))
  }

  const canProceed = (step: number): boolean => {
    switch (step) {
      case 1: return !!gameId
      case 2: return !!accountOrigin
      case 3: return title.length >= 10 && description.length >= 30 && parseFloat(price) >= 10
      case 4: return images.length >= 1
      case 5: return acceptTerms
      default: return false
    }
  }

  const nextStep = () => {
    if (canProceed(currentStep) && currentStep < 5) {
      setCurrentStep(currentStep + 1)
      setError(null)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
      setError(null)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (!acceptTerms) {
      setError("Você precisa aceitar os termos para publicar")
      setLoading(false)
      return
    }

    try {
      const supabase = createClient()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError("Você precisa estar logado para criar um anúncio")
        setLoading(false)
        return
      }

      const { data, error: insertError } = await supabase
        .from('listings')
        .insert({
          seller_id: user.id,
          game_id: gameId,
          title,
          description,
          price: parseFloat(price),
          images: images.map(img => img.url),
          game_data: {
            ...gameData,
            account_origin: accountOrigin,
            has_recovery_data: hasRecoveryData,
            warranty: warranty,
          },
          status: 'active'
        })
        .select()
        .single()

      if (insertError) {
        throw insertError
      }

      // Salva credenciais de entrega automática se ativada
      if (autoDelivery && (deliveryCredentials.username || deliveryCredentials.email)) {
        await fetch("/api/listings/auto-delivery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listing_id: data.id, credentials: deliveryCredentials }),
        })
      }

      router.push(`/anuncio/${data.id}`)
      router.refresh()
    } catch (err) {
      console.error('Submit error:', err)
      setError("Ocorreu um erro ao criar o anúncio. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  const renderField = (field: GameField) => {
    switch (field.type) {
      case 'select':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Select 
              value={String(gameData[field.name] || '')} 
              onValueChange={(value) => updateGameData(field.name, value)}
            >
              <SelectTrigger className="h-11 bg-card border-border">
                <SelectValue placeholder={`Selecione ${field.label.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )

      case 'number':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Input
              id={field.name}
              type="number"
              min="0"
              placeholder="Ex: 100"
              value={String(gameData[field.name] || '')}
              onChange={(e) => updateGameData(field.name, e.target.value ? parseInt(e.target.value) : null)}
              disabled={loading}
              className="h-11 bg-card border-border"
            />
          </div>
        )

      case 'boolean':
        return (
          <div key={field.name} className="flex items-center space-x-3 py-2">
            <Checkbox
              id={field.name}
              checked={Boolean(gameData[field.name])}
              onCheckedChange={(checked) => updateGameData(field.name, checked)}
              disabled={loading}
            />
            <Label htmlFor={field.name} className="cursor-pointer text-sm">
              {field.label}
            </Label>
          </div>
        )

      case 'text':
      default:
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Input
              id={field.name}
              placeholder={`Digite ${field.label.toLowerCase()}`}
              value={String(gameData[field.name] || '')}
              onChange={(e) => updateGameData(field.name, e.target.value)}
              disabled={loading}
              className="h-11 bg-card border-border"
            />
          </div>
        )
    }
  }

  // Calculate estimated earnings
  const priceNum = parseFloat(price) || 0
  const platformFee = priceNum * 0.05
  const estimatedEarnings = priceNum - platformFee

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <div className="relative">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon
            const isCompleted = currentStep > step.id
            const isCurrent = currentStep === step.id
            
            return (
              <div key={step.id} className="flex flex-col items-center relative z-10">
                <button
                  type="button"
                  onClick={() => {
                    if (isCompleted || (step.id < currentStep)) {
                      setCurrentStep(step.id)
                    }
                  }}
                  disabled={step.id > currentStep && !canProceed(step.id - 1)}
                  className={cn(
                    "w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300",
                    isCompleted && "bg-primary text-primary-foreground",
                    isCurrent && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                    !isCompleted && !isCurrent && "bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </button>
                <span className={cn(
                  "mt-2 text-xs font-medium hidden sm:block",
                  isCurrent ? "text-primary" : "text-muted-foreground"
                )}>
                  {step.title}
                </span>
              </div>
            )
          })}
        </div>
        {/* Progress Line */}
        <div className="absolute top-5 sm:top-6 left-0 right-0 h-0.5 bg-muted -z-0">
          <div 
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        {/* Step 1: Game Selection */}
        {currentStep === 1 && (
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gamepad2 className="h-5 w-5 text-primary" />
                Selecione o Jogo
              </CardTitle>
              <CardDescription>
                Escolha o jogo da conta que você deseja vender
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {games.map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      setGameId(game.id)
                      setGameData({})
                    }}
                    className={cn(
                      "relative p-4 rounded-xl border-2 transition-all duration-200 text-left",
                      gameId === game.id 
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20" 
                        : "border-border hover:border-primary/50 hover:bg-accent/50"
                    )}
                  >
                    {game.cover_url && (
                      <div className="w-12 h-12 rounded-lg overflow-hidden mb-3 bg-muted">
                        <Image
                          src={game.cover_url}
                          alt={game.name}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <p className="font-medium text-sm">{game.name}</p>
                    {gameId === game.id && (
                      <div className="absolute top-2 right-2">
                        <Check className="h-4 w-4 text-primary" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Account Origin */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-primary" />
                  Origem da Conta
                </CardTitle>
                <CardDescription>
                  Informe se você é o criador original da conta ou se está revendendo
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup
                  value={accountOrigin || ''}
                  onValueChange={(value) => setAccountOrigin(value as AccountOrigin)}
                  className="space-y-3"
                >
                  {/* Original Owner Option */}
                  <label
                    className={cn(
                      "flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all",
                      accountOrigin === 'original_owner'
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "border-border hover:border-primary/50 hover:bg-accent/30"
                    )}
                  >
                    <RadioGroupItem value="original_owner" className="mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Crown className="h-4 w-4 text-amber-500" />
                        <span className="font-semibold">Criador Original</span>
                        <Badge variant="secondary" className="text-xs bg-amber-500/10 text-amber-500 border-amber-500/20">
                          Mais Confiável
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Sou o criador original da conta e tenho acesso a todos os dados de recuperação 
                        (e-mail de cadastro, telefone vinculado, documentos, etc.)
                      </p>
                    </div>
                  </label>

                  {/* Reseller Option */}
                  <label
                    className={cn(
                      "flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all",
                      accountOrigin === 'reseller'
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "border-border hover:border-primary/50 hover:bg-accent/30"
                    )}
                  >
                    <RadioGroupItem value="reseller" className="mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <RefreshCw className="h-4 w-4 text-blue-500" />
                        <span className="font-semibold">Revenda</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Adquiri esta conta de terceiros e não possuo todos os dados originais de criação.
                        Tenho apenas os dados de acesso (login e senha).
                      </p>
                    </div>
                  </label>
                </RadioGroup>

                {/* Recovery Data Checkbox - Only show for original owner */}
                {accountOrigin === 'original_owner' && (
                  <div className="mt-4 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="hasRecoveryData"
                        checked={hasRecoveryData}
                        onCheckedChange={(checked) => setHasRecoveryData(checked === true)}
                      />
                      <div>
                        <Label htmlFor="hasRecoveryData" className="cursor-pointer font-medium text-emerald-600">
                          Entregarei os dados de recuperação completos
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Inclui: e-mail de cadastro, telefone vinculado, perguntas de segurança e/ou documentos usados na criação da conta.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Warning for reseller */}
                {accountOrigin === 'reseller' && (
                  <Alert className="bg-amber-500/5 border-amber-500/20">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <AlertDescription className="text-amber-700 dark:text-amber-400">
                      Contas de revenda têm maior risco de recuperação pelo dono original. 
                      Recomendamos oferecer garantia para aumentar a confiança do comprador.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Warranty Selection */}
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Garantia
                </CardTitle>
                <CardDescription>
                  Ofereça garantia contra recuperação para aumentar a confiança
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={warranty}
                  onValueChange={(value) => setWarranty(value as WarrantyOption)}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {warrantyOptions.map((option) => (
                    <label
                      key={option.value}
                      className={cn(
                        "flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all",
                        warranty === option.value
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "border-border hover:border-primary/50 hover:bg-accent/30"
                      )}
                    >
                      <RadioGroupItem value={option.value} className="mt-0.5" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{option.label}</span>
                          {option.badge && (
                            <Badge variant="secondary" className="text-xs bg-primary/10 text-primary border-primary/20">
                              {option.badge}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{option.description}</p>
                      </div>
                    </label>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 3: Details */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Informações do Anúncio
                </CardTitle>
                <CardDescription>
                  Descreva sua conta de forma atrativa para os compradores
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="title">
                    Título do Anúncio <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="title"
                    placeholder="Ex: Conta Radiante com 50+ skins raras e Battle Pass completo"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={loading}
                    className="h-12 bg-card border-border"
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      Seja claro e destaque os pontos fortes da conta
                    </p>
                    <span className={cn(
                      "text-xs",
                      title.length >= 10 ? "text-emerald-500" : "text-muted-foreground"
                    )}>
                      {title.length}/10 mín.
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">
                    Descrição Completa <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Descreva detalhadamente: skins exclusivas, rank atual, tempo de conta, itens raros, passes de batalha, etc."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={loading}
                    rows={6}
                    className="bg-card border-border resize-none"
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      Quanto mais detalhes, maior a chance de venda
                    </p>
                    <span className={cn(
                      "text-xs",
                      description.length >= 30 ? "text-emerald-500" : "text-muted-foreground"
                    )}>
                      {description.length}/30 mín.
                    </span>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="price">
                      Preço de Venda (R$) <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                        R$
                      </span>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        min="10"
                        placeholder="0,00"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        disabled={loading}
                        className="h-12 pl-10 bg-card border-border text-lg font-semibold"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Preço mínimo: R$ 10,00
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Você Receberá</Label>
                    <div className="h-12 px-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Após taxa de 5%</span>
                      <span className="text-lg font-bold text-emerald-500">
                        R$ {estimatedEarnings.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Taxa da plataforma: R$ {platformFee.toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dynamic Game Fields */}
            {selectedGame && gameFields.length > 0 && (
              <Card className="border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Gamepad2 className="h-5 w-5 text-primary" />
                    Detalhes de {selectedGame.name}
                  </CardTitle>
                  <CardDescription>
                    Informações específicas que ajudam compradores a encontrar sua conta
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {gameFields.map(renderField)}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Auto Delivery */}
            <Card className={cn(
              "border-2 transition-colors",
              autoDelivery ? "border-primary/40 bg-primary/[0.02]" : "border-border/50"
            )}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <div className={cn(
                      "p-1.5 rounded-md",
                      autoDelivery ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                    )}>
                      <Zap className="h-4 w-4" />
                    </div>
                    Entrega Automática
                    {autoDelivery && (
                      <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/20">
                        Ativado
                      </span>
                    )}
                  </CardTitle>
                  <Switch
                    checked={autoDelivery}
                    onCheckedChange={setAutoDelivery}
                    aria-label="Ativar entrega automática"
                  />
                </div>
                <CardDescription>
                  Preencha as credenciais da conta para entrega automática ao comprador após o pagamento.
                </CardDescription>
              </CardHeader>

              {autoDelivery && (
                <CardContent className="space-y-4 pt-0">
                  <div className="rounded-lg bg-amber-500/8 border border-amber-500/20 px-3 py-2.5">
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      <strong>Aviso de segurança:</strong> As credenciais ficam criptografadas e visíveis apenas para o comprador após pagamento confirmado.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="del_username" className="text-sm">
                        Login / Usuário da Conta <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="del_username"
                        placeholder="Ex: usuario@email.com ou nickname"
                        value={deliveryCredentials.username}
                        onChange={e => setDeliveryCredentials(p => ({ ...p, username: e.target.value }))}
                        className="h-11 bg-card border-border"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="del_password" className="text-sm">
                        Senha da Conta <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <Input
                          id="del_password"
                          type={showPasswords ? "text" : "password"}
                          placeholder="Senha de acesso"
                          value={deliveryCredentials.password}
                          onChange={e => setDeliveryCredentials(p => ({ ...p, password: e.target.value }))}
                          className="h-11 bg-card border-border pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords(!showPasswords)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="del_email" className="text-sm">
                        E-mail Vinculado
                      </Label>
                      <Input
                        id="del_email"
                        type="email"
                        placeholder="email@exemplo.com"
                        value={deliveryCredentials.email}
                        onChange={e => setDeliveryCredentials(p => ({ ...p, email: e.target.value }))}
                        className="h-11 bg-card border-border"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="del_email_password" className="text-sm">
                        Senha do E-mail
                      </Label>
                      <div className="relative">
                        <Input
                          id="del_email_password"
                          type={showPasswords ? "text" : "password"}
                          placeholder="Senha do e-mail vinculado"
                          value={deliveryCredentials.email_password}
                          onChange={e => setDeliveryCredentials(p => ({ ...p, email_password: e.target.value }))}
                          className="h-11 bg-card border-border pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords(!showPasswords)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="del_extra" className="text-sm">
                      Informacoes Adicionais
                    </Label>
                    <Textarea
                      id="del_extra"
                      placeholder="Ex: Codigo de autenticacao, pergunta secreta, observacoes de acesso..."
                      value={deliveryCredentials.extra}
                      onChange={e => setDeliveryCredentials(p => ({ ...p, extra: e.target.value }))}
                      rows={3}
                      className="bg-card border-border resize-none text-sm"
                    />
                  </div>
                </CardContent>
              )}
            </Card>
          </div>
        )}

        {/* Step 4: Images */}
        {currentStep === 4 && (
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-primary" />
                Imagens da Conta <span className="text-destructive">*</span>
              </CardTitle>
              <CardDescription>
                Envie até 5 fotos mostrando o inventário, rank e itens valiosos (JPG, PNG, WebP - máx 5MB)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {images.map((image, index) => (
                  <div 
                    key={index} 
                    className="relative aspect-square rounded-xl overflow-hidden border border-border bg-muted group"
                  >
                    <Image
                      src={image.url}
                      alt={image.name}
                      fill
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-2 right-2 p-1.5 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    {index === 0 && (
                      <Badge className="absolute bottom-2 left-2 text-xs">
                        Principal
                      </Badge>
                    )}
                  </div>
                ))}

                {images.length < 5 && (
                  <label 
                    className={cn(
                      "relative aspect-square rounded-xl border-2 border-dashed",
                      "flex flex-col items-center justify-center gap-2 cursor-pointer",
                      "hover:border-primary hover:bg-accent/50 transition-all",
                      uploading ? 'pointer-events-none opacity-50' : 'border-border'
                    )}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      onChange={handleFileSelect}
                      className="sr-only"
                      disabled={uploading || loading}
                    />
                    {uploading ? (
                      <Loader2 className="h-8 w-8 text-muted-foreground animate-spin" />
                    ) : (
                      <>
                        <ImagePlus className="h-8 w-8 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground text-center px-2">
                          Adicionar Foto
                        </span>
                      </>
                    )}
                  </label>
                )}
              </div>

              <Alert className="bg-blue-500/5 border-blue-500/20">
                <Info className="h-4 w-4 text-blue-500" />
                <AlertDescription className="text-blue-700 dark:text-blue-400">
                  <strong>Dica:</strong> Tire prints do inventário, rank atual e skins mais valiosas. 
                  A primeira imagem será a capa do anúncio. Fotos de qualidade aumentam as vendas!
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Review */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Revisão do Anúncio
                </CardTitle>
                <CardDescription>
                  Confira todas as informações antes de publicar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Preview Card */}
                <div className="rounded-xl border border-border overflow-hidden bg-card">
                  {images[0] && (
                    <div className="relative aspect-video">
                      <Image
                        src={images[0].url}
                        alt="Preview"
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-lg line-clamp-2">{title}</h3>
                        <p className="text-sm text-muted-foreground">{selectedGame?.name}</p>
                      </div>
                      <span className="text-xl font-bold text-primary shrink-0">
                        R$ {parseFloat(price || '0').toFixed(2)}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className={cn(
                        accountOrigin === 'original_owner' 
                          ? "border-amber-500/30 text-amber-600 bg-amber-500/10" 
                          : "border-blue-500/30 text-blue-600 bg-blue-500/10"
                      )}>
                        {accountOrigin === 'original_owner' ? 'Criador Original' : 'Revenda'}
                      </Badge>
                      {hasRecoveryData && (
                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/10">
                          Com Dados de Recuperacao
                        </Badge>
                      )}
                      {autoDelivery && (
                        <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 flex items-center gap-1">
                          <Zap className="h-3 w-3" />
                          Entrega Automatica
                        </Badge>
                      )}
                      <Badge variant="outline">
                        {warrantyOptions.find(w => w.value === warranty)?.label}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Summary Grid */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="p-4 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground mb-1">Você receberá</p>
                    <p className="text-2xl font-bold text-emerald-500">R$ {estimatedEarnings.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Após taxa de 5%</p>
                  </div>
                  <div className="p-4 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground mb-1">Imagens</p>
                    <p className="text-2xl font-bold">{images.length}</p>
                    <p className="text-xs text-muted-foreground">de 5 permitidas</p>
                  </div>
                </div>

                {/* Terms */}
                <div className="p-4 rounded-xl border border-border bg-card">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="acceptTerms"
                      checked={acceptTerms}
                      onCheckedChange={(checked) => setAcceptTerms(checked === true)}
                    />
                    <div>
                      <Label htmlFor="acceptTerms" className="cursor-pointer font-medium">
                        Confirmo que todas as informações são verdadeiras
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Declaro que sou o proprietário legítimo da conta, que os dados fornecidos são precisos 
                        e que concordo com os <a href="/termos" className="text-primary hover:underline">Termos de Uso</a> da VaultGG.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex gap-3 pt-4">
          {currentStep > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={prevStep}
              disabled={loading}
              className="flex-1 sm:flex-none"
            >
              Voltar
            </Button>
          )}
          
          {currentStep < 5 ? (
            <Button
              type="button"
              onClick={nextStep}
              disabled={!canProceed(currentStep)}
              className="flex-1"
            >
              Continuar
            </Button>
          ) : (
            <Button 
              type="submit" 
              className="flex-1" 
              disabled={loading || !acceptTerms}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Publicando...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Publicar Anúncio
                </>
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
