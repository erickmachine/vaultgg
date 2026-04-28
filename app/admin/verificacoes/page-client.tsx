'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { notifyByEmail } from '@/lib/notify'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { FileCheck, CheckCircle, XCircle, Eye, User, Clock, Trash2, AlertTriangle } from 'lucide-react'
import { formatDistanceToNow, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface VerificationRequest {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  phone: string
  cpf: string
  document_front_url: string | null
  document_back_url: string | null
  document_status: 'pending' | 'approved' | 'rejected' | null
  document_rejection_reason: string | null
  document_reviewed_at: string | null
  created_at: string
}

export default function AdminVerificationsPage() {
  const [requests, setRequests] = useState<VerificationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectionForm, setShowRejectionForm] = useState(false)
  const [activeTab, setActiveTab] = useState('pending')
  const supabase = createClient()

  useEffect(() => {
    fetchRequests()
    // Auto-cleanup rejected documents older than 2 days
    cleanupOldRejected()
  }, [])

  async function fetchRequests() {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, phone, cpf, document_front_url, document_back_url, document_status, document_rejection_reason, document_reviewed_at, created_at')
      .not('document_front_url', 'is', null)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching verifications:', error)
    }
    
    setRequests((data as VerificationRequest[]) || [])
    setLoading(false)
  }

  async function cleanupOldRejected() {
    // Get rejected documents older than 2 days
    const twoDaysAgo = new Date()
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)
    
    const { error } = await supabase
      .from('profiles')
      .update({
        document_front_url: null,
        document_back_url: null,
        document_status: null,
        document_rejection_reason: null,
        document_reviewed_at: null
      })
      .eq('document_status', 'rejected')
      .lt('document_reviewed_at', twoDaysAgo.toISOString())
    
    if (error) {
      console.error('Error cleaning up old rejected:', error)
    }
  }

  async function handleVerification(userId: string, approve: boolean, reason?: string) {
    setProcessing(true)
    
    const updateData: Record<string, any> = { 
      document_status: approve ? 'approved' : 'rejected',
      is_verified: approve,
      document_reviewed_at: new Date().toISOString()
    }
    
    if (!approve && reason) {
      updateData.document_rejection_reason = reason
    }
    
    const { error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', userId)

    if (!error) {
      const notificationMessage = approve 
        ? 'Sua identidade foi verificada com sucesso. Agora você tem acesso a todos os recursos.' 
        : `Seus documentos foram rejeitados. Motivo: ${reason || 'Documentos ilegíveis ou inválidos'}. Por favor, envie novamente.`
      
      await supabase.from('notifications').insert({
        user_id: userId,
        type: 'verification',
        title: approve ? 'Verificação Aprovada!' : 'Verificação Rejeitada',
        message: notificationMessage,
        data: { status: approve ? 'approved' : 'rejected', reason: reason || null }
      })
      
      // Send email notification (non-blocking)
      notifyByEmail(
        approve ? 'verification_approved' : 'verification_rejected',
        userId,
        { rejectionReason: reason }
      )
      
      fetchRequests()
      setRejectionReason('')
      setShowRejectionForm(false)
    }
    
    setProcessing(false)
  }

  async function handleClearDocuments(userId: string) {
    if (!confirm('Tem certeza que deseja limpar os documentos deste usuário?')) return
    
    setProcessing(true)
    
    const { error } = await supabase
      .from('profiles')
      .update({
        document_front_url: null,
        document_back_url: null,
        document_status: null,
        document_rejection_reason: null,
        document_reviewed_at: null
      })
      .eq('id', userId)
    
    if (!error) {
      fetchRequests()
    }
    
    setProcessing(false)
  }

  const pendingRequests = requests.filter(r => r.document_status === 'pending' || !r.document_status)
  const approvedRequests = requests.filter(r => r.document_status === 'approved')
  const rejectedRequests = requests.filter(r => r.document_status === 'rejected')

  const getDaysUntilDeletion = (reviewedAt: string | null) => {
    if (!reviewedAt) return null
    const days = 2 - differenceInDays(new Date(), new Date(reviewedAt))
    return days > 0 ? days : 0
  }

  const renderRequestCard = (request: VerificationRequest, showActions: boolean = true) => {
    const statusConfig: Record<string, { label: string; color: string }> = {
      pending: { label: 'Pendente', color: 'bg-yellow-500/20 text-yellow-500' },
      approved: { label: 'Aprovado', color: 'bg-green-500/20 text-green-500' },
      rejected: { label: 'Rejeitado', color: 'bg-red-500/20 text-red-500' },
    }
    const status = statusConfig[request.document_status || 'pending'] || statusConfig.pending
    const daysLeft = request.document_status === 'rejected' ? getDaysUntilDeletion(request.document_reviewed_at) : null

    return (
      <div
        key={request.id}
        className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border border-border p-4 gap-4 hover:bg-accent/50"
      >
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-muted overflow-hidden flex items-center justify-center">
            {request.avatar_url ? (
              <img 
                src={request.avatar_url} 
                alt={request.username}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="h-6 w-6 text-muted-foreground" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-foreground">{request.display_name || request.username}</span>
              <Badge className={status.color}>{status.label}</Badge>
              {daysLeft !== null && (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  <Clock className="h-3 w-3 mr-1" />
                  Expira em {daysLeft} dia{daysLeft !== 1 ? 's' : ''}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">@{request.username}</p>
            <p className="text-xs text-muted-foreground">
              Tel: {request.phone || 'Não informado'} | CPF: {request.cpf ? `***${request.cpf.slice(-4)}` : 'Não informado'}
            </p>
            {request.document_rejection_reason && (
              <p className="text-xs text-destructive mt-1">
                Motivo: {request.document_rejection_reason}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">
            {formatDistanceToNow(new Date(request.created_at), { addSuffix: true, locale: ptBR })}
          </span>

          <Dialog onOpenChange={(open) => {
            if (!open) {
              setShowRejectionForm(false)
              setRejectionReason('')
            }
          }}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Eye className="mr-2 h-4 w-4" />
                Ver Documentos
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Documentos de @{request.username}</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-6 py-4">
                {/* User Info */}
                <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
                  <div className="h-16 w-16 rounded-full bg-muted overflow-hidden flex items-center justify-center">
                    {request.avatar_url ? (
                      <img 
                        src={request.avatar_url} 
                        alt={request.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{request.display_name || request.username}</p>
                    <p className="text-sm text-muted-foreground">@{request.username}</p>
                    <p className="text-sm text-muted-foreground">
                      Tel: {request.phone || 'N/A'} | CPF: {request.cpf || 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Rejection reason if exists */}
                {request.document_rejection_reason && (
                  <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-destructive">Motivo da Rejeição</p>
                      <p className="text-sm text-foreground">{request.document_rejection_reason}</p>
                    </div>
                  </div>
                )}
                
                {/* Documents */}
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <h4 className="font-medium text-foreground mb-3">Frente do Documento</h4>
                    {request.document_front_url ? (
                      <div className="relative rounded-lg overflow-hidden border border-border bg-muted aspect-[4/3]">
                        <img
                          src={request.document_front_url}
                          alt="Frente do documento"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-muted-foreground/25 p-8 text-center">
                        <p className="text-muted-foreground">Não enviado</p>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-foreground mb-3">Verso do Documento</h4>
                    {request.document_back_url ? (
                      <div className="relative rounded-lg overflow-hidden border border-border bg-muted aspect-[4/3]">
                        <img
                          src={request.document_back_url}
                          alt="Verso do documento"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-muted-foreground/25 p-8 text-center">
                        <p className="text-muted-foreground">Não enviado</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {showActions && (request.document_status === 'pending' || !request.document_status) && (
                  <div className="space-y-4 pt-4 border-t border-border">
                    {showRejectionForm ? (
                      <div className="space-y-3">
                        <label className="text-sm font-medium text-foreground">
                          Motivo da Rejeição <span className="text-destructive">*</span>
                        </label>
                        <textarea
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Ex: Documento ilegível, foto borrada, documento vencido..."
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-destructive"
                        />
                        <div className="flex gap-3">
                          <Button
                            onClick={() => {
                              setShowRejectionForm(false)
                              setRejectionReason('')
                            }}
                            variant="outline"
                            className="flex-1"
                          >
                            Cancelar
                          </Button>
                          <Button
                            onClick={() => handleVerification(request.id, false, rejectionReason)}
                            disabled={processing || !rejectionReason.trim()}
                            variant="destructive"
                            className="flex-1"
                          >
                            <XCircle className="mr-2 h-4 w-4" />
                            Confirmar Rejeição
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        <Button
                          onClick={() => handleVerification(request.id, true)}
                          disabled={processing}
                          className="flex-1"
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Aprovar Verificação
                        </Button>
                        <Button
                          onClick={() => setShowRejectionForm(true)}
                          disabled={processing}
                          variant="destructive"
                          className="flex-1"
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Rejeitar
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Clear documents button for rejected/approved */}
                {(request.document_status === 'approved' || request.document_status === 'rejected') && (
                  <div className="pt-4 border-t border-border">
                    <Button
                      onClick={() => handleClearDocuments(request.id)}
                      disabled={processing}
                      variant="outline"
                      className="w-full"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Limpar Documentos
                    </Button>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Verificações de Identidade</h1>
        <p className="text-muted-foreground">Analise e aprove solicitações de verificação</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pending" className="relative">
            Pendentes
            {pendingRequests.length > 0 && (
              <Badge className="ml-2 bg-yellow-500/20 text-yellow-500">{pendingRequests.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved">
            Aprovados
            {approvedRequests.length > 0 && (
              <Badge className="ml-2 bg-green-500/20 text-green-500">{approvedRequests.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejeitados
            {rejectedRequests.length > 0 && (
              <Badge className="ml-2 bg-red-500/20 text-red-500">{rejectedRequests.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-yellow-500" />
                Aguardando Análise
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center text-muted-foreground py-8">Carregando...</p>
              ) : pendingRequests.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhuma verificação pendente</p>
              ) : (
                <div className="space-y-4">
                  {pendingRequests.map((request) => renderRequestCard(request, true))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approved">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                Verificações Aprovadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center text-muted-foreground py-8">Carregando...</p>
              ) : approvedRequests.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhuma verificação aprovada</p>
              ) : (
                <div className="space-y-4">
                  {approvedRequests.map((request) => renderRequestCard(request, false))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rejected">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-red-500" />
                Verificações Rejeitadas
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Documentos rejeitados são automaticamente removidos após 2 dias
              </p>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center text-muted-foreground py-8">Carregando...</p>
              ) : rejectedRequests.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhuma verificação rejeitada</p>
              ) : (
                <div className="space-y-4">
                  {rejectedRequests.map((request) => renderRequestCard(request, false))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
