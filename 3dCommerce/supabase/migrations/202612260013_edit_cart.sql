create function public.replace_cart_revision(line_id uuid,expected_revision uuid,design jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare current_line public.cart_lines;source text;latest_version int;revision public.revisions;
begin
 if not public.is_customer() then raise exception 'Verified customer required';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select * into current_line from public.cart_lines where id=line_id and owner=auth.uid() for update;
 if not found or current_line.revision_id is distinct from expected_revision then raise exception 'Cart line changed. Reopen it from your account.' using errcode='40001';end if;
 source:='cart-'||line_id;
 select max(version) into latest_version from public.revisions where owner=auth.uid() and source_id=source;
 revision:=public.save_design_revision((design-'revision')||jsonb_build_object('id',source),coalesce(latest_version,0));
 perform public.change_cart(line_id,revision.id,current_line.quantity);
 return revision.id;
end $$;
revoke all on function public.replace_cart_revision(uuid,uuid,jsonb) from public,anon;
grant execute on function public.replace_cart_revision(uuid,uuid,jsonb) to authenticated;
