-- 사용자 프로필: Auth 사용자와 1:1로 묶이고, 본인만 읽고 수정한다.
create table public.profiles (
  id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);

alter table public.profiles enable row level security;

-- 필요한 권한만 준다. 비로그인(anon)에는 아무것도 주지 않는다.
-- 사용자는 display_name만 고칠 수 있고, email과 시각 열은 직접 쓸 수 없다.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

create policy "Users can view their own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- 수정할 때마다 DB가 updated_at을 갱신하고, created_at은 고정한다.
create function public.set_profile_timestamps()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_timestamps
before update on public.profiles
for each row execute function public.set_profile_timestamps();

-- 가입 시 프로필을 만든다. 이메일은 이때 한 번만 복사하고 이후 동기화하지 않는다.
-- created_at과 updated_at은 같은 문장에서 now()로 채워지므로 값이 같다.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

-- 트리거 전용 함수라서 API 역할이 직접 호출할 수 없게 막는다.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 이미 가입한 사용자의 프로필을 채운다.
insert into public.profiles (id, email)
select id, email from auth.users
where email is not null
on conflict (id) do nothing;
