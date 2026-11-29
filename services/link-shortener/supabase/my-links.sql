-- Private favorites. Apply once; matches the existing admin-only RLS predicate.
create table public.my_links (url text primary key check (length(url) between 1 and 4000 and url ~ '^https?://'), title text not null check (length(title) between 1 and 160), description text not null default '' check(length(description)<=500), topic text not null default 'Unsorted' check(length(topic) between 1 and 80), favicon text check(favicon is null or (length(favicon)<=65536 and favicon ~ '^data:image/(png|jpeg|gif|webp|x-icon|vnd.microsoft.icon);base64,[A-Za-z0-9+/=]+$')), short_url text check(short_url is null or short_url ~ '^https://dr[.]nimdvir[.]com/[a-z0-9][a-z0-9_-]{0,47}$'), created_at timestamptz not null default now());
alter table public.my_links enable row level security;
revoke all on public.my_links from public, anon, authenticated;
grant select,insert,update,delete on public.my_links to anon;
do $migration$ declare predicate text; begin select qual into strict predicate from pg_policies where schemaname='public' and tablename='short_links' and policyname='short links admin read'; execute format('create policy "my links admin only" on public.my_links for all to anon using (%s) with check (%s)',predicate,predicate); end $migration$;
-- When rotating the shortener admin secret, update this policy as well.
