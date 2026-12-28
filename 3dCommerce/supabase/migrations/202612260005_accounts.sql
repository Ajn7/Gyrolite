create table public.profiles (
 owner uuid primary key references auth.users, display_name text not null check(length(display_name) between 1 and 120),
 whatsapp text, opted_in_at timestamptz, withdrawn_at timestamptz
);
create table public.addresses (
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users,
 label text not null check(length(label) between 1 and 80), address text not null check(length(address) between 5 and 1000),
 is_default boolean not null default false
);
create unique index default_address on public.addresses(owner) where is_default;
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
revoke all on public.profiles,public.addresses from anon,authenticated;
grant select on public.profiles,public.addresses to authenticated;
create policy own_profile on public.profiles for select to authenticated using(owner=auth.uid() and public.is_customer());
create policy own_addresses on public.addresses for select to authenticated using(owner=auth.uid() and public.is_customer());
create function public.save_profile(display_name text,whatsapp text,consent boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_customer() then raise exception 'Customer required'; end if;
 if consent and coalesce(whatsapp,'') !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'Enter an international phone number'; end if;
 insert into public.profiles values(auth.uid(),trim(display_name),nullif(trim(whatsapp),''),case when consent then now() end,case when not consent then now() end)
 on conflict(owner) do update set display_name=excluded.display_name,whatsapp=excluded.whatsapp,opted_in_at=excluded.opted_in_at,withdrawn_at=excluded.withdrawn_at;
end $$;
create function public.save_address(target uuid,label text,address text,make_default boolean,remove boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_customer() then raise exception 'Customer required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if remove then delete from public.addresses where id=target and owner=auth.uid(); return; end if;
 if make_default then update public.addresses set is_default=false where owner=auth.uid() and is_default; end if;
 if target is null then insert into public.addresses(owner,label,address,is_default) values(auth.uid(),label,address,make_default);
 else update public.addresses a set label=save_address.label,address=save_address.address,is_default=make_default where a.id=target and owner=auth.uid();
 if not found then raise exception 'Address unavailable'; end if;end if;
end $$;
create function public.manage_coupon(code text,bps int,cap int,minimum int,capacity int,starts_at timestamptz,ends_at timestamptz,enabled boolean,fixed int default null,customer_limit int default null) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_gyrolite_admin() then raise exception 'Administrator required'; end if;
 if length(trim(code)) not between 1 and 40 or ends_at<=starts_at or minimum<0 then raise exception 'Invalid coupon'; end if;
 insert into public.coupons values(upper(trim(code)),case when fixed is null then bps else 0 end,cap,minimum,capacity,starts_at,ends_at,enabled,fixed,customer_limit)
 on conflict on constraint coupons_pkey do update set percent_bps=excluded.percent_bps,cap=excluded.cap,minimum=excluded.minimum,
 fixed_amount=excluded.fixed_amount,per_customer=excluded.per_customer,capacity=excluded.capacity,starts_at=excluded.starts_at,ends_at=excluded.ends_at,enabled=excluded.enabled;
end $$;
revoke all on function public.save_profile(text,text,boolean),public.save_address(uuid,text,text,boolean,boolean),public.manage_coupon(text,int,int,int,int,timestamptz,timestamptz,boolean,int,int) from public,anon;
grant execute on function public.save_profile(text,text,boolean),public.save_address(uuid,text,text,boolean,boolean),public.manage_coupon(text,int,int,int,int,timestamptz,timestamptz,boolean,int,int) to authenticated;
