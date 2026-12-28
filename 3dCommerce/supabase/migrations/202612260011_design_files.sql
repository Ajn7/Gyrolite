create function public.resolve_design_asset(asset uuid) returns text language sql stable security definer set search_path='' as $$
 select validated_key from private.uploads where id=asset and owner=auth.uid() and state='validated' and public.is_customer()
$$;
revoke all on function public.resolve_design_asset(uuid) from public,anon;
grant execute on function public.resolve_design_asset(uuid) to authenticated;
create function private.check_revision_assets() returns trigger language plpgsql security definer set search_path='' as $$
declare layer jsonb;face text;ref text;
begin
 if position('data:image/' in new.document::text)>0 then raise exception 'Upload image bytes to private storage before saving';end if;
 foreach face in array array['front','back'] loop
 for layer in select value from jsonb_array_elements(new.document#>array['sides',face,'fabricJson','objects']) loop
 if lower(layer->>'type')='image' and (nullif(layer->>'src','') is not null or not exists(select 1 from private.uploads u where u.id=(layer->>'assetId')::uuid and owner=new.owner and state='validated'))
 then raise exception 'Image needs a validated original';end if;
 end loop;
 end loop;
 foreach face in array array['front','back'] loop
 ref:=new.document#>>array['previewAssets',face];
 if ref is not null and not exists(select 1 from private.uploads where id=ref::uuid and owner=new.owner and state='validated') then raise exception 'Invalid preview';end if;
 end loop;
 return new;
end $$;
create trigger check_revision_assets before insert on public.revisions for each row execute function private.check_revision_assets();
