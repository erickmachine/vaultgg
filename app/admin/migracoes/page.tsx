"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, Loader2, Database, Copy, Check, ExternalLink, Info } from "lucide-react"

const MIGRATION_SQL = `-- =====================================================
-- VaultGG - Migration Completa
-- Cole no Supabase Dashboard > SQL Editor e clique Run
-- =====================================================

-- 1. Colunas de entrega automática
ALTER TABLE listings ADD COLUMN IF NOT EXISTS has_auto_delivery boolean DEFAULT false;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS auto_delivery_encrypted text DEFAULT NULL;

-- 2. Tabela de perguntas nos anúncios
CREATE TABLE IF NOT EXISTS listing_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL,
  user_id uuid NOT NULL,
  question text NOT NULL,
  answer text DEFAULT NULL,
  answered_at timestamptz DEFAULT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lq_listing ON listing_questions(listing_id);
CREATE INDEX IF NOT EXISTS idx_lq_user ON listing_questions(user_id);

ALTER TABLE listing_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lq_select_all ON listing_questions;
CREATE POLICY lq_select_all ON listing_questions FOR SELECT USING (true);

DROP POLICY IF EXISTS lq_insert_auth ON listing_questions;
CREATE POLICY lq_insert_auth ON listing_questions FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS lq_update_seller ON listing_questions;
CREATE POLICY lq_update_seller ON listing_questions FOR UPDATE
  USING (EXISTS (SELECT 1 FROM listings WHERE id = listing_id AND seller_id = auth.uid()));

-- 3. Tabela de notificações
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  message text,
  link text,
  data jsonb DEFAULT '{}',
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notif_read ON notifications(user_id, read);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notif_select_own ON notifications;
CREATE POLICY notif_select_own ON notifications FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS notif_insert_any ON notifications;
CREATE POLICY notif_insert_any ON notifications FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS notif_update_own ON notifications;
CREATE POLICY notif_update_own ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- 4. Tabela de assets do site
CREATE TABLE IF NOT EXISTS site_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  url text NOT NULL,
  blob_url text,
  label text NOT NULL,
  category text NOT NULL DEFAULT 'geral',
  updated_at timestamptz DEFAULT now(),
  updated_by uuid
);

ALTER TABLE site_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sa_select_all ON site_assets;
CREATE POLICY sa_select_all ON site_assets FOR SELECT USING (true);

DROP POLICY IF EXISTS sa_write_admin ON site_assets;
CREATE POLICY sa_write_admin ON site_assets FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

INSERT INTO site_assets (key, url, label, category) VALUES
  ('logo_principal', '/logo.png', 'Logo Principal', 'branding'),
  ('favicon', '/favicon.ico', 'Favicon', 'branding')
ON CONFLICT (key) DO NOTHING;

-- Pronto! Clique em Run e volte ao VaultGG.`

export default function MigracoesPage() {
  const [copied, setCopied] = useState(false)
  const [checking, setChecking] = useState(false)
  const [checkResults, setCheckResults] = useState<{ name: string; exists: boolean }[] | null>(null)

  async function copySQL() {
    await navigator.clipboard.writeText(MIGRATION_SQL)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function checkStatus() {
    setChecking(true)
    try {
      const res = await fetch("/api/admin/setup-migration", { method: "GET" })
      const data = await res.json()
      setCheckResults(data.checks || [])
    } catch {
      setCheckResults([])
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Migrações do Banco</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Execute as migrações para ativar os novos recursos do sistema.
        </p>
      </div>

      {/* Status Check */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="h-4 w-4 text-primary" />
            Status das Tabelas
          </CardTitle>
          <CardDescription>Verifica se as tabelas e colunas já existem no banco.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="outline" onClick={checkStatus} disabled={checking} size="sm">
            {checking ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Database className="h-4 w-4 mr-2" />}
            Verificar Status
          </Button>

          {checkResults && (
            <div className="space-y-1.5">
              {checkResults.map((r, i) => (
                <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30 border border-border/30">
                  {r.exists
                    ? <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                    : <XCircle className="h-4 w-4 text-destructive shrink-0" />
                  }
                  <span className="text-sm text-foreground flex-1">{r.name}</span>
                  <Badge variant={r.exists ? "default" : "destructive"} className="text-[10px]">
                    {r.exists ? "OK" : "Pendente"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SQL para copiar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="h-4 w-4 text-primary" />
            Executar Migration
          </CardTitle>
          <CardDescription>
            Copie o SQL abaixo e execute no Supabase Dashboard — leva menos de 1 minuto.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Instrução passo a passo */}
          <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/10 border border-primary/20">
            <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <div className="text-sm space-y-1">
              <p className="font-medium text-foreground">Como executar:</p>
              <ol className="list-decimal list-inside space-y-0.5 text-muted-foreground">
                <li>Clique em "Copiar SQL" abaixo</li>
                <li>
                  Acesse{" "}
                  <a
                    href="https://supabase.com/dashboard/project/oeohsuzsjipwgurcevcb/sql/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline inline-flex items-center gap-1"
                  >
                    Supabase SQL Editor
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
                <li>Cole o SQL e clique em "Run"</li>
                <li>Volte aqui e clique em "Verificar Status"</li>
              </ol>
            </div>
          </div>

          <Button onClick={copySQL} className="w-full">
            {copied
              ? <><Check className="h-4 w-4 mr-2" /> Copiado!</>
              : <><Copy className="h-4 w-4 mr-2" /> Copiar SQL</>
            }
          </Button>

          {/* Preview do SQL */}
          <div className="relative">
            <pre className="text-xs text-muted-foreground bg-muted/50 border border-border/40 rounded-lg p-4 overflow-auto max-h-64 font-mono leading-relaxed">
              {MIGRATION_SQL}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
