create table public.payment_attempts(
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders,
 provider text not null,reference text unique not null,status text not null check(status in ('failed','captured','pending')),
 amount bigint not null,currency text not null,created_at timestamptz not null default now()
);
alter table public.payment_attempts enable row level security;
revoke all on public.payment_attempts from anon,authenticated;
grant select on public.payment_attempts to authenticated;
create policy own_attempts on public.payment_attempts for select to authenticated using(exists(select 1 from public.orders where id=order_id));
create function private.record_capture() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.payment_ref is null and new.payment_ref is not null then
 insert into public.payment_attempts(order_id,provider,reference,status,amount,currency)
 values(new.id,case when new.payment_ref like 'fixture-%' then 'local fixture' else 'gateway' end,new.payment_ref,'captured',(new.totals->>'total')::bigint,new.totals->>'currency');end if;
 return new;
end $$;
create trigger record_capture after update on public.orders for each row execute function private.record_capture();
create function public.fixture_decline(target uuid) returns void language plpgsql security definer set search_path='' as $$
declare purchase public.orders;
begin
 select * into strict purchase from public.orders where id=target and status='Awaiting payment' and totals->>'fixture'='true' for update;
 insert into public.payment_attempts(order_id,provider,reference,status,amount,currency)
 values(target,'local fixture','decline-'||gen_random_uuid(),'failed',(purchase.totals->>'total')::bigint,purchase.totals->>'currency');
end $$;
revoke all on function public.fixture_decline(uuid) from public,anon,authenticated;
grant execute on function public.fixture_decline(uuid) to service_role;
