-- Conversion results a signed-in user explicitly saved. Owner-only; raw HTML is never stored.
create table public.saved_articles (
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  title text not null default '',
  author text not null default '',
  markdown text not null,
  created_at timestamptz not null default now(),
  -- One saved article per normalized URL per user. Also serves owner lookups (user_id prefix).
  constraint saved_articles_user_url_key unique (user_id, url)
);

-- The owner list is sorted by most recent save.
create index saved_articles_user_created_idx on public.saved_articles (user_id, created_at desc);

alter table public.saved_articles enable row level security;

revoke all on table public.saved_articles from anon, authenticated;
grant select, delete on table public.saved_articles to authenticated;
grant insert (url, title, author, markdown) on table public.saved_articles to authenticated;
grant all on table public.saved_articles to service_role;

create policy "Users can view their own saved articles"
  on public.saved_articles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can save articles for themselves"
  on public.saved_articles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own saved articles"
  on public.saved_articles for delete
  to authenticated
  using ((select auth.uid()) = user_id);
