-- saved_posts: 사용자가 저장 버튼으로 남긴 변환 결과(저장한 글). 소유자 전용 접근.

create table public.saved_posts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  url text not null,
  title text not null,
  author text not null default '',
  markdown text not null,
  created_at timestamptz not null default now(),
  saved_at timestamptz not null default now(),
  -- 한 사용자의 같은 URL은 저장한 글 하나로 합친다.
  unique (user_id, url)
);

-- 목록은 내 글을 최근에 저장한 순으로 읽는다.
create index saved_posts_user_id_saved_at_idx
  on public.saved_posts (user_id, saved_at desc);

alter table public.saved_posts enable row level security;

-- 접근 없음에서 시작해 앱이 쓰는 만큼만 연다.
-- upsert는 충돌 시 넘긴 열을 모두 update하므로 user_id와 url도 update를 열어 둔다.
-- 글의 주인이 바뀌는 일은 아래 update 정책의 with check가 막는다.
revoke all on public.saved_posts from anon, authenticated;
grant select, insert, delete on public.saved_posts to authenticated;
grant update (user_id, url, title, author, markdown) on public.saved_posts to authenticated;
grant select, insert, update, delete on public.saved_posts to service_role;

create policy "Users can view their own saved posts"
on public.saved_posts for select
to authenticated
using ( (select auth.uid()) = user_id );

create policy "Users can save posts as themselves"
on public.saved_posts for insert
to authenticated
with check ( (select auth.uid()) = user_id );

create policy "Users can update their own saved posts"
on public.saved_posts for update
to authenticated
using ( (select auth.uid()) = user_id )
with check ( (select auth.uid()) = user_id );

create policy "Users can delete their own saved posts"
on public.saved_posts for delete
to authenticated
using ( (select auth.uid()) = user_id );

-- 저장한 시각은 앱이 아니라 DB가 정한다. 같은 URL을 다시 저장하면 새로워진다.
create function public.set_saved_post_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
  end if;
  new.saved_at := clock_timestamp();
  return new;
end;
$$;

create trigger saved_posts_set_timestamps
  before insert or update on public.saved_posts
  for each row execute function public.set_saved_post_timestamps();
