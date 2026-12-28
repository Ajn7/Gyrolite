create table private.gateway_orders (
 order_id uuid primary key references public.orders, provider_id text unique, state text not null default 'creating',
 created_at timestamptz not null default now()
);
create function public.reserve_provider_order(target uuid) returns text language plpgsql security definer set search_path='' as $$
declare previous private.gateway_orders;
begin
 perform 1 from public.orders where id=target and status='Awaiting payment' for update;
 if not found then raise exception 'Order unavailable';end if;
 select * into previous from private.gateway_orders where order_id=target;
 if found then return coalesce(previous.provider_id,'reconcile');end if;
 insert into private.gateway_orders(order_id) values(target);return 'create';
end $$;
create function public.bind_provider_order(target uuid,provider_ref text) returns void language plpgsql security definer set search_path='' as $$
begin update private.gateway_orders set provider_id=provider_ref,state='ready' where order_id=target and provider_id is null;
if not found then raise exception 'Provider order already bound';end if;end $$;
create function public.settle_provider_order(provider_ref text,event_key text,capture text,amount bigint,currency text) returns void language plpgsql security definer set search_path='' as $$
declare target uuid;
begin select order_id into strict target from private.gateway_orders where provider_id=provider_ref;
perform public.apply_verified_payment(target,event_key,capture,amount,currency);end $$;
revoke all on function public.reserve_provider_order(uuid),public.bind_provider_order(uuid,text),public.settle_provider_order(text,text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.reserve_provider_order(uuid),public.bind_provider_order(uuid,text),public.settle_provider_order(text,text,text,bigint,text) to service_role;
