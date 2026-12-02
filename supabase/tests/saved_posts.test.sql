-- saved_posts: 소유자 전용 접근과 같은 URL 재저장(upsert) 규칙을 실제 DB에서 확인한다.
-- 실행: supabase test db

begin;
select plan(13);

-- 테스트용 사용자 둘. profiles는 가입 트리거가 만든다.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

-- 사용자 A로 전환
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.saved_posts (user_id, url, title, author, markdown)
    values ('00000000-0000-0000-0000-00000000000a', 'https://react.dev/learn', 'Quick Start', '', '본문 1')$$,
  '로그인한 사용자는 자기 저장한 글을 만들 수 있다'
);

select is(
  (select count(*)::int from public.saved_posts), 1,
  '자기 글은 읽을 수 있다'
);

select throws_ok(
  $$insert into public.saved_posts (user_id, url, title, markdown)
    values ('00000000-0000-0000-0000-00000000000b', 'https://b.example/x', '남의 이름으로', '본문')$$,
  '42501', null,
  '다른 사용자의 이름으로는 만들 수 없다'
);

-- 같은 URL을 다시 저장하면 새 항목이 생기지 않고 내용이 바뀐다
select pg_sleep(0.05);
insert into public.saved_posts (user_id, url, title, author, markdown)
values ('00000000-0000-0000-0000-00000000000a', 'https://react.dev/learn', 'Quick Start (수정)', 'React Team', '본문 2')
on conflict (user_id, url) do update
  set title = excluded.title, author = excluded.author, markdown = excluded.markdown;

select is(
  (select count(*)::int from public.saved_posts), 1,
  '같은 URL을 다시 저장해도 항목은 하나다'
);
select is(
  (select title from public.saved_posts), 'Quick Start (수정)',
  '다시 저장하면 최신 변환 결과로 바뀐다'
);
select ok(
  (select saved_at > created_at from public.saved_posts),
  '다시 저장하면 저장한 시각이 새로워진다'
);

select throws_ok(
  $$update public.saved_posts set user_id = '00000000-0000-0000-0000-00000000000b'$$,
  '42501', null,
  '글의 주인을 다른 사용자로 바꿀 수 없다'
);

-- 사용자 B로 전환
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.saved_posts), 0,
  '다른 사용자의 글은 보이지 않는다'
);

with changed as (
  update public.saved_posts set title = '가로채기' returning 1
)
select is((select count(*)::int from changed), 0, '다른 사용자의 글은 바꿀 수 없다');

with removed as (
  delete from public.saved_posts returning 1
)
select is((select count(*)::int from removed), 0, '다른 사용자의 글은 지울 수 없다');

-- 로그인하지 않은 요청
reset role;
set local role anon;
select throws_ok(
  $$select * from public.saved_posts$$,
  '42501', null,
  '로그인하지 않은 요청은 저장한 글에 접근할 수 없다'
);

-- 사용자 A가 자기 글을 지운다
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
with removed as (
  delete from public.saved_posts returning 1
)
select is((select count(*)::int from removed), 1, '자기 글은 지울 수 있다');

-- 계정이 지워지면 글도 함께 지워진다
reset role;
insert into public.saved_posts (user_id, url, title, markdown)
values ('00000000-0000-0000-0000-00000000000b', 'https://b.example/x', 'B의 글', '본문');
delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
select is(
  (select count(*)::int from public.saved_posts), 0,
  '계정을 지우면 그 사용자의 저장한 글도 함께 지워진다'
);

select * from finish();
rollback;
