create table private.files (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders,
 kind text not null, label text not null, object_key text not null unique, sha256 text not null,
 content_type text not null, size_bytes bigint not null, unique(order_id,kind,label)
);
create function public.order_files(target uuid) returns table(id uuid,kind text,label text) language sql stable security definer set search_path='' as $$
 select f.id,f.kind,f.label from private.files f join public.orders o on o.id=f.order_id where o.id=target and
 ((o.owner=auth.uid() and public.is_customer() and f.kind='invoice') or public.is_gyrolite_admin())
$$;
create function public.resolve_order_file(file_id uuid) returns text language sql stable security definer set search_path='' as $$
 select f.object_key from private.files f join public.orders o on o.id=f.order_id where f.id=file_id and
 ((o.owner=auth.uid() and public.is_customer() and f.kind='invoice') or public.is_gyrolite_admin())
$$;
revoke all on function public.order_files(uuid),public.resolve_order_file(uuid) from public,anon;
grant execute on function public.order_files(uuid),public.resolve_order_file(uuid) to authenticated;
