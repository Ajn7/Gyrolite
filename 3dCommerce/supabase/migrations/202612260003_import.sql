create function public.import_design_to_cart(design jsonb) returns void language plpgsql security definer set search_path='' as $$
declare old public.revisions; next_revision public.revisions;
begin
 if not public.is_customer() then raise exception 'Verified customer required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || (design->>'id'),0));
 select * into old from public.revisions where owner=auth.uid() and source_id=design->>'id' order by version desc limit 1;
 if old.document=design then next_revision:=old;
 else next_revision:=public.save_design_revision(design,coalesce(old.version,0)); end if;
 if not exists(select 1 from public.cart_lines where owner=auth.uid() and revision_id=next_revision.id) then perform public.change_cart(null,next_revision.id,1); end if;
end $$;
revoke all on function public.import_design_to_cart(jsonb) from public,anon;
grant execute on function public.import_design_to_cart(jsonb) to authenticated;
