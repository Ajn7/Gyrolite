create table private.audit (
 id bigint generated always as identity primary key,actor uuid,resource uuid not null,action text not null,created_at timestamptz default now()
);
create function private.audit_status() returns trigger language plpgsql security definer set search_path='' as $$
begin if old.status<>new.status then insert into private.audit(actor,resource,action) values(auth.uid(),new.id,new.status);end if;return new;end $$;
create trigger audit_status after update on public.orders for each row execute function private.audit_status();
create function public.advance_order(target uuid,expected_version int,next_status text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_gyrolite_admin() then raise exception 'Administrator required';end if;
 update public.orders set status=next_status,version=version+1 where id=target and version=expected_version and
 ((status='Confirmed' and next_status='Processing') or (status='Shipped' and next_status='Delivered'));
 if not found then raise exception 'Invalid or stale status transition';end if;
 insert into public.order_history(order_id,status) values(target,next_status);
end $$;
create function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_gyrolite_admin() then raise exception 'Administrator required';end if;
 return jsonb_build_object('customers',(select count(*) from auth.users u where not exists(select 1 from private.administrator a where a.user_id=u.id)),
 'orders',(select count(*) from public.orders),'awaiting',(select count(*) from public.orders where status='Awaiting payment'),
 'paid',(select count(*) from public.orders where payment_ref is not null),'delivered',(select count(*) from public.orders where status='Delivered'),
 'failedAttempts',(select count(*) from public.payment_attempts where status='failed'),
 'grossByCurrency',(select coalesce(jsonb_object_agg(t.currency,t.gross),'{}') from (select totals->>'currency' currency,sum((totals->>'total')::bigint) gross from public.orders where payment_ref is not null group by totals->>'currency') t));
end $$;
revoke all on function public.advance_order(uuid,int,text),public.admin_overview() from public,anon;
grant execute on function public.advance_order(uuid,int,text),public.admin_overview() to authenticated;
create table private.notifications(
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders,event text not null,
 channel text not null,destination text not null,delivery text not null default 'local sink',created_at timestamptz not null default now(),
 unique(order_id,event,channel,destination)
);
