# João Barbershop — PWA de Agendamento & Gestão

Aplicativo Web Progressivo (PWA) em **Light Mode** sofisticado, totalmente responsivo para **Web Desktop (sidebar fixa)** e **Mobile / PWA instalado (drawer lateral + top bar + safe-area)**, construído com **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** e **Prisma ORM (SQLite → PostgreSQL ready)**.

## Funcionalidades

### Fluxo do Cliente
- **Início (`/`):** Hub principal com Banner Hero contrastante da **João Barbershop** (*"Imagem • Presença • Confiança"*), card do **Clube do Assinante / Planos**, seção automática de **Próximos Agendamentos** (via `localStorage`) e CTA **`+ Novo Agendamento`**.
- **Novo Agendamento (`/agendar`):** Experiência por cartões de seleção empilhados (2 colunas no Desktop com resumo fixo / 1 coluna no Mobile com barra inferior fixa):
  1. Profissional (ou *"Sem preferência — primeiro disponível"*)
  2. Serviços com **seleção múltipla** (soma automática de duração e valor)
  3. Data e Horário dinâmico (grade de 15 min calculada em tempo real)
  4. Nome e WhatsApp com preenchimento automático do Perfil
  5. Confirmação instantânea com download **`.ics`** e envio no **WhatsApp (`wa.me`)**.
- **Meus Agendamentos (`/meus-agendamentos`):** Carregamento automático pelo WhatsApp salvo, abas Próximos/Histórico e cancelamento respeitando antecedência mínima configurável.
- **Planos / Clube (`/planos`):** Vitrine responsiva dos planos mensais com adesão via WhatsApp.
- **Perfil (`/perfil`):** Salve Nome, WhatsApp e E-mail (opcional) localmente no navegador para agendar em 1 toque.

### Painel Administrativo (`/admin`)
- **Light Mode responsivo** com sidebar fixa no Desktop e tabs inferiores no Mobile.
- **Login seguro** via **PIN rápido** ou **E-mail e Senha** com sessão em cookie `HttpOnly` (JWT).
- **Dashboard & Agenda (`/admin`):** KPIs financeiros do dia e mês, filtros por data e barbeiro, alerta visual de novos agendamentos, alteração de status e 1 clique para WhatsApp/lembrete.
- **Bloqueios (`/admin/bloqueios`):** Bloqueio pontual ou dia inteiro (por barbeiro ou toda a barbearia).
- **Serviços & Planos (`/admin/servicos`):** CRUD completo de serviços e planos mensais.
- **Equipe & Horários (`/admin/barbeiros`):** Cadastro de barbeiros, expediente por dia da semana e configurações da barbearia.

## Como rodar localmente

```bash
# 1. Instalar dependências
npm install

# 2. Configurar banco SQLite e popular dados iniciais (João Barbershop)
npm run db:setup

# 3. Rodar em desenvolvimento
npm run dev
```

Acesse:
- **App do Cliente:** `http://localhost:3000`
- **Painel Admin:** `http://localhost:3000/admin`

### Credenciais iniciais do Admin (seed)
- **E-mail:** `admin@joaobarbershop.com`
- **Senha:** `admin123`
- **PIN rápido:** `1234`

> Altere `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PIN` e `AUTH_SECRET` no arquivo `.env` antes de publicar em produção.

## Migração para PostgreSQL / Supabase
1. Em `prisma/schema.prisma`, altere `provider = "sqlite"` para `provider = "postgresql"`.
2. Atualize `DATABASE_URL` no `.env` com a string de conexão do PostgreSQL/Supabase.
3. Execute `npx prisma db push && npm run db:seed`.
