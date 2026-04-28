"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ZoomIn, ZoomOut, RotateCcw, Move } from "lucide-react"
import { cn } from "@/lib/utils"

interface AvatarCropModalProps {
  open: boolean
  onClose: () => void
  onSave: (croppedBlob: Blob) => Promise<void>
}

interface DragState {
  isDragging: boolean
  startX: number
  startY: number
  offsetX: number
  offsetY: number
}

export function AvatarCropModal({ open, onClose, onSave }: AvatarCropModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [saving, setSaving] = useState(false)
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    startX: 0,
    startY: 0,
    offsetX: 0,
    offsetY: 0,
  })

  const CANVAS_SIZE = 280

  // Reset when modal opens/closes
  useEffect(() => {
    if (!open) {
      setImageSrc(null)
      setZoom(1)
      setOffsetX(0)
      setOffsetY(0)
    }
  }, [open])

  // Draw preview whenever params change
  useEffect(() => {
    if (!imageSrc || !previewCanvasRef.current) return
    const canvas = previewCanvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      imgRef.current = img
      drawPreview(ctx, img)
    }
    img.src = imageSrc
  }, [imageSrc])

  useEffect(() => {
    if (!imgRef.current || !previewCanvasRef.current) return
    const ctx = previewCanvasRef.current.getContext("2d")
    if (!ctx) return
    drawPreview(ctx, imgRef.current)
  }, [zoom, offsetX, offsetY])

  function drawPreview(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    // Clip to circle
    ctx.save()
    ctx.beginPath()
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CANVAS_SIZE / 2, 0, Math.PI * 2)
    ctx.clip()

    // Draw image scaled + offset
    const scale = (CANVAS_SIZE / Math.min(img.width, img.height)) * zoom
    const drawW = img.width * scale
    const drawH = img.height * scale
    const drawX = (CANVAS_SIZE - drawW) / 2 + offsetX
    const drawY = (CANVAS_SIZE - drawH) / 2 + offsetY

    ctx.drawImage(img, drawX, drawY, drawW, drawH)
    ctx.restore()

    // Circle border ring
    ctx.beginPath()
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 2, 0, Math.PI * 2)
    ctx.strokeStyle = "rgba(var(--primary), 0.6)"
    ctx.lineWidth = 3
    ctx.stroke()
  }

  function getCroppedBlob(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!imgRef.current || !canvasRef.current) { reject(new Error("No image")); return }
      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")
      if (!ctx) { reject(new Error("No context")); return }

      const OUTPUT_SIZE = 400
      canvas.width = OUTPUT_SIZE
      canvas.height = OUTPUT_SIZE

      ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
      ctx.save()
      ctx.beginPath()
      ctx.arc(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, 0, Math.PI * 2)
      ctx.clip()

      const img = imgRef.current
      const scaleBase = (CANVAS_SIZE / Math.min(img.width, img.height)) * zoom
      const scaleOut = (OUTPUT_SIZE / CANVAS_SIZE)
      const drawW = img.width * scaleBase * scaleOut
      const drawH = img.height * scaleBase * scaleOut
      const drawX = (OUTPUT_SIZE - drawW) / 2 + offsetX * scaleOut
      const drawY = (OUTPUT_SIZE - drawH) / 2 + offsetY * scaleOut

      ctx.drawImage(img, drawX, drawY, drawW, drawH)
      ctx.restore()

      canvas.toBlob(blob => {
        if (blob) resolve(blob)
        else reject(new Error("Failed to create blob"))
      }, "image/jpeg", 0.92)
    })
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      setImageSrc(ev.target?.result as string)
      setZoom(1)
      setOffsetX(0)
      setOffsetY(0)
    }
    reader.readAsDataURL(file)
    e.target.value = ""
  }

  // Pointer drag handlers
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragState({ isDragging: true, startX: e.clientX, startY: e.clientY, offsetX, offsetY })
  }, [offsetX, offsetY])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragState.isDragging) return
    const dx = e.clientX - dragState.startX
    const dy = e.clientY - dragState.startY
    setOffsetX(dragState.offsetX + dx)
    setOffsetY(dragState.offsetY + dy)
  }, [dragState])

  const handlePointerUp = useCallback(() => {
    setDragState(s => ({ ...s, isDragging: false }))
  }, [])

  // Wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    setZoom(z => Math.max(0.5, Math.min(4, z - e.deltaY * 0.001)))
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      const blob = await getCroppedBlob()
      await onSave(blob)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajustar Foto de Perfil</DialogTitle>
        </DialogHeader>

        {!imageSrc ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-3 h-48 rounded-xl border-2 border-dashed border-border/60 hover:border-primary/50 hover:bg-muted/30 cursor-pointer transition-all"
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Move className="h-5 w-5 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">Clique para selecionar uma foto</p>
              <p className="text-xs text-muted-foreground mt-0.5">JPG, PNG ou WebP — máximo 5MB</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Preview canvas */}
            <div className="flex flex-col items-center gap-2">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Move className="h-3 w-3" />
                Arraste para reposicionar — role o mouse para dar zoom
              </p>
              <div className="relative cursor-grab active:cursor-grabbing" style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}>
                <canvas
                  ref={previewCanvasRef}
                  width={CANVAS_SIZE}
                  height={CANVAS_SIZE}
                  className="rounded-full touch-none select-none"
                  style={{ touchAction: "none" }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onWheel={handleWheel}
                />
              </div>
            </div>

            {/* Zoom controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
                className="h-8 w-8 rounded-lg border border-border/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <div className="flex-1 relative h-1.5 bg-muted/60 rounded-full overflow-hidden">
                <input
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.01}
                  value={zoom}
                  onChange={e => setZoom(Number(e.target.value))}
                  className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
                />
                <div
                  className="h-full bg-primary rounded-full transition-none"
                  style={{ width: `${((zoom - 0.5) / 3.5) * 100}%` }}
                />
              </div>
              <button
                onClick={() => setZoom(z => Math.min(4, z + 0.1))}
                className="h-8 w-8 rounded-lg border border-border/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => { setZoom(1); setOffsetX(0); setOffsetY(0) }}
                className="h-8 w-8 rounded-lg border border-border/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
                title="Resetar"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors mx-auto block"
            >
              Trocar foto
            </button>
          </div>
        )}

        {/* Hidden file input + output canvas */}
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
        <canvas ref={canvasRef} className="hidden" />

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} disabled={!imageSrc || saving} className="gap-2">
            {saving && <Spinner className="h-3.5 w-3.5" />}
            Salvar Foto
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
