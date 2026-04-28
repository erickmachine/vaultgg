"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  MessageCircle,
  Send,
  ChevronDown,
  ChevronUp,
  Lock,
  CheckCircle2,
  Clock,
  CornerDownRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"

interface QuestionUser {
  id: string
  username: string
  avatar_url: string | null
  display_name: string | null
}

interface Question {
  id: string
  question: string
  answer: string | null
  answered_at: string | null
  created_at: string
  user: QuestionUser
}

interface ListingQuestionsProps {
  listingId: string
  sellerId: string
  currentUserId?: string | null
  isLoggedIn: boolean
}

function normalizeQuestion(q: any): Question {
  return {
    ...q,
    user: Array.isArray(q.user) ? q.user[0] : q.user,
  }
}

function timeAgo(date: string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: ptBR })
}

function UserInitials(name: string) {
  return name?.slice(0, 2).toUpperCase() || "??"
}

export function ListingQuestions({
  listingId,
  sellerId,
  currentUserId,
  isLoggedIn,
}: ListingQuestionsProps) {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [questionText, setQuestionText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [answerMap, setAnswerMap] = useState<Record<string, string>>({})
  const [answeringId, setAnsweringId] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [error, setError] = useState("")

  const isSeller = currentUserId === sellerId
  const MAX_VISIBLE = 4

  useEffect(() => {
    fetch(`/api/listings/questions?listing_id=${listingId}`)
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setQuestions(data.map(normalizeQuestion))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [listingId])

  async function handleAsk() {
    if (!questionText.trim() || submitting) return
    setSubmitting(true)
    setError("")
    const text = questionText
    setQuestionText("")
    try {
      console.log("[v0] handleAsk: iniciando POST...")
      const res = await fetch("/api/listings/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_id: listingId, question: text }),
      })
      console.log("[v0] handleAsk: res.status=", res.status, "res.ok=", res.ok)

      let data: any = null
      try {
        const rawText = await res.text()
        console.log("[v0] handleAsk: rawText=", rawText.slice(0, 200))
        data = rawText ? JSON.parse(rawText) : null
      } catch (parseErr) {
        console.log("[v0] handleAsk: JSON parse error:", parseErr)
        // Resposta não é JSON — mas se status ok, a pergunta foi enviada
      }

      if (!res.ok) {
        console.log("[v0] handleAsk: not ok, error=", data?.error)
        setQuestionText(text)
        setError(data?.error || "Erro ao enviar pergunta")
        return
      }

      console.log("[v0] handleAsk: sucesso, data=", data)
      // Pergunta enviada com sucesso — adiciona na lista
      if (data && data.id) {
        setQuestions(prev => [normalizeQuestion(data), ...prev])
      } else {
        // Recarrega a lista caso o retorno seja inesperado
        console.log("[v0] handleAsk: recarregando lista...")
        fetch(`/api/listings/questions?listing_id=${listingId}`)
          .then(r => r.json())
          .then(list => { if (Array.isArray(list)) setQuestions(list.map(normalizeQuestion)) })
          .catch(() => {})
      }
    } catch (err: any) {
      console.log("[v0] handleAsk: catch error=", err?.message, err)
      setQuestionText(text)
      setError("Erro de conexão. Tente novamente.")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAnswer(questionId: string) {
    const text = answerMap[questionId]
    if (!text?.trim() || answeringId) return
    setAnsweringId(questionId)
    try {
      const res = await fetch("/api/listings/questions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: questionId, answer: text }),
      })
      const data = await res.json()
      if (res.ok) {
        setQuestions(prev =>
          prev.map(q => q.id === questionId ? normalizeQuestion(data) : q)
        )
        setAnswerMap(prev => { const n = { ...prev }; delete n[questionId]; return n })
      }
    } catch {
      // silencioso
    } finally {
      setAnsweringId(null)
    }
  }

  const visible = showAll ? questions : questions.slice(0, MAX_VISIBLE)
  const hiddenCount = questions.length - MAX_VISIBLE

  // Skeletons de loading
  if (loading) {
    return (
      <section className="mt-8 space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded bg-muted animate-pulse" />
          <div className="h-5 w-48 rounded bg-muted animate-pulse" />
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="rounded-xl border border-border/50 bg-card/50 p-4 space-y-3 animate-pulse">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-muted shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 rounded bg-muted" />
                <div className="h-4 w-full rounded bg-muted" />
                <div className="h-4 w-2/3 rounded bg-muted" />
              </div>
            </div>
          </div>
        ))}
      </section>
    )
  }

  return (
    <section id="perguntas" className="mt-8">
      {/* Header da seção */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <div className="flex items-center justify-center h-7 w-7 rounded-lg bg-primary/15 border border-primary/20">
            <MessageCircle className="h-4 w-4 text-primary" />
          </div>
          Perguntas e Respostas
          {questions.length > 0 && (
            <Badge variant="secondary" className="text-xs font-medium px-2 py-0.5">
              {questions.length}
            </Badge>
          )}
        </h2>
        {questions.filter(q => q.answer).length > 0 && (
          <span className="text-xs text-muted-foreground">
            {questions.filter(q => q.answer).length} respondida{questions.filter(q => q.answer).length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Campo para fazer pergunta */}
      {!isSeller && (
        <div className="mb-6">
          {isLoggedIn ? (
            <div className="rounded-xl border border-border/60 bg-card/40 p-4 space-y-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Faça uma pergunta
              </p>
              <Textarea
                placeholder="Tem dúvidas sobre o anúncio? Pergunte ao vendedor..."
                className="min-h-[88px] resize-none text-sm bg-background/60 border-border/50 focus:border-primary/50 placeholder:text-muted-foreground/50"
                value={questionText}
                onChange={e => setQuestionText(e.target.value)}
                maxLength={500}
                onKeyDown={e => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleAsk()
                }}
              />
              {error && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-destructive" />
                  {error}
                </p>
              )}
              <div className="flex items-center justify-between">
                <span className={cn(
                  "text-xs tabular-nums",
                  questionText.length > 450 ? "text-warning" : "text-muted-foreground"
                )}>
                  {questionText.length}/500
                </span>
                <Button
                  size="sm"
                  onClick={handleAsk}
                  disabled={submitting || !questionText.trim()}
                  className="gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? "Enviando..." : "Enviar"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 px-4 py-3.5 text-sm text-muted-foreground">
              <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-muted/50 shrink-0">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium text-foreground/80">Login necessário</p>
                <p className="text-xs mt-0.5">Faça login para enviar perguntas ao vendedor.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lista de perguntas */}
      {questions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 rounded-xl border border-dashed border-border/50 bg-muted/10 text-center gap-2">
          <MessageCircle className="h-8 w-8 text-muted-foreground/30" />
          <p className="text-sm font-medium text-muted-foreground">Nenhuma pergunta ainda</p>
          <p className="text-xs text-muted-foreground/70">
            {isSeller ? "Os compradores ainda não fizeram perguntas." : "Seja o primeiro a perguntar!"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((q, idx) => (
            <div
              key={q.id}
              className={cn(
                "rounded-xl border bg-card/50 overflow-hidden transition-colors",
                q.answer
                  ? "border-primary/20 bg-primary/[0.02]"
                  : "border-border/50"
              )}
            >
              {/* Pergunta */}
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-8 w-8 shrink-0 ring-1 ring-border/50">
                    <AvatarImage
                      src={q.user?.avatar_url || "/images/default-avatar.png"}
                      alt={q.user?.username || "Usuário"}
                    />
                    <AvatarFallback className="text-xs bg-muted">
                      {UserInitials(q.user?.display_name || q.user?.username || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-semibold text-foreground/90">
                        {q.user?.display_name || q.user?.username || "Usuário"}
                      </span>
                      <span className="text-[10px] text-muted-foreground/70">
                        {timeAgo(q.created_at)}
                      </span>
                      {!q.answer && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground/50">
                          <Clock className="h-2.5 w-2.5" />
                          Aguardando
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{q.question}</p>
                  </div>
                </div>
              </div>

              {/* Resposta do vendedor */}
              {q.answer ? (
                <div className="mx-4 mb-4 rounded-lg bg-primary/8 border border-primary/15 p-3">
                  <div className="flex items-start gap-2.5">
                    <CornerDownRight className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                        <span className="text-xs font-semibold text-primary">Vendedor</span>
                        {q.answered_at && (
                          <span className="text-[10px] text-muted-foreground/60">
                            {timeAgo(q.answered_at)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground/90 leading-relaxed">{q.answer}</p>
                    </div>
                  </div>
                </div>
              ) : isSeller ? (
                /* Campo de resposta para o vendedor */
                <div className="border-t border-border/40 bg-muted/10 p-4 space-y-3">
                  <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <CornerDownRight className="h-3.5 w-3.5" />
                    Sua resposta
                  </p>
                  <Textarea
                    placeholder="Responda a pergunta do comprador..."
                    className="min-h-[70px] resize-none text-sm bg-background/60 border-border/50 focus:border-primary/50 placeholder:text-muted-foreground/50"
                    value={answerMap[q.id] || ""}
                    onChange={e => setAnswerMap(prev => ({ ...prev, [q.id]: e.target.value }))}
                    onKeyDown={e => {
                      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleAnswer(q.id)
                    }}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground/60">Ctrl+Enter para enviar</span>
                    <Button
                      size="sm"
                      onClick={() => handleAnswer(q.id)}
                      disabled={answeringId === q.id || !answerMap[q.id]?.trim()}
                      className="gap-1.5"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {answeringId === q.id ? "Respondendo..." : "Responder"}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ))}

          {/* Ver mais / menos */}
          {questions.length > MAX_VISIBLE && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-dashed border-border/50 text-xs text-muted-foreground hover:text-foreground hover:border-border/80 hover:bg-muted/20 transition-all"
            >
              {showAll ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Mostrar menos
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Ver mais {hiddenCount} pergunta{hiddenCount !== 1 ? "s" : ""}
                </>
              )}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
