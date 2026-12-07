-- Run this entire script in Supabase Dashboard > SQL Editor.
-- Create the admin account first in Authentication > Users (disable public signups).
-- Then copy that user's UUID into the INSERT below.

create table if not exists public.portfolio_content (
  id integer primary key check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.portfolio_content (id, data)
values (1, '{
"name":"SATYAM NISHAD",
"hero_tag":"GRAPHIC DESIGNER · VISUAL STORYTELLER",
"hero_title":"Ideas made impossible to ignore.",
"hero_intro":"I create thoughtful brand identities and visual experiences that help businesses stand out.",
"about_title":"Design with purpose.",
"about_text":"I’m Satyam Nishad, a graphic designer focused on creating clear, memorable visual stories.",
"experience":"3+",
"project_count":"50+",
"services":["Brand Identity & Logo Design","Social Media Creatives","Packaging & Print Design","Digital Ads & Campaigns"],
"skills":["Adobe Photoshop","Adobe Illustrator","AI Creative Tools"],
"email":"hello@example.com",
"contact_text":"Have an idea? Let’s talk."
}'::jsonb) on conflict (id) do nothing;

create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
-- IMPORTANT: replace UUID below with the UUID of your admin user in Authentication > Users.
-- insert into public.portfolio_admins(user_id) values ('YOUR-AUTH-USER-UUID');

create or replace function public.is_portfolio_admin()
returns boolean language sql stable security definer
set search_path = public
as $$ select exists(select 1 from public.portfolio_admins where user_id = auth.uid()); $$;

create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text default '',
  description text default '',
  image_url text not null,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Run this migration too if the table was created before multi-image projects.
alter table public.portfolio_projects add column if not exists image_urls jsonb not null default '[]'::jsonb;
update public.portfolio_projects set image_urls = jsonb_build_array(image_url) where image_urls = '[]'::jsonb and image_url is not null;

alter table public.portfolio_content enable row level security;
alter table public.portfolio_admins enable row level security;
alter table public.portfolio_projects enable row level security;
drop policy if exists "Public can read portfolio content" on public.portfolio_content;
create policy "Public can read portfolio content" on public.portfolio_content for select using (true);
drop policy if exists "Admins can update portfolio content" on public.portfolio_content;
create policy "Admins can update portfolio content" on public.portfolio_content for all to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());
drop policy if exists "Public can read published projects" on public.portfolio_projects;
create policy "Public can read published projects" on public.portfolio_projects for select using (published = true or public.is_portfolio_admin());
drop policy if exists "Admins manage projects" on public.portfolio_projects;
create policy "Admins manage projects" on public.portfolio_projects for all to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());
drop policy if exists "Admins can read admin allowlist" on public.portfolio_admins;
create policy "Admins can read admin allowlist" on public.portfolio_admins for select to authenticated using (user_id = auth.uid());

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-media','portfolio-media',true,10485760,array['image/jpeg','image/png','image/webp','image/gif','application/pdf'])
on conflict (id) do nothing;
drop policy if exists "Public reads portfolio media" on storage.objects;
create policy "Public reads portfolio media" on storage.objects for select using (bucket_id = 'portfolio-media');
drop policy if exists "Admins upload portfolio media" on storage.objects;
create policy "Admins upload portfolio media" on storage.objects for insert to authenticated with check (bucket_id = 'portfolio-media' and public.is_portfolio_admin());
drop policy if exists "Admins update portfolio media" on storage.objects;
create policy "Admins update portfolio media" on storage.objects for update to authenticated using (bucket_id = 'portfolio-media' and public.is_portfolio_admin()) with check (bucket_id = 'portfolio-media' and public.is_portfolio_admin());
drop policy if exists "Admins delete portfolio media" on storage.objects;
create policy "Admins delete portfolio media" on storage.objects for delete to authenticated using (bucket_id = 'portfolio-media' and public.is_portfolio_admin());
