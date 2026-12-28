create schema if not exists private;
revoke all on schema private from public;
create table private.administrator (
 singleton boolean primary key default true check(singleton),
 user_id uuid unique not null references auth.users, enabled boolean not null default true,
 valid_after timestamptz not null default '-infinity'
);
create function public.is_gyrolite_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.administrator a
 where a.user_id=auth.uid() and a.enabled and auth.jwt()->>'aal'='aal2'
 and to_timestamp((auth.jwt()->>'iat')::double precision)>a.valid_after
 and exists(select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid
 and s.user_id=a.user_id and s.created_at>a.valid_after))
$$;
create function public.is_customer() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null)
 and not exists(select 1 from private.administrator where user_id=auth.uid())
$$;

create table private.settings (
 id boolean primary key check(id), unit_price integer not null check(unit_price>0),
 currency text not null, shipping integer not null check(shipping>=0), tax_bps integer not null check(tax_bps between 0 and 10000),
 zone text not null, fixture boolean not null
);
create table public.revisions (
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users,
 source_id text not null, version integer not null, document jsonb not null,
 created_at timestamptz not null default now(), unique(owner,source_id,version)
);
create table public.cart_lines (
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users,
 revision_id uuid not null references public.revisions, quantity int not null check(quantity between 1 and 99)
);
create table public.coupons (
 code text primary key check(code=upper(trim(code))), percent_bps integer not null check(percent_bps between 0 and 10000),
 cap int not null check(cap>0), minimum int not null default 0, capacity int not null check(capacity>0),
 starts_at timestamptz not null, ends_at timestamptz not null, enabled boolean not null default true,
 fixed_amount int check(fixed_amount>0),per_customer int check(per_customer>0),
 check((percent_bps>0)<>(fixed_amount is not null))
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users,
 request_id uuid not null, request_payload jsonb not null, address text not null,
 billing_address text not null, contact_email text not null, line_details jsonb not null,
 lines jsonb not null, totals jsonb not null, coupon text references public.coupons,
 status text not null default 'Awaiting payment', version integer not null default 1,
 payment_ref text unique, invoice_number bigint unique, courier text, tracking text, tracking_url text,
 created_at timestamptz not null default now(), unique(owner,request_id)
);
create sequence private.invoice_numbers;
create table public.order_history (
 id bigint generated always as identity primary key, order_id uuid not null references public.orders,
 status text not null, created_at timestamptz not null default now()
);
create table private.events (event_id text primary key, order_id uuid not null references public.orders);
create table private.jobs (
 id bigint generated always as identity primary key, order_id uuid not null references public.orders,
 kind text not null, state text not null default 'queued', attempts integer not null default 0,
 lease_until timestamptz, unique(order_id,kind)
);
alter table public.revisions enable row level security;
alter table public.cart_lines enable row level security;
alter table public.orders enable row level security;
alter table public.order_history enable row level security;
alter table public.coupons enable row level security;
revoke all on public.revisions, public.cart_lines, public.orders, public.order_history, public.coupons from anon,authenticated;
grant select on public.revisions, public.cart_lines, public.orders, public.order_history, public.coupons to authenticated;
create policy own_revisions on public.revisions for select to authenticated using(owner=auth.uid() and public.is_customer());
create policy own_cart on public.cart_lines for select to authenticated using(owner=auth.uid() and public.is_customer());
create policy read_orders on public.orders for select to authenticated using((owner=auth.uid() and public.is_customer()) or public.is_gyrolite_admin());
create policy order_timeline on public.order_history for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id));
create policy admin_coupons on public.coupons for select to authenticated using(public.is_gyrolite_admin());

create function public.save_design_revision(design jsonb, expected_version integer) returns public.revisions
language plpgsql security definer set search_path='' as $$
declare result public.revisions; current_version int;
begin
 if not public.is_customer() then raise exception 'Verified customer required'; end if;
 if jsonb_typeof(design) is distinct from 'object' or length(coalesce(design->>'id','')) not between 1 and 100
 or design->>'productId' is distinct from 'classic-tee' or octet_length(design::text)>16000000
 or jsonb_typeof(design#>'{sides,front}') is distinct from 'object' or jsonb_typeof(design#>'{sides,back}') is distinct from 'object'
 then raise exception 'Invalid design'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || (design->>'id'),0));
 select r.version into current_version from public.revisions r where owner=auth.uid() and source_id=design->>'id' order by r.version desc limit 1;
 if coalesce(current_version,0) is distinct from expected_version then raise exception 'Stale revision' using errcode='40001'; end if;
 insert into public.revisions(owner,source_id,version,document) values(auth.uid(),design->>'id',expected_version+1,design) returning * into result;
 return result;
