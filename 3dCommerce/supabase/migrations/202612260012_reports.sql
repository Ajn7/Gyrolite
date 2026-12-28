create function public.report_rows(kind text,first_day date,until_day date,page_offset int) returns setof jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_gyrolite_admin() then raise exception 'Administrator verification required';end if;
 if kind not in ('orders','sales','payments','coupons') or until_day<=first_day or page_offset<0 then raise exception 'Invalid report';end if;
 if kind='payments' then return query select jsonb_build_object('order',p.order_id,'date',p.created_at,'reference',p.reference,'status',p.status,'amount',p.amount,'currency',p.currency)
 from public.payment_attempts p where p.created_at>=first_day::timestamp at time zone 'UTC' and p.created_at<until_day::timestamp at time zone 'UTC'
 order by p.created_at,p.id limit 250 offset page_offset;
 else return query select jsonb_build_object('order',o.id,'date',d.event_time,'status',o.status,'coupon',o.coupon,'currency',o.totals->>'currency',
 'subtotal',o.totals->'subtotal','discount',o.totals->'discount','tax',o.totals->'tax','shipping',o.totals->'shipping','total',o.totals->'total')
 from public.orders o left join public.payment_attempts p on p.order_id=o.id and p.status='captured'
 cross join lateral(select case when kind='orders' then o.created_at else p.created_at end event_time)d
 where d.event_time>=first_day::timestamp at time zone 'UTC' and d.event_time<until_day::timestamp at time zone 'UTC'
 and (kind<>'coupons' or o.coupon is not null) order by d.event_time,o.id limit 250 offset page_offset;
 end if;
end $$;
revoke all on function public.report_rows(text,date,date,int) from public,anon;
grant execute on function public.report_rows(text,date,date,int) to authenticated;
