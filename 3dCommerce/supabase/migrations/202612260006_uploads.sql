create table private.uploads(
 id uuid primary key default gen_random_uuid(),owner uuid not null references auth.users,mime text not null,
 size_bytes int not null,stage_key text unique not null,state text not null default 'pending',
 validated_key text,checksum text,width int,height int,created_at timestamptz not null default now(),
 lease_until timestamptz,attempts int not null default 0
);
create function public.start_upload(mime text,bytes int) returns table(id uuid,staging text) language plpgsql security definer set search_path='' as $$
declare new_id uuid:=gen_random_uuid(); key text:='incoming/'||auth.uid()||'/'||new_id;
begin
 if not public.is_customer() or mime not in ('image/jpeg','image/png','image/webp') or bytes not between 1 and 12582912 then raise exception 'Unsupported raster upload';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if (select count(*) from private.uploads where owner=auth.uid() and created_at>now()-interval '1 hour')>=30 then raise exception 'Hourly upload limit reached'; end if;
 insert into private.uploads(id,owner,mime,size_bytes,stage_key) values(new_id,auth.uid(),mime,bytes,key);
 return query select new_id,key;
end $$;
create function public.finalize_upload(target uuid) returns text language plpgsql security definer set search_path='' as $$
declare result text;
begin
 if not public.is_customer() then raise exception 'Customer required'; end if;
 update private.uploads set state=case when state='pending' then 'queued' else state end
 where owner=auth.uid() and id=target returning state into result;return result;
end $$;
revoke all on function public.start_upload(text,int),public.finalize_upload(uuid) from public,anon;
grant execute on function public.start_upload(text,int),public.finalize_upload(uuid) to authenticated;
