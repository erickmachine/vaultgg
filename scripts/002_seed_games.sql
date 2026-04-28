-- VaultGG - Seed Games Data
-- Initial games catalog with dynamic fields configuration

INSERT INTO games (name, slug, icon_url, cover_url, fields) VALUES
(
  'Valorant',
  'valorant',
  '/games/valorant-icon.png',
  '/games/valorant-cover.jpg',
  '[
    {"name": "rank", "label": "Rank Atual", "type": "select", "required": true, "options": ["Ferro", "Bronze", "Prata", "Ouro", "Platina", "Diamante", "Ascendente", "Imortal", "Radiante"]},
    {"name": "level", "label": "Nível da Conta", "type": "number", "required": true},
    {"name": "region", "label": "Região", "type": "select", "required": true, "options": ["BR", "NA", "EU", "LATAM", "KR", "AP"]},
    {"name": "skins_count", "label": "Quantidade de Skins", "type": "number", "required": false},
    {"name": "agents_unlocked", "label": "Agentes Desbloqueados", "type": "number", "required": false},
    {"name": "has_battlepass", "label": "Possui Battle Pass", "type": "boolean", "required": false}
  ]'::jsonb
),
(
  'League of Legends',
  'league-of-legends',
  '/games/lol-icon.png',
  '/games/lol-cover.jpg',
  '[
    {"name": "rank", "label": "Elo Atual", "type": "select", "required": true, "options": ["Ferro", "Bronze", "Prata", "Ouro", "Platina", "Esmeralda", "Diamante", "Mestre", "Grão-Mestre", "Desafiante"]},
    {"name": "level", "label": "Nível da Conta", "type": "number", "required": true},
    {"name": "champions_count", "label": "Campeões Desbloqueados", "type": "number", "required": false},
    {"name": "skins_count", "label": "Quantidade de Skins", "type": "number", "required": false},
    {"name": "blue_essence", "label": "Essência Azul", "type": "number", "required": false},
    {"name": "rp_balance", "label": "Saldo de RP", "type": "number", "required": false}
  ]'::jsonb
),
(
  'Fortnite',
  'fortnite',
  '/games/fortnite-icon.png',
  '/games/fortnite-cover.jpg',
  '[
    {"name": "level", "label": "Nível da Conta", "type": "number", "required": true},
    {"name": "vbucks", "label": "V-Bucks", "type": "number", "required": false},
    {"name": "skins_count", "label": "Quantidade de Skins", "type": "number", "required": false},
    {"name": "has_stw", "label": "Possui Save The World", "type": "boolean", "required": false},
    {"name": "og_skins", "label": "Skins OG (Renegade, etc)", "type": "text", "required": false}
  ]'::jsonb
),
(
  'CS2',
  'cs2',
  '/games/cs2-icon.png',
  '/games/cs2-cover.jpg',
  '[
    {"name": "rank", "label": "Rank Premier", "type": "number", "required": true},
    {"name": "competitive_rank", "label": "Rank Competitivo", "type": "select", "required": false, "options": ["Prata", "Ouro", "AK", "Xerife", "Águia", "Supremo", "Global"]},
    {"name": "has_prime", "label": "Possui Prime", "type": "boolean", "required": true},
    {"name": "inventory_value", "label": "Valor do Inventário (R$)", "type": "number", "required": false},
    {"name": "medals", "label": "Medalhas de Serviço", "type": "number", "required": false}
  ]'::jsonb
),
(
  'Free Fire',
  'free-fire',
  '/games/freefire-icon.png',
  '/games/freefire-cover.jpg',
  '[
    {"name": "level", "label": "Nível da Conta", "type": "number", "required": true},
    {"name": "rank", "label": "Rank Atual", "type": "select", "required": true, "options": ["Bronze", "Prata", "Ouro", "Platina", "Diamante", "Mestre", "Desafiante"]},
    {"name": "diamonds", "label": "Diamantes", "type": "number", "required": false},
    {"name": "characters_count", "label": "Personagens Desbloqueados", "type": "number", "required": false},
    {"name": "skins_count", "label": "Quantidade de Skins", "type": "number", "required": false}
  ]'::jsonb
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  fields = EXCLUDED.fields;
