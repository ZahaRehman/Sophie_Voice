
-- 1) Core table: claims（一个 Case = 一个 claim）
create table if not exists public.claims (
  id text primary key,                          -- 直接使用我们对外的 claim_id（便于与现有 messages/conversations 对齐）
  title text,
  claimant_name text,
  claimant_email text,
  claimant_phone text,
  insurer_name text,
  policy_number text,
  status text not null default 'new',           -- new | in_progress | awaiting_user | quoted | closed
  source text,                                  -- email | pdf | api | manual
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.claims enable row level security;

-- Demo 开放策略（后续再收紧为 token-based）
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='claims' and policyname='Demo: anyone can select claims') then
    create policy "Demo: anyone can select claims" on public.claims for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='claims' and policyname='Demo: anyone can insert claims') then
    create policy "Demo: anyone can insert claims" on public.claims for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='claims' and policyname='Demo: anyone can update claims') then
    create policy "Demo: anyone can update claims" on public.claims for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='claims' and policyname='Demo: anyone can delete claims') then
    create policy "Demo: anyone can delete claims" on public.claims for delete using (true);
  end if;
end $$;

create index if not exists idx_claims_status on public.claims(status);

-- 2) Evidence uploaded by user or admin
create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  claim_id text not null,
  type text,
  name text,
  url text,
  uploaded_at timestamptz not null default now()
);
alter table public.evidence enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='evidence' and policyname='Demo: anyone can select evidence') then
    create policy "Demo: anyone can select evidence" on public.evidence for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='evidence' and policyname='Demo: anyone can insert evidence') then
    create policy "Demo: anyone can insert evidence" on public.evidence for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='evidence' and policyname='Demo: anyone can update evidence') then
    create policy "Demo: anyone can update evidence" on public.evidence for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='evidence' and policyname='Demo: anyone can delete evidence') then
    create policy "Demo: anyone can delete evidence" on public.evidence for delete using (true);
  end if;
end $$;

create index if not exists idx_evidence_claim_id on public.evidence(claim_id);

-- 3) Valuations (报价/估值记录)
create table if not exists public.valuations (
  id uuid primary key default gen_random_uuid(),
  claim_id text not null,
  method text,                  -- branded_sku | components | other
  inputs jsonb,
  result_amount numeric,
  currency text default 'USD',
  created_at timestamptz not null default now(),
  created_by text
);
alter table public.valuations enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='valuations' and policyname='Demo: anyone can select valuations') then
    create policy "Demo: anyone can select valuations" on public.valuations for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='valuations' and policyname='Demo: anyone can insert valuations') then
    create policy "Demo: anyone can insert valuations" on public.valuations for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='valuations' and policyname='Demo: anyone can update valuations') then
    create policy "Demo: anyone can update valuations" on public.valuations for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='valuations' and policyname='Demo: anyone can delete valuations') then
    create policy "Demo: anyone can delete valuations" on public.valuations for delete using (true);
  end if;
end $$;

create index if not exists idx_valuations_claim_id on public.valuations(claim_id);

-- 4) Reasoning steps (可解释的DAG/审计轨迹)
create table if not exists public.reasoning_steps (
  id uuid primary key default gen_random_uuid(),
  claim_id text not null,
  step_type text,       -- ingest | extract | lookup | decide | policy_evaluate | ...
  input jsonb,
  output jsonb,
  success boolean default true,
  parent_step_id uuid references public.reasoning_steps(id),
  created_at timestamptz not null default now()
);
alter table public.reasoning_steps enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='reasoning_steps' and policyname='Demo: anyone can select reasoning_steps') then
    create policy "Demo: anyone can select reasoning_steps" on public.reasoning_steps for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='reasoning_steps' and policyname='Demo: anyone can insert reasoning_steps') then
    create policy "Demo: anyone can insert reasoning_steps" on public.reasoning_steps for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='reasoning_steps' and policyname='Demo: anyone can update reasoning_steps') then
    create policy "Demo: anyone can update reasoning_steps" on public.reasoning_steps for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='reasoning_steps' and policyname='Demo: anyone can delete reasoning_steps') then
    create policy "Demo: anyone can delete reasoning_steps" on public.reasoning_steps for delete using (true);
  end if;
end $$;

create index if not exists idx_reasoning_steps_claim_id on public.reasoning_steps(claim_id);

-- 5) Admin interventions（Olivia 对话中干预/备注）
create table if not exists public.admin_interventions (
  id uuid primary key default gen_random_uuid(),
  claim_id text not null,
  message text not null,
  effect jsonb,
  created_at timestamptz not null default now()
);
alter table public.admin_interventions enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_interventions' and policyname='Demo: anyone can select admin_interventions') then
    create policy "Demo: anyone can select admin_interventions" on public.admin_interventions for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_interventions' and policyname='Demo: anyone can insert admin_interventions') then
    create policy "Demo: anyone can insert admin_interventions" on public.admin_interventions for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_interventions' and policyname='Demo: anyone can update admin_interventions') then
    create policy "Demo: anyone can update admin_interventions" on public.admin_interventions for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_interventions' and policyname='Demo: anyone can delete admin_interventions') then
    create policy "Demo: anyone can delete admin_interventions" on public.admin_interventions for delete using (true);
  end if;
end $$;

create index if not exists idx_admin_interventions_claim_id on public.admin_interventions(claim_id);

-- 6) demo_links 放开插入/更新/删除（MVP）
alter table public.demo_links enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='demo_links' and policyname='Demo: anyone can insert demo links') then
    create policy "Demo: anyone can insert demo links" on public.demo_links for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='demo_links' and policyname='Demo: anyone can update demo links') then
    create policy "Demo: anyone can update demo links" on public.demo_links for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='demo_links' and policyname='Demo: anyone can delete demo links') then
    create policy "Demo: anyone can delete demo links" on public.demo_links for delete using (true);
  end if;
end $$;

create unique index if not exists demo_links_token_unique_idx on public.demo_links(token);
create index if not exists idx_demo_links_claim_id on public.demo_links(claim_id);

-- 7) Realtime 配置：保证这些表都在 supabase_realtime publication 中
-- 并设置 REPLICA IDENTITY FULL，让 UPDATE 能拿到完整行
alter table public.messages replica identity full;
alter table public.evidence replica identity full;
alter table public.valuations replica identity full;
alter table public.reasoning_steps replica identity full;
alter table public.admin_interventions replica identity full;
alter table public.conversations replica identity full;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='evidence') then
    execute 'alter publication supabase_realtime add table public.evidence';
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='valuations') then
    execute 'alter publication supabase_realtime add table public.valuations';
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='reasoning_steps') then
    execute 'alter publication supabase_realtime add table public.reasoning_steps';
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='admin_interventions') then
    execute 'alter publication supabase_realtime add table public.admin_interventions';
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='conversations') then
    execute 'alter publication supabase_realtime add table public.conversations';
  end if;
end $$;