end $$;
create function public.change_cart(line uuid, revision uuid, qty integer) returns void
language plpgsql security definer set search_path='' as $$
declare doc jsonb;
begin
 if not public.is_customer() then raise exception 'Verified customer required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if qty is null or qty not between 0 and 99 then raise exception 'Invalid quantity'; end if;
 if qty=0 then delete from public.cart_lines where id=line and owner=auth.uid(); return; end if;
 select document into doc from public.revisions where owner=auth.uid() and id=revision;
 if doc is null or coalesce(doc->>'size','') not in ('XS','S','M','L','XL','XXL')
 or lower(coalesce(doc->>'shirtColor','')) not in ('#f4f4f5','#1c1c1e','#3f3f46','#1e2a4a','#2f4bd6','#c0392b','#1f5e3a','#d9cbb2')
 or coalesce(jsonb_array_length(doc#>'{sides,front,fabricJson,objects}'),0)+coalesce(jsonb_array_length(doc#>'{sides,back,fabricJson,objects}'),0)=0
 then raise exception 'Choose a size, a listed colour and at least one artwork layer'; end if;
 if line is null then insert into public.cart_lines(owner,revision_id,quantity) values(auth.uid(),revision,qty);
 else update public.cart_lines set quantity=qty,revision_id=revision where id=line and owner=auth.uid(); if not found then raise exception 'Cart line unavailable'; end if; end if;
end $$;
create table private.quotes(id uuid primary key default gen_random_uuid(),owner uuid not null references auth.users, payload jsonb not null,expires timestamptz not null);
create function private.calculate_quote(zone text, code text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare cfg private.settings; promo public.coupons; items jsonb; subtotal bigint; discount bigint:=0; tax bigint;
begin
 if not public.is_customer() then raise exception 'Verified customer required'; end if;
 select * into cfg from private.settings where id;
 if cfg.id is null or zone is distinct from cfg.zone then raise exception 'Destination unavailable'; end if;
 select jsonb_agg(jsonb_build_object('line',id,'revision',revision_id,'qty',quantity) order by id), sum(quantity::bigint*cfg.unit_price)
 into items,subtotal from public.cart_lines where owner=auth.uid();
 if items is null then raise exception 'Cart is empty'; end if;
 if trim(coalesce(code,''))<>'' then
 select * into promo from public.coupons c where c.code=upper(trim(calculate_quote.code)) and enabled and now()>=starts_at and now()<ends_at;
 if promo.code is null or subtotal<promo.minimum then raise exception 'Coupon unavailable'; end if;
 if (select count(*) from public.orders o where o.coupon=promo.code and o.status<>'Expired')>=promo.capacity then raise exception 'Coupon exhausted'; end if;
 if promo.per_customer is not null and (select count(*) from public.orders o where o.owner=auth.uid() and o.coupon=promo.code and o.status<>'Expired')>=promo.per_customer then raise exception 'Customer coupon limit reached';end if;
 discount:=least(promo.cap,coalesce(promo.fixed_amount,round(subtotal*promo.percent_bps/10000.0)),subtotal);
 end if;
 tax:=round((subtotal-discount)*cfg.tax_bps/10000.0);
 return jsonb_build_object('items',items,'subtotal',subtotal,'discount',discount,'tax',tax,'shipping',cfg.shipping,
 'allocations',(select jsonb_object_agg(a.line,round(discount*a.running/subtotal)-round(discount*(a.running-a.line_amount)/subtotal)) from
 (select id::text line,quantity::numeric*cfg.unit_price line_amount,sum(quantity::numeric*cfg.unit_price) over(order by id) running from public.cart_lines where owner=auth.uid()) a),
 'total',subtotal-discount+tax+cfg.shipping,'currency',cfg.currency,'unitPrice',cfg.unit_price,'coupon',promo.code,'zone',zone,'fixture',cfg.fixture);
end $$;
create function public.checkout_quote(zone text,code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare payload jsonb; receipt private.quotes;
begin
 payload:=private.calculate_quote(zone,code);
 insert into private.quotes(owner,payload,expires) values(auth.uid(),payload,now()+interval '15 minutes') returning * into receipt;
 return payload||jsonb_build_object('quoteId',receipt.id,'expires',receipt.expires);
end $$;
create function public.create_order_and_reserve_coupon(request_id uuid, quote jsonb, address text, billing text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare fresh jsonb; prior public.orders; result uuid; payload jsonb;
begin
 if not public.is_customer() then raise exception 'Verified customer required'; end if;
 if length(trim(coalesce(address,''))) not between 5 and 1000 then raise exception 'Enter a delivery address'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if billing is not null and length(trim(billing)) not between 5 and 1000 then raise exception 'Enter a billing address';end if;
 payload:=jsonb_build_object('address',address,'billing',coalesce(billing,address),'quote',quote);
 select * into prior from public.orders o where owner=auth.uid() and o.request_id=create_order_and_reserve_coupon.request_id;
 if found then if prior.request_payload<>payload then raise exception 'Request changed'; end if; return prior.id; end if;
 perform 1 from public.coupons c where c.code=quote->>'coupon' for update;
 if not exists(select 1 from private.quotes q where q.id=(quote->>'quoteId')::uuid and q.owner=auth.uid() and q.expires>now() and q.payload=quote-'quoteId'-'expires') then raise exception 'Quote expired. Review the total again'; end if;
 fresh:=private.calculate_quote(quote->>'zone',quote->>'coupon');
 if fresh is distinct from (quote-'quoteId'-'expires') then raise exception 'Cart changed. Review a fresh quote'; end if;
 if exists(select 1 from public.orders o where o.owner=auth.uid() and o.status='Awaiting payment' and o.lines=fresh->'items') then raise exception 'Resume your pending order'; end if;
 insert into public.orders(owner,request_id,request_payload,address,billing_address,contact_email,line_details,lines,totals,coupon)
 values(auth.uid(),request_id,payload,address,coalesce(billing,address),(select email from auth.users where id=auth.uid()),
 (select jsonb_agg(jsonb_build_object('line',item->>'line','revision',r.id,'name',r.document->>'name','size',r.document->>'size','colour',r.document->>'shirtColor','quantity',item->'qty') order by item->>'line')
 from jsonb_array_elements(fresh->'items') item join public.revisions r on r.id=(item->>'revision')::uuid),fresh->'items',fresh,fresh->>'coupon') returning id into result;
 insert into public.order_history(order_id,status) values(result,'Awaiting payment');
 return result;
end $$;
create function public.apply_verified_payment(target uuid, event_key text, capture text, amount bigint, currency text) returns void
language plpgsql security definer set search_path='' as $$
declare purchase public.orders;
begin
 select * into strict purchase from public.orders where id=target for update;
 if amount is distinct from (purchase.totals->>'total')::bigint or currency is distinct from purchase.totals->>'currency'
 or nullif(capture,'') is null or nullif(event_key,'') is null then raise exception 'Payment mismatch'; end if;
 if purchase.payment_ref=capture then return; end if;
 if purchase.status<>'Awaiting payment' then raise exception 'Capture requires review'; end if;
 insert into private.events values(event_key,target);
 update public.orders set status='Confirmed', payment_ref=capture,invoice_number=nextval('private.invoice_numbers'),version=version+1 where id=target;
 insert into public.order_history(order_id,status) values(target,'Confirmed');
 insert into private.jobs(order_id,kind) select target,unnest(array['invoice','artwork','confirmation']);
 delete from public.cart_lines l using jsonb_array_elements(purchase.lines) item
 where l.owner=purchase.owner and l.id=(item->>'line')::uuid and l.revision_id=(item->>'revision')::uuid and l.quantity=(item->>'qty')::int;
end $$;
create function public.dispatch_order(target uuid, expected_version int, carrier text, number text, link text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_gyrolite_admin() then raise exception 'Administrator verification required'; end if;
 if coalesce(length(trim(carrier)),0) not between 1 and 100 or coalesce(length(trim(number)),0) not between 1 and 150 or coalesce(link,'') !~ '^https://[a-zA-Z0-9.-]+(/|$)' then raise exception 'Invalid shipment'; end if;
 if not exists(select 1 from private.jobs where order_id=target and kind='artwork' and state='done') then raise exception 'Artwork is still preparing'; end if;
 update public.orders set status='Shipped',courier=carrier,tracking=number,tracking_url=link,version=version+1
 where id=target and version=expected_version and status in ('Confirmed','Processing');
 if not found then raise exception 'Order changed or unavailable'; end if;
 insert into public.order_history(order_id,status) values(target,'Shipped');
 insert into private.jobs(order_id,kind) values(target,'dispatch');
end $$;
do $$
declare signature regprocedure;
begin
 for signature in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace
 and proname=any(array['is_customer','is_gyrolite_admin','save_design_revision','change_cart','checkout_quote','create_order_and_reserve_coupon','dispatch_order','apply_verified_payment'])
 loop
 execute format('revoke all on function %s from public, anon, authenticated',signature);
 if split_part(signature::text,'(',1)='apply_verified_payment' then execute format('grant execute on function %s to service_role',signature);
 else execute format('grant execute on function %s to authenticated',signature); end if;
 end loop;
end $$;
