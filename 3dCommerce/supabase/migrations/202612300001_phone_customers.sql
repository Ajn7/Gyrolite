-- Customers may sign in with a mobile OTP: a confirmed phone counts like a confirmed email.
create or replace function public.is_customer() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=auth.uid()
   and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null))
 and not exists(select 1 from private.administrator where user_id=auth.uid())
$$;

-- Phone-only customers have no email: orders keep whichever contact the account has.
alter table public.orders add column contact_phone text;
alter table public.orders alter column contact_email drop not null;
alter table public.orders add constraint orders_contact_present
  check (contact_email is not null or contact_phone is not null);

create function private.fill_order_contact() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  new.contact_phone := coalesce(new.contact_phone, (select phone from auth.users where id = new.owner));
  return new;
end $$;
create trigger orders_fill_contact before insert on public.orders
  for each row execute function private.fill_order_contact();

-- Guests see prices before signing in. Only display values are exposed;
-- the authoritative total is still computed by private.calculate_quote.
create function public.storefront_price() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('unitPrice', unit_price, 'currency', currency,
    'shipping', shipping, 'taxBps', tax_bps)
  from private.settings where id
$$;
revoke all on function public.storefront_price() from public;
grant execute on function public.storefront_price() to anon, authenticated;
