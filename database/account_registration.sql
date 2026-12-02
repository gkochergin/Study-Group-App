-- Run this in Supabase SQL Editor to connect Auth signups to public."User".
-- Passwords remain in Supabase Auth; the profile table stores names only.

begin;

alter table public."User" enable row level security;

-- Keep profile names readable for the public directory without exposing IDs
-- or any legacy Password column.
revoke select on public."User" from anon, authenticated;
grant select ("Name") on public."User" to anon, authenticated;

do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = 'User'
          and column_name = 'Password'
    ) then
        execute 'revoke select ("Password") on public."User" from anon, authenticated';
    end if;
end;
$$;

drop policy if exists "Anyone can view user profiles" on public."User";
create policy "Anyone can view user profiles"
    on public."User" for select
    to anon, authenticated
    using (true);

-- A legacy Password column must allow NULL because credentials belong in Auth.
do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = 'User'
          and column_name = 'Password'
          and is_nullable = 'NO'
    ) then
        alter table public."User" alter column "Password" drop not null;
    end if;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public."User" (id, "Name")
    values (
        new.id,
        coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'User')
    );
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();

insert into public."User" (id, "Name")
select
    users.id,
    coalesce(nullif(trim(users.raw_user_meta_data ->> 'name'), ''), 'User')
from auth.users as users
on conflict (id) do nothing;

commit;
