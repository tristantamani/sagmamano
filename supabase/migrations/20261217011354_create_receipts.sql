create table public.receipts (
  id uuid primary key,
  image_paths text[] not null
    check (cardinality(image_paths) between 1 and 3),
  status text not null default 'to_review'
    check (status in ('to_review', 'reviewed')),
  created_at timestamptz not null default now()
);

alter table public.receipts enable row level security;
revoke all on public.receipts from anon, authenticated;

create function public.submit_receipt(p_id uuid, p_image_paths text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  if p_id is null then
    raise exception 'Invalid receipt id' using errcode = '22023';
  end if;

  if p_image_paths is null
    or cardinality(p_image_paths) < 1
    or cardinality(p_image_paths) > 3 then
    raise exception 'A receipt needs 1 to 3 images' using errcode = '22023';
  end if;

  if (
    select count(distinct item)
    from unnest(p_image_paths) as image_paths(item)
  ) <> cardinality(p_image_paths) then
    raise exception 'Receipt image paths must be unique' using errcode = '22023';
  end if;

  foreach v_path in array p_image_paths loop
    if v_path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[1-3]\.jpg$' then
      raise exception 'Invalid receipt image path' using errcode = '22023';
    end if;

    if split_part(v_path, '/', 1) <> p_id::text then
      raise exception 'Receipt image path does not belong to receipt'
        using errcode = '22023';
    end if;

    if not exists (
      select 1
      from storage.objects
      where bucket_id = 'receipts' and name = v_path
    ) then
      raise exception 'Receipt image not found' using errcode = '22023';
    end if;
  end loop;

  insert into public.receipts (id, image_paths)
  values (p_id, p_image_paths)
  on conflict (id) do nothing;
end;
$$;

revoke all on function public.submit_receipt(uuid, text[])
  from public, anon, authenticated;
grant execute on function public.submit_receipt(uuid, text[])
  to anon, authenticated;

create function public.receipt_upload_allowed()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select (
    select count(*)
    from storage.objects
    where bucket_id = 'receipts'
      and created_at > now() - interval '24 hours'
  ) < 50;
$$;

revoke all on function public.receipt_upload_allowed()
  from public, anon, authenticated;
grant execute on function public.receipt_upload_allowed()
  to anon, authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values ('receipts', 'receipts', false, 1048576, array['image/jpeg']);

create policy "receipts: guests can upload" on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'receipts'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[1-3]\.jpg$'
    and metadata->>'mimetype' = 'image/jpeg'
    and public.receipt_upload_allowed()
  );
