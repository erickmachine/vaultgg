"use client"

export const dynamic = 'force-dynamic'

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Spinner } from "@/components/ui/spinner"
import { Input } from "@/components/ui/input"
import {
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Search,
  Shield,
  Filter,
} from "lucide-react"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { cn } from "@/lib/utils"

interface ModeratorRequest {
  id: string
  conversation_id: string
  requester_id: string
  reason: string
  status: string
  created_at: string
  resolved_at: string | null
  assigned_to: string | null
  requester?: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }
}

const FILTERS = [
  { key: "pending", label: "Pendentes", icon: AlertTriangle },
  { key: "resolved", label: "Resolvidos", icon: CheckCircle2 },
  { key: "all", label: "Todos", icon: Filter },
] as const

type FilterKey = typeof FILTERS[number]["key"]

export default function AdminChamadosPage() {
  const [requests, setRequests] = useState<ModeratorRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterKey>("pending")
  const [search, setSearch] = useState("")
  const [resolving, setResolving] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchRequests()
  }, [filter])

  async function fetchRequests() {
    setLoading(true)
    let query = supabase.from("moderator_requests").select("*").order("created_at", { ascending: false })
    if (filter === "pending") query = query.eq("status", "pending")
    else if (filter === "resolved") query = query.eq("status", "resolved")

    const { data: requestsData } = await query

    if (requestsData) {
      const requesterIds = [...new Set(requestsData.map(r => r.requester_id))]
      const { data: profiles } = await supabase
        .from("profiles").select("id, username, display_name, avatar_url").in("id", requesterIds)
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || [])
      setRequests(requestsData.map(req => ({ ...req, requester: profileMap.get(req.requester_id) })))
    }
    setLoading(false)
  }

  async function resolveRequest(requestId: string) {
    setResolving(requestId)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setResolving(null); return }

    await supabase
      .from("moderator_requests")
      .update({ status: "resolved", resolved_at: new Date().toISOString(), assigned_to: user.id })
      .eq("id", requestId)

    setResolving(null)
    fetchRequests()
  }

  const pendingCount = requests.filter(r => r.status === "pending").length

  const filtered = requests.filter(r => {
    if (!search) return true
    const name = (r.requester?.display_name || r.requester?.username || "").toLowerCase()
    return name.includes(search.toLowerCase()) || r.reason.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
              <Shield className="h-4 w-4 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Chamados de Suporte</h1>
          </div>
          <p className="text-sm text-muted-foreground ml-10">
            Gerencie pedidos de ajuda e disputas entre usuários
          </p>
        </div>

        {pendingCount > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10 border border-destructive/20 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
            <span className="text-xs font-semibold text-destructive">
              {pendingCount} {pendingCount === 1 ? "chamado pendente" : "chamados pendentes"}
            </span>
          </div>
        )}
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1.5 p-1 rounded-lg bg-muted/50 border border-border/40">
          {FILTERS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                filter === key
                  ? "bg-background text-foreground shadow-sm border border-border/60"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {key === "pending" && pendingCount > 0 && (
                <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Buscar por usuário ou motivo..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 h-9 text-xs"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner className="h-7 w-7 text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
          <div className="w-12 h-12 rounded-full bg-muted/60 flex items-center justify-center">
            <MessageSquare className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium text-foreground">Nenhum chamado</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              {filter === "pending" ? "Não ha chamados pendentes no momento." : "Nenhum chamado encontrado."}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(request => {
            const isPending = request.status === "pending"
            const name = request.requester?.display_name || request.requester?.username || "Usuário"
            const initials = name.slice(0, 2).toUpperCase()

            return (
              <div
                key={request.id}
                className={cn(
                  "rounded-xl border bg-card transition-colors",
                  isPending
                    ? "border-yellow-500/30 bg-yellow-500/[0.03]"
                    : "border-border/50"
                )}
              >
                <div className="flex items-start gap-3 p-4">
                  {/* Avatar */}
                  <Avatar className="h-10 w-10 shrink-0 ring-2 ring-border/30">
                    <AvatarImage src={request.requester?.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{initials}</AvatarFallback>
                  </Avatar>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <span className="font-semibold text-sm text-foreground">{name}</span>
                        {request.requester?.username && (
                          <span className="text-xs text-muted-foreground ml-1.5">@{request.requester.username}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(request.created_at), { addSuffix: true, locale: ptBR })}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] px-2 py-0.5 h-5",
                            isPending
                              ? "border-yellow-500/40 text-yellow-500 bg-yellow-500/10"
                              : "border-green-500/40 text-green-500 bg-green-500/10"
                          )}
                        >
                          {isPending ? (
                            <><AlertTriangle className="h-2.5 w-2.5 mr-1" />Pendente</>
                          ) : (
                            <><CheckCircle2 className="h-2.5 w-2.5 mr-1" />Resolvido</>
                          )}
                        </Badge>
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="mt-2.5 rounded-lg bg-muted/40 border border-border/30 px-3 py-2">
                      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide mb-1">Motivo</p>
                      <p className="text-sm text-foreground/80 line-clamp-2">{request.reason}</p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 mt-3 flex-wrap">
                      <Button asChild size="sm" className="h-8 text-xs gap-1.5">
                        <Link href={`/admin/chamados/${request.id}`}>
                          <MessageSquare className="h-3.5 w-3.5" />
                          Ver Conversa
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      {isPending && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1.5 border-green-500/30 text-green-500 hover:bg-green-500/10 hover:text-green-400"
                          onClick={() => resolveRequest(request.id)}
                          disabled={resolving === request.id}
                        >
                          {resolving === request.id ? (
                            <Spinner className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Marcar Resolvido
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
