create function public.is_admin_identity() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from private.administrator where user_id=auth.uid() and enabled)
$$;
create function public.invalidate_admin_sessions() returns void language sql security definer set search_path='' as $$
update private.administrator set valid_after=now() where user_id=auth.uid() and public.is_gyrolite_admin()
$$;
revoke all on function public.is_admin_identity(),public.invalidate_admin_sessions() from public,anon;
grant execute on function public.is_admin_identity(),public.invalidate_admin_sessions() to authenticated;
