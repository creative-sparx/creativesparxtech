-- ═══════════════════════════════════════════════════════════════════
-- Creative Sparx Studio — Supabase Backend Schema
-- Run this in Supabase Dashboard → SQL Editor → New query
-- Follows Supabase & Postgres best practices:
--   • RLS enabled on every table in public schema
--   • TO anon / TO authenticated (no deprecated auth.role())
--   • Admin authorization via public.admin_users (never user_metadata)
--   • Foreign key & query indexes included
--   • Explicit GRANTs for Data API exposure
-- ═══════════════════════════════════════════════════════════════════

-- ── 1. Helper trigger for updated_at (SECURITY INVOKER) ─────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── 2. Admin Users (controls who can access /admin & manage data) ───
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('owner', 'admin', 'editor')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "Admins can read own membership" on public.admin_users;
create policy "Admins can read own membership"
  on public.admin_users for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ── 3. Leads / Inquiries (Contact Form + WhatsApp Widget) ───────────
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'contact_form'
    check (source in ('contact_form', 'whatsapp_widget', 'manual')),
  channel text not null default 'whatsapp'
    check (channel in ('whatsapp', 'email', 'call')),
  name text,
  email text,
  whatsapp text,
  company text,
  services text[] not null default '{}',
  budget text,
  message text not null,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'quoted', 'won', 'archived')),
  internal_notes text not null default '',
  page_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_status_created
  on public.leads (status, created_at desc);

create index if not exists idx_leads_created_at
  on public.leads (created_at desc);

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

alter table public.leads enable row level security;

-- Public visitors can submit leads, but CANNOT read/edit/delete others' leads
drop policy if exists "Public can submit leads" on public.leads;
create policy "Public can submit leads"
  on public.leads for insert
  to anon, authenticated
  with check (status = 'new' and char_length(message) between 1 and 5000);

drop policy if exists "Admins can view leads" on public.leads;
create policy "Admins can view leads"
  on public.leads for select
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

drop policy if exists "Admins can update leads" on public.leads;
create policy "Admins can update leads"
  on public.leads for update
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

drop policy if exists "Admins can delete leads" on public.leads;
create policy "Admins can delete leads"
  on public.leads for delete
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

