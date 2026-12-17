create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  selling_price_centavos integer not null
    check (selling_price_centavos between 0 and 10000000),
  capital_centavos integer check (capital_centavos >= 0),
  quantity integer check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((capital_centavos is null) = (quantity is null))
);

alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert (name, selling_price_centavos)
  on public.products to anon, authenticated;
grant update (name, selling_price_centavos, deleted_at)
  on public.products to anon, authenticated;

create policy "read" on public.products
  for select using (true);
create policy "add" on public.products
  for insert with check (deleted_at is null);
create policy "edit active" on public.products
  for update using (deleted_at is null) with check (true);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();