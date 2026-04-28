"use client"

export const dynamic = 'force-dynamic'

import { useState } from "react"
import {
  BookOpen,
  Shield,
  Lock,
  FileText,
  Scale,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Clock,
  BadgeCheck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

// ─── Tipos ────────────────────────────────────────────────────────────────────
interface DocSection {
  id: string
  title: string
  summary: string
  lastUpdated: string
  mustRead: boolean
  content: string[]
}

interface DocCategory {
  id: string
  label: string
  icon: React.ElementType
  color: string
  bgColor: string
  sections: DocSection[]
}

// ─── Conteúdo dos documentos ──────────────────────────────────────────────────
const DOCUMENTS: DocCategory[] = [
  {
    id: "conduta",
    label: "Codigo de Conduta",
    icon: BadgeCheck,
    color: "text-primary",
    bgColor: "bg-primary/10 ring-primary/20",
    sections: [
      {
        id: "conduta-1",
        title: "Princípios Gerais de Conduta",
        summary: "Valores e comportamentos esperados de todos os funcionários e moderadores da VaultGG.",
        lastUpdated: "Abr 2025",
        mustRead: true,
        content: [
          "Todos os membros da equipe VaultGG devem tratar usuários, colegas e parceiros com respeito, cordialidade e profissionalismo em qualquer meio de comunicação.",
          "É proibido qualquer forma de discriminação, assedio, intimidação ou abuso de poder — seja com usuários da plataforma ou membros internos da equipe.",
          "Informações confidenciais da empresa, dados de usuários e detalhes operacionais não devem ser compartilhados externamente sem autorização formal por escrito.",
          "O uso dos sistemas internos e credenciais de acesso é estritamente pessoal e intransferível. Compartilhar senhas ou tokens de acesso é motivo de desligamento imediato.",
          "Todo funcionario tem o dever de reportar violações deste código ao gestor responsável ou via canal anonimo de denuncias sempre que identificar irregularidades.",
          "O descumprimento deste código está sujeito a advertências formais, suspensão temporária de acesso ou encerramento do contrato conforme a gravidade da infração.",
        ],
      },
      {
        id: "conduta-2",
        title: "Uso Responsável das Ferramentas de Moderação",
        summary: "Diretrizes para o uso correto dos poderes administrativos na plataforma.",
        lastUpdated: "Mar 2025",
        mustRead: true,
        content: [
          "As ferramentas administrativas (bans, verificações, crédito de pontos, acesso a dados) devem ser usadas exclusivamente para fins operacionais legítimos.",
          "É terminantemente proibido beneficiar contas proprias, de familiares ou amigos por meio de poderes administrativos — incluindo creditar VGG Points, remover restrições ou aprovar verificações sem criterio.",
          "Todas as ações administrativas sao registradas em log de auditoria e revisadas periodicamente pela diretoria.",
          "Moderadores devem documentar o motivo de ações significativas (bans, remoção de anúncios, resolução de disputas) com clareza suficiente para revisao futura.",
          "Em caso de dúvida sobre a legitimidade de uma ação, consulte um administrador senior antes de prosseguir.",
        ],
      },
    ],
  },
  {
    id: "termos",
    label: "Termos de Uso",
    icon: FileText,
    color: "text-blue-400",
    bgColor: "bg-blue-400/10 ring-blue-400/20",
    sections: [
      {
        id: "termos-1",
        title: "Termos Gerais da Plataforma",
        summary: "Regras que regem o uso da plataforma VaultGG por compradores e vendedores.",
        lastUpdated: "Jan 2025",
        mustRead: false,
        content: [
          "A VaultGG é uma plataforma de intermediação para compra e venda de contas e itens digitais de jogos. Não somos responsaveis pelas transações em si, mas provemos o sistema de escrow como camada de segurança.",
          "Usuários menores de 18 anos precisam de autorização de responsável legal para realizar transações na plataforma.",
          "É proibido anunciar contas obtidas de forma fraudulenta, roubadas, ou que violem os termos de serviço do jogo em questão.",
          "A VaultGG reserva-se o direito de suspender ou encerrar contas que violem estes termos sem aviso prévio.",
          "Disputes iniciadas por compradores ou vendedores serao analisadas pela equipe de moderação em até 72 horas úteis.",
          "Reembolsos sao processados somente nos casos previstos na política de reembolso, e nunca após a conclusão confirmada da transação pelo comprador.",
        ],
      },
      {
        id: "termos-2",
        title: "Cláusulas de Responsabilidade",
        summary: "Limites de responsabilidade da VaultGG frente a transações e dados dos usuários.",
        lastUpdated: "Jan 2025",
        mustRead: false,
        content: [
          "A VaultGG não se responsabiliza por perdas decorrentes de ações do vendedor após a conclusão da transação, incluindo recuperação de contas pelo vendedor original.",
          "Nosso sistema de escrow protege os valores até a confirmação de entrega, mas não garante a permanência ou validade da conta no jogo após a transferência.",
          "Em casos de fraude comprovada, a VaultGG pode reter valores e encaminhar as informações as autoridades competentes.",
          "Dados pessoais sao tratados conforme nossa Política de Privacidade e a Lei Geral de Proteção de Dados (LGPD — Lei 13.709/2018).",
        ],
      },
    ],
  },
  {
    id: "privacidade",
    label: "Política de Privacidade",
    icon: Lock,
    color: "text-violet-400",
    bgColor: "bg-violet-400/10 ring-violet-400/20",
    sections: [
      {
        id: "priv-1",
        title: "Coleta e Uso de Dados Pessoais",
        summary: "Como a VaultGG coleta, armazena e utiliza os dados dos usuários — conforme a LGPD.",
        lastUpdated: "Fev 2025",
        mustRead: true,
        content: [
          "Coletamos dados necessários para cadastro (nome, e-mail, CPF para verificação), processamento de pagamentos e cumprimento de obrigações legais.",
          "Dados de transações sao armazenados por 5 anos conforme legislação fiscal brasileira.",
          "Não vendemos nem compartilhamos dados pessoais com terceiros para fins publicitários.",
          "Usuários tem direito de solicitar acesso, correção, portabilidade e exclusão de seus dados pessoais conforme previsto na LGPD.",
          "Cookies e dados de navegação sao utilizados para melhorar a experiência na plataforma e prevenir fraudes.",
          "Qualquer violação de dados (data breach) será comunicada a ANPD e aos usuários afetados em até 72 horas conforme exigido por lei.",
        ],
      },
      {
        id: "priv-2",
        title: "Acesso Interno a Dados",
        summary: "Regras para funcionários que tem acesso a dados pessoais de usuários.",
        lastUpdated: "Mar 2025",
        mustRead: true,
        content: [
          "O acesso a dados pessoais de usuários é restrito a funcionários com necessidade operacional documentada (princípio do mínimo privilegio).",
          "É proibido copiar, exportar ou armazenar dados de usuários em dispositivos pessoais ou serviços externos não autorizados.",
          "Consultas a dados sensiveis (CPF, dados financeiros, e-mails) devem ser justificadas no sistema e ficam registradas em log de auditoria.",
          "Ao encerrar o vinculo com a empresa, todos os acessos sao revogados imediatamente e o funcionario assina termo de confidencialidade pos-contrato.",
        ],
      },
    ],
  },
  {
    id: "segurança",
    label: "Segurança",
    icon: Shield,
    color: "text-emerald-400",
    bgColor: "bg-emerald-400/10 ring-emerald-400/20",
    sections: [
      {
        id: "seg-1",
        title: "Política de Senhas e Acesso",
        summary: "Requisitos de segurança para credenciais de acesso aos sistemas internos.",
        lastUpdated: "Abr 2025",
        mustRead: true,
        content: [
          "Todas as contas de funcionários devem ter autenticação de dois fatores (2FA) ativa — o acesso sem 2FA será bloqueado automaticamente.",
          "Senhas devem ter no mínimo 12 caracteres, combinando letras maiúsculas, minúsculas, números e símbolos. Não reutilize as últimas 5 senhas.",
          "Em caso de suspeita de comprometimento de conta, notifique o time de TI imediatamente e altere a senha antes de realizar qualquer outra ação.",
          "O acesso ao painel admin e permitido apenas de redes confiaveis ou via VPN corporativa aprovada.",
          "Sessoes inativas sao encerradas automaticamente após 30 minutos por segurança.",
        ],
      },
      {
        id: "seg-2",
        title: "Resposta a Incidentes de Segurança",
        summary: "Procedimentos a seguir em caso de incidentes, brechas ou suspeitas de ataque.",
        lastUpdated: "Mar 2025",
        mustRead: true,
        content: [
          "Qualquer suspeita de acesso não autorizado, phishing ou comportamento anomalo deve ser reportada IMEDIATAMENTE ao responsável tecnico.",
          "Não tente investigar um incidente por conta propria — preserve as evidencias e aguarde orientação do time de segurança.",
          "Em caso de ransomware ou perda de dados, desconecte o equipamento da rede imediatamente e notifique a equipe.",
          "Apos um incidente confirmado, será aberto um post-mortem documentado com causas, impacto e ações corretivas.",
          "Funcionarios que identificarem e reportarem vulnerabilidades de segurança poderao ser reconhecidos no programa interno de bug bounty.",
        ],
      },
    ],
  },
  {
    id: "contrato",
    label: "Cláusulas Contratuais",
    icon: Scale,
    color: "text-amber-400",
    bgColor: "bg-amber-400/10 ring-amber-400/20",
    sections: [
      {
        id: "cont-1",
        title: "Clausula de Confidencialidade (NDA)",
        summary: "Obrigações de sigilo profissional durante e após o vinculo com a VaultGG.",
        lastUpdated: "Jan 2025",
        mustRead: true,
        content: [
          "Ao ingressar na equipe, todos os funcionários e prestadores de serviço assinam um Acordo de Não Divulgação (NDA) com vigencia de 2 anos após o encerramento do vinculo.",
          "Informações cobertas pelo NDA incluem: estrategias de negocio, base de usuários, dados financeiros, código-fonte, chaves de API e parcerias comerciais.",
          "A divulgação não autorizada de informações confidenciais pode resultar em ação civil e criminal, alem de indenização por perdas e danos.",
          "O NDA não impede denuncias a autoridades competentes sobre atividades ilegais — estas sao incentivadas e protegidas por lei.",
        ],
      },
      {
        id: "cont-2",
        title: "Propriedade Intelectual",
        summary: "Todo conteúdo criado durante o vinculo e propriedade da VaultGG.",
        lastUpdated: "Jan 2025",
        mustRead: false,
        content: [
          "Todo trabalho desenvolvido no contexto do vinculo com a VaultGG (código, design, documentos, processos) e propriedade exclusiva da empresa.",
          "É proibido utilizar ferramentas, recursos ou tempo da empresa para projetos pessoais ou de terceiros.",
          "O uso da marca VaultGG, logotipos e materiais visuais em contextos pessoais requer autorização previa da diretoria de marketing.",
        ],
      },
      {
        id: "cont-3",
        title: "Política de Desligamento",
        summary: "Procedimentos e obrigações no encerramento do vinculo profissional.",
        lastUpdated: "Fev 2025",
        mustRead: false,
        content: [
          "O prazo de aviso prévio e de 30 dias, podendo ser indenizado conforme acordado entre as partes.",
          "No último dia de trabalho, o funcionario deve devolver todos os equipamentos, acessos e materiais da empresa.",
          "Todos os acessos aos sistemas internos sao revogados no momento do desligamento, independente do motivo.",
          "Dados e projetos em andamento devem ser devidamente documentados e transferidos ao gestor responsável antes da saida.",
        ],
      },
    ],
  },
  {
    id: "moderação",
    label: "Manual de Moderação",
    icon: AlertTriangle,
    color: "text-orange-400",
    bgColor: "bg-orange-400/10 ring-orange-400/20",
    sections: [
      {
        id: "mod-1",
        title: "Criterios para Ban e Suspensao",
        summary: "Quando e como aplicar restrições a contas de usuários na plataforma.",
        lastUpdated: "Abr 2025",
        mustRead: true,
        content: [
          "Bans permanentes sao reservados para: fraude comprovada, chargeback malicioso, atividade ilegal ou reincidencia grave após multiplas advertências.",
          "Suspensoes temporárias (1-30 dias) sao aplicadas para: violações de termos, disputas recorrentes, comportamento abusivo ou spam.",
          "Todo ban deve ser acompanhado de uma descrição clara e evidencias no campo de motivo — registros vagos como 'comportamento suspeito' não sao aceitos.",
          "Bans em contas com histórico de transações significativas (acima de R$ 500) requerem aprovação de administrador senior.",
          "Usuários banidos tem direito a recurso via chamado de suporte — revisoes devem ser processadas em até 48 horas úteis.",
        ],
      },
      {
        id: "mod-2",
        title: "Resolução de Disputas",
        summary: "Protocolo para analisar e resolver conflitos entre compradores e vendedores.",
        lastUpdated: "Mar 2025",
        mustRead: true,
        content: [
          "Toda disputa deve ser analisada de forma imparcial — o moderador deve solicitar evidencias de ambas as partes antes de tomar qualquer decisao.",
          "O prazo padrao para resolução de disputas e de 5 dias úteis a partir da abertura. Disputas complexas podem ser escaladas para até 10 dias.",
          "Evidencias aceitas: screenshots com data/hora visiveis, videos de gameplay, histórico de mensagens na plataforma e relatorios de login.",
          "Em casos de empate de evidencias, a decisao padrao e devolver o valor ao comprador (política pro-buyer).",
          "Disputas envolvendo valores acima de R$ 1.000 devem ser escaladas para o time juridico antes da resolução final.",
        ],
      },
    ],
  },
]

// ─── Componente de secao expansivel ──────────────────────────────────────────
function DocSection({ section, color }: { section: DocSection; color: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-accent/30 transition-colors"
      >
        <div className="mt-0.5 shrink-0">
          {open
            ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
            : <ChevronDown className="h-4 w-4 text-muted-foreground" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
            {section.mustRead && (
              <span className="shrink-0 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-red-400 ring-1 ring-red-500/20">
                Leitura obrigatoria
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{section.summary}</p>
          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground/60">
            <Clock className="h-3 w-3" />
            Atualizado em {section.lastUpdated}
          </div>
        </div>
        <Eye className={cn("h-4 w-4 shrink-0 mt-0.5", open ? color : "text-muted-foreground/40")} />
      </button>

      {open && (
        <div className="border-t border-border/50 px-4 pb-4 pt-3 space-y-3">
          {section.content.map((paragraph, i) => (
            <div key={i} className="flex gap-2.5">
              <CheckCircle2 className={cn("h-3.5 w-3.5 mt-0.5 shrink-0", color)} />
              <p className="text-sm leading-relaxed text-muted-foreground">{paragraph}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function DocumentosAdminPage() {
  const [activeCategory, setActiveCategory] = useState("conduta")

  const current = DOCUMENTS.find((d) => d.id === activeCategory)!
  const totalMustRead = DOCUMENTS.flatMap((d) => d.sections).filter((s) => s.mustRead).length

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Documentos Internos</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Normas, clausulas e políticas que regem a atuação da equipe VaultGG. Leitura obrigatoria para todos os moderadores e funcionários.
          </p>
        </div>
        <div className="shrink-0 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <div>
            <p className="text-xs font-bold text-red-400">{totalMustRead} documentos obrigatórios</p>
            <p className="text-[10px] text-muted-foreground">Leitura exigida para atuação</p>
          </div>
        </div>
      </div>

      {/* Category tabs — horizontal scroll no mobile */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {DOCUMENTS.map((doc) => {
          const Icon = doc.icon
          const isActive = activeCategory === doc.id
          return (
            <button
              key={doc.id}
              onClick={() => setActiveCategory(doc.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ring-1 transition-all",
                isActive
                  ? `${doc.bgColor} ${doc.color} ring-current`
                  : "bg-card/60 text-muted-foreground ring-border/50 hover:bg-accent/50 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{doc.label}</span>
              <span className={cn(
                "ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                isActive ? "bg-current/20 text-current" : "bg-accent text-muted-foreground"
              )}>
                {doc.sections.length}
              </span>
            </button>
          )
        })}
      </div>

      {/* Category header */}
      <div className={cn("flex items-center gap-3 rounded-xl p-4 ring-1", current.bgColor)}>
        <div className={cn("rounded-lg p-2.5 bg-background/30 ring-1", current.bgColor)}>
          <current.icon className={cn("h-5 w-5", current.color)} />
        </div>
        <div>
          <h2 className={cn("font-bold", current.color)}>{current.label}</h2>
          <p className="text-xs text-muted-foreground">
            {current.sections.length} {current.sections.length === 1 ? "secao" : "secoes"} —{" "}
            {current.sections.filter((s) => s.mustRead).length} de leitura obrigatoria
          </p>
        </div>
        <Badge
          variant="outline"
          className={cn("ml-auto border-current/30 text-xs", current.color)}
        >
          Ativo
        </Badge>
      </div>

      {/* Sections */}
      <div className="space-y-3">
        {current.sections.map((section) => (
          <DocSection key={section.id} section={section} color={current.color} />
        ))}
      </div>

      {/* Footer note */}
      <div className="rounded-xl border border-border/30 bg-accent/20 px-4 py-3 flex gap-2.5">
        <Shield className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Estes documentos sao de uso interno exclusivo da equipe VaultGG. Qualquer dúvida sobre interpretação ou aplicação das normas deve ser dirigida ao responsável de operações. A data de ultima atualização de cada secao está indicada individualmente.
        </p>
      </div>
    </div>
  )
}