-- ── 4. Portfolio Projects / Case Studies ────────────────────────────
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null check (category in ('brand', 'web', 'product')),
  tag_label text not null,
  summary text not null default '',
  client_name text,
  year text,
  services text[] not null default '{}',
  cover_url text,
  story_md text not null default '',
  sort_order integer not null default 100,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_published_order
  on public.projects (is_published, sort_order asc);

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects for select
  to anon, authenticated
  using (
    is_published = true
    or exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects"
  on public.projects for insert
  to authenticated
  with check (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
  on public.projects for update
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
  on public.projects for delete
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

-- ── 5. Project Media / Gallery Items ────────────────────────────────
create table if not exists public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  media_url text not null,
  alt_text text not null default '',
  caption text not null default '',
  layout_hint text not null default 'full'
    check (layout_hint in ('full', 'half', 'triptych', 'mosaic')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_project_media_project_order
  on public.project_media (project_id, sort_order asc);

alter table public.project_media enable row level security;

drop policy if exists "Public can read media for published projects" on public.project_media;
create policy "Public can read media for published projects"
  on public.project_media for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.is_published = true
    )
    or exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can manage project media" on public.project_media;
create policy "Admins can manage project media"
  on public.project_media for all
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

-- ── 6. Pricing Packages (NGN + USD) ─────────────────────────────────
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  group_key text not null
    check (group_key in ('brand', 'web', 'startup', 'uiux', 'social', 'maintenance')),
  name text not null unique,
  badge text,
  price_ngn numeric(12, 0),
  compare_ngn numeric(12, 0),
  price_usd numeric(10, 0),
  compare_usd numeric(10, 0),
  billing_label text not null default '/ project',
  meta text not null default '',
  deliverables text[] not null default '{}',
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_packages_group_order
  on public.packages (group_key, is_active, sort_order asc);

drop trigger if exists trg_packages_updated_at on public.packages;
create trigger trg_packages_updated_at
  before update on public.packages
  for each row execute function public.set_updated_at();

alter table public.packages enable row level security;

drop policy if exists "Public can read active packages" on public.packages;
create policy "Public can read active packages"
  on public.packages for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can insert packages" on public.packages;
create policy "Admins can insert packages"
  on public.packages for insert
  to authenticated
  with check (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

drop policy if exists "Admins can update packages" on public.packages;
create policy "Admins can update packages"
  on public.packages for update
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

drop policy if exists "Admins can delete packages" on public.packages;
create policy "Admins can delete packages"
  on public.packages for delete
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

-- ── 7. Client Testimonials ──────────────────────────────────────────
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  tag_label text not null,
  quote text not null,
  author_name text not null,
  author_role text not null,
  avatar_initials text not null,
  is_dark boolean not null default false,
  sort_order integer not null default 100,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.testimonials enable row level security;

drop policy if exists "Public can read published testimonials" on public.testimonials;
create policy "Public can read published testimonials"
  on public.testimonials for select
  to anon, authenticated
  using (
    is_published = true
    or exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can manage testimonials" on public.testimonials;
create policy "Admins can manage testimonials"
  on public.testimonials for all
  to authenticated
  using (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  ));

-- ── 8. Explicit Data API Grants ─────────────────────────────────────
grant usage on schema public to anon, authenticated;

grant insert on public.leads to anon, authenticated;
grant select, update, delete on public.leads to authenticated;

grant select on public.projects, public.project_media, public.packages, public.testimonials to anon, authenticated;
grant insert, update, delete on public.projects, public.project_media, public.packages, public.testimonials to authenticated;

grant select on public.admin_users to authenticated;

-- ── 9. Storage Bucket for Optimized Studio Media ────────────────────
insert into storage.buckets (id, name, public)
values ('studio-media', 'studio-media', true)
on conflict (id) do nothing;

drop policy if exists "Public can view studio media" on storage.objects;
create policy "Public can view studio media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'studio-media');

drop policy if exists "Admins can upload studio media" on storage.objects;
create policy "Admins can upload studio media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'studio-media'
    and exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can update studio media" on storage.objects;
create policy "Admins can update studio media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'studio-media'
    and exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'studio-media'
    and exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can delete studio media" on storage.objects;
create policy "Admins can delete studio media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'studio-media'
    and exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    )
  );

-- ── 10. Seed Data (Safe to re-run with ON CONFLICT) ─────────────────
insert into public.projects (slug, title, category, tag_label, summary, client_name, year, cover_url, sort_order, is_featured)
values
  ('misrahville', 'Misrahville', 'brand', 'Brand identity', 'Identity and monogram for a talent and professional-excellence platform.', 'Misrahville', '2026', './work/misrahville/Artboard%201345678.jpg', 1, true),
  ('kova', 'Kova', 'brand', 'Fintech · Brand identity', 'Brand strategy and visual identity for a multi-currency fintech concept.', 'Kova', '2026', './work/Kova/file_0000000086bc71f495c496a4165d1aa9.png', 2, false),
  ('learnflow', 'LearnFlow', 'web', 'Edtech · Web app', 'A Nigeria-first learning marketplace with learner, instructor and admin dashboards.', 'LearnFlow', '2026', null, 3, false),
  ('dsociopay', 'DSocioPay', 'web', 'Fintech · Product design', 'Full product design, frontend development and marketing for a fintech payment platform.', 'DSocioPay', '2026', './work/DSOCIOPAY/file_0000000015a0720c9edcc80cbbf116c8.png', 4, false),
  ('dcmt', 'DCMT', 'web', 'Institution · Website', 'Institutional website with domain setup and ongoing WordPress maintenance.', 'DCMT Polytechnic', '2026', './work/DCMT/IMG-20260713-WA0025.jpg', 5, false)
on conflict (slug) do nothing;

insert into public.packages (group_key, name, badge, price_ngn, compare_ngn, price_usd, compare_usd, billing_label, meta, sort_order)
values
  ('brand', 'Brand Starter', null, 40000, 60000, 27, 40, '/ launch offer', '2 revisions · 5–7 working days', 1),
  ('brand', 'Brand Standard', 'FULL IDENTITY', 120000, null, 80, null, '/ project', '3 revisions · 10–14 working days', 2),
  ('web', 'Website Basic', null, 120000, null, 80, null, '/ project', '2 revisions · 7–10 working days', 1),
  ('web', 'Website + Brand Kit', 'MOST POPULAR', 150000, 200000, 100, 135, '/ offer', '2 revisions · 10–14 working days', 2),
  ('web', 'Business Website', null, 320000, null, 215, null, '/ project', '3 revisions · 3–4 weeks', 3),
  ('web', 'Online Store', null, 500000, null, 335, null, 'From', 'Quoted after brief · 4–8 weeks', 4),
  ('startup', 'Startup Launch', null, 350000, null, 235, null, '/ project', '3 revisions · 3–4 weeks', 1),
  ('startup', 'Startup MVP', 'FULL MVP', 900000, null, 600, null, 'From', '50% deposit · 6–10 weeks', 2),
  ('startup', 'Startup Partner', null, 150000, null, 100, null, '/ month', 'Minimum 3 months', 3)
on conflict (name) do nothing;

-- ── 11. Make yourself an admin (Run AFTER creating your Auth user) ──
-- 1. Supabase Dashboard → Authentication → Users → Add user (email + password)
-- 2. Run this with your email:
--
-- insert into public.admin_users (user_id, email, role)
-- select id, email, 'owner' from auth.users where email = 'johnotolotrin@gmail.com'
-- on conflict (user_id) do nothing;
