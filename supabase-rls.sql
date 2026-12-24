-- Locks the portal's tables so Supabase's public (anon) key cannot read or change them.
-- Run in the Supabase SQL editor. Safe to run more than once.
--
-- The portal connects through Prisma as the tables' owner, and owners bypass RLS.
-- No policies are added on purpose: only the portal's server should reach these tables.

begin;

do $$
declare t text;
begin
  foreach t in array array['Store','Order','OrderItem','Product','Customer','PageVisit','Review'] loop
    if to_regclass(format('public.%I', t)) is null then
      raise notice 'skipped, no such table: %', t;
      continue;
    end if;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
  end loop;
end $$;

-- "Auth RLS Initialization Plan" on public.reviews: evaluate auth.*() once per
-- query instead of once per row. Who is allowed to do what does not change.
do $$
declare
  p record;
  re constant text := 'auth\.(uid|role|jwt|email)\(\)';
  q text;
  c text;
begin
  for p in select policyname, qual, with_check from pg_policies
           where schemaname = 'public' and tablename = 'reviews' loop
    q := p.qual;
    c := p.with_check;
    if q ~ re and q !~* 'select\s+auth\.' then
      execute format('alter policy %I on public.reviews using (%s)',
                     p.policyname, regexp_replace(q, re, '(select auth.\1())', 'g'));
    end if;
    if c ~ re and c !~* 'select\s+auth\.' then
      execute format('alter policy %I on public.reviews with check (%s)',
                     p.policyname, regexp_replace(c, re, '(select auth.\1())', 'g'));
    end if;
  end loop;
end $$;

commit;

-- Result: every public table. rls_enabled should be true on all of them.
select c.relname as table_name,
       c.relrowsecurity as rls_enabled,
       has_table_privilege('anon', c.oid, 'select') as anon_has_select_grant,
       pg_get_userbyid(c.relowner) as owner
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
order by c.relrowsecurity, c.relname;
