-- Enable pgcrypto for UUID generation (safe if already enabled)
create extension if not exists pgcrypto;

-- Demo links: unique link acts as lightweight login
create table if not exists public.demo_links (
  token text primary key,
  claim_id text not null,
  email text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  notes text
);

-- Conversations table for voice/chat sessions
create table if not exists public.conversations (
  id text primary key,
  claim_id text not null,
  device_id text,
  agent_id text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'active' check (status in ('active','ended')),
  link_token text references public.demo_links(token) on delete set null
);
create index if not exists idx_conversations_claim on public.conversations (claim_id);
create index if not exists idx_conversations_started on public.conversations (started_at);

-- Messages table storing user/ai messages
create table if not exists public.messages (
  id text primary key,
  conversation_id text references public.conversations(id) on delete set null,
  role text not null check (role in ('user','ai')),
  content text not null,
  claim_id text not null,
  created_at timestamptz not null default now(),
  device_id text
);
create index if not exists idx_messages_conversation on public.messages (conversation_id);
create index if not exists idx_messages_claim_created on public.messages (claim_id, created_at);

-- Enable Row Level Security
alter table public.demo_links enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- DEMO POLICIES: open access for anon role to keep frontend-only flow working
-- Note: For production, replace with token-validated Edge Functions and strict policies.
-- demo_links policies
drop policy if exists "Demo: anyone can select demo links" on public.demo_links;
create policy "Demo: anyone can select demo links" on public.demo_links
for select using (true);

-- conversations policies
drop policy if exists "Demo: anyone can select conversations" on public.conversations;
drop policy if exists "Demo: anyone can insert conversations" on public.conversations;
drop policy if exists "Demo: anyone can update conversations" on public.conversations;
create policy "Demo: anyone can select conversations" on public.conversations
for select using (true);
create policy "Demo: anyone can insert conversations" on public.conversations
for insert with check (true);
create policy "Demo: anyone can update conversations" on public.conversations
for update using (true) with check (true);

-- messages policies
drop policy if exists "Demo: anyone can select messages" on public.messages;
drop policy if exists "Demo: anyone can insert messages" on public.messages;
create policy "Demo: anyone can select messages" on public.messages
for select using (true);
create policy "Demo: anyone can insert messages" on public.messages
for insert with check (true);
