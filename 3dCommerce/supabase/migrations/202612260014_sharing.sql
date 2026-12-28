create function public.share_order_update(target uuid,kind text,channel text,operation uuid) returns void language plpgsql security definer set search_path='' as $$
declare purchase public.orders; name text;
begin
 select * into purchase from public.orders where id=target and ((owner=auth.uid() and public.is_customer()) or public.is_gyrolite_admin());
 if not found or kind not in ('dispatch','invoice') or channel not in ('email','whatsapp') then raise exception 'Sharing unavailable';end if;
 if kind='dispatch' and (not public.is_gyrolite_admin() or purchase.tracking is null) then raise exception 'Shipment unavailable';end if;
 if kind='invoice' and not exists(select 1 from private.files where order_id=target and private.files.kind='invoice') then raise exception 'Invoice is preparing';end if;
 if channel='whatsapp' and not exists(select 1 from public.profiles where owner=purchase.owner and opted_in_at is not null and withdrawn_at is null) then raise exception 'WhatsApp consent required';end if;
 name:='share/'||kind||'/'||channel||'/'||operation;
 insert into private.jobs(order_id,kind) values(target,name) on conflict do nothing;
end $$;
create function public.correct_shipment(target uuid,expected_version int,carrier text,number text,link text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_gyrolite_admin() then raise exception 'Administrator required';end if;
 if length(trim(coalesce(carrier,''))) not between 1 and 100 or length(trim(coalesce(number,''))) not between 1 and 150 or coalesce(link,'') !~ '^https://[a-zA-Z0-9.-]+(/|$)' then raise exception 'Invalid shipment';end if;
 update public.orders set courier=trim(carrier),tracking=trim(number),tracking_url=link,version=version+1 where id=target and status='Shipped' and version=expected_version;
 if not found then raise exception 'Order changed' using errcode='40001';end if;
 insert into private.audit(actor,resource,action) values(auth.uid(),target,'Shipping correction');
 insert into public.order_history(order_id,status) values(target,'Shipping details corrected');
 insert into private.jobs(order_id,kind) values(target,'correction/'||expected_version);
end $$;
revoke all on function public.correct_shipment(uuid,int,text,text,text),public.share_order_update(uuid,text,text,uuid) from public,anon;
grant execute on function public.correct_shipment(uuid,int,text,text,text),public.share_order_update(uuid,text,text,uuid) to authenticated;
