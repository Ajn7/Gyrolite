-- Synthetic commercial settings for the disposable local environment.
insert into private.settings values(true,50000,'INR',5000,1000,'LOCAL',true) on conflict do nothing;
insert into public.coupons values('STUDIO10',1000,7500,0,1000,now()-interval '1 day',now()+interval '1 year',true) on conflict do nothing;
