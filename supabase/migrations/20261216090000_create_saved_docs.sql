-- 저장한 글: 변환 결과의 스냅샷. 한 사용자에게 원문 주소마다 한 건이고, 본인만 읽고 지운다.
create table public.saved_docs (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  title text not null,
  author text not null default '',
  domain text not null,
  markdown text not null,
  saved_at timestamptz not null default now(),
  primary key (id),
  unique (user_id, url)
);

-- 목록은 본인 글을 저장 시각 최신순으로 읽는다.
create index saved_docs_user_id_saved_at_idx on public.saved_docs (user_id, saved_at desc);

alter table public.saved_docs enable row level security;

-- 비로그인(anon)에는 아무것도 주지 않는다.
-- 사용자는 내용 열만 쓰고, user_id와 saved_at은 DB가 정한다.
revoke all on public.saved_docs from anon, authenticated;
grant select, delete on public.saved_docs to authenticated;
grant insert (url, title, author, domain, markdown) on public.saved_docs to authenticated;
grant update (title, author, domain, markdown) on public.saved_docs to authenticated;
grant select, insert, update, delete on public.saved_docs to service_role;

create policy "Users can view their own saved docs"
on public.saved_docs for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can save their own docs"
on public.saved_docs for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own saved docs"
on public.saved_docs for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own saved docs"
on public.saved_docs for delete
to authenticated
using ((select auth.uid()) = user_id);

-- 다시 저장하면 저장 시각을 새로 고쳐 목록 맨 위로 올린다.
create function public.touch_saved_doc()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.saved_at := now();
  return new;
end;
$$;

create trigger saved_docs_touch
before update on public.saved_docs
for each row execute function public.touch_saved_doc();
