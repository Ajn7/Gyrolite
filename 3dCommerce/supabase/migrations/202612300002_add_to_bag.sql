-- Adds a design (one size) to the shopper's bag with a quantity, in one step.
-- Used when a signed-out guest bag is moved into the account after OTP login.
create function public.add_design_to_bag(design jsonb, qty integer) returns uuid
language plpgsql security definer set search_path='' as $$
declare old public.revisions; next_revision public.revisions; existing public.cart_lines;
begin
 if not public.is_customer() then raise exception 'Verified customer required'; end if;
 if qty is null or qty<1 then raise exception 'Invalid quantity'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || (design->>'id'),0));
 select * into old from public.revisions where owner=auth.uid() and source_id=design->>'id' order by version desc limit 1;
 if old.document=design then next_revision:=old;
 else next_revision:=public.save_design_revision(design,coalesce(old.version,0)); end if;
 select * into existing from public.cart_lines where owner=auth.uid() and revision_id=next_revision.id;
 perform public.change_cart(existing.id,next_revision.id,least(coalesce(existing.quantity,0)+qty,10));
 select * into existing from public.cart_lines where owner=auth.uid() and revision_id=next_revision.id;
 return existing.id;
end $$;
revoke all on function public.add_design_to_bag(jsonb,integer) from public,anon;
grant execute on function public.add_design_to_bag(jsonb,integer) to authenticated;
