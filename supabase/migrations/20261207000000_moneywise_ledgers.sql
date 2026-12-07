begin;

create table if not exists public.moneywise_ledgers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  revision uuid not null,
  snapshot text not null,
  constraint moneywise_snapshot_size check (octet_length(snapshot) between 1 and 10485760)
);

alter table public.moneywise_ledgers enable row level security;
revoke all on public.moneywise_ledgers from public, anon, authenticated;
grant select, insert, update on public.moneywise_ledgers to authenticated;

drop policy if exists "Read own ledger" on public.moneywise_ledgers;
create policy "Read own ledger" on public.moneywise_ledgers
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Create own ledger" on public.moneywise_ledgers;
create policy "Create own ledger" on public.moneywise_ledgers
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Update own ledger" on public.moneywise_ledgers;
create policy "Update own ledger" on public.moneywise_ledgers
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
