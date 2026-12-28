create function private.validate_fixture_revision(revision_id uuid, customer uuid) returns void language plpgsql set search_path='' as $$
declare doc jsonb; face text; layer jsonb; x numeric;y numeric;w numeric;h numeric;
 theta float8; dx float8;dy float8; cx float8;cy float8; half_x float8; half_y float8; marks int:=0; asset private.uploads;
begin
 select document into strict doc from public.revisions where id=revision_id and owner=customer;
 foreach face in array array['front','back'] loop
  for layer in select value from jsonb_array_elements(doc#>array['sides',face,'fabricJson','objects']) loop
   if layer->>'visible'='false' or coalesce((layer->>'opacity')::numeric,1)=0 then continue;end if;
   if lower(coalesce(layer->>'type','')) not in ('itext','i-text','text','textbox','image')
    or coalesce(layer->>'originX','left') not in ('left','center','right') or coalesce(layer->>'originY','top') not in ('top','center','bottom')
    or coalesce((layer->>'skewX')::numeric,0)<>0 or coalesce((layer->>'skewY')::numeric,0)<>0
    or layer->>'clipPath' is not null or layer->>'shadow' is not null then raise exception 'Unsupported layer on %',face;end if;
   if lower(layer->>'type')<>'image' and trim(coalesce(layer->>'text',''))='' then continue;end if;
   if lower(layer->>'type')<>'image' and (concat(layer->>'fontFamily','/',case coalesce(layer->>'fontWeight','normal') when 'normal' then '400' when 'bold' then '700' else layer->>'fontWeight' end,'/',coalesce(layer->>'fontStyle','normal')) not in ('Inter/400/normal','Inter/400/italic','Inter/500/normal','Inter/500/italic','Inter/600/normal','Inter/600/italic','Inter/700/normal','Inter/700/italic','Inter/800/normal','Inter/800/italic','Montserrat/400/normal','Montserrat/400/italic','Montserrat/700/normal','Montserrat/700/italic','Poppins/400/normal','Poppins/400/italic','Poppins/700/normal','Poppins/700/italic','Oswald/400/normal','Oswald/700/normal','Bebas Neue/400/normal','Playfair Display/400/normal','Playfair Display/400/italic','Playfair Display/700/normal','Playfair Display/700/italic','Lobster/400/normal','Roboto Mono/400/normal','Roboto Mono/400/italic','Roboto Mono/700/normal','Roboto Mono/700/italic','Geist/400/normal','Geist/700/normal') or coalesce(layer->>'text','') !~ '^[ -~]+$') then raise exception 'Font, weight or text outside the local print profile';end if;
   x:=(layer->>'left')::numeric;y:=(layer->>'top')::numeric;
   w:=(layer->>'width')::numeric*abs(coalesce((layer->>'scaleX')::numeric,1));
   h:=(layer->>'height')::numeric*abs(coalesce((layer->>'scaleY')::numeric,1));
   if x is null or y is null or w is null or h is null or w<=0 or h<=0 then raise exception 'Invalid layer dimensions on %',face;end if;
   theta:=radians(coalesce((layer->>'angle')::float8,0));
   dx:=case coalesce(layer->>'originX','left') when 'left' then w/2 when 'right' then -w/2 else 0 end;
   dy:=case coalesce(layer->>'originY','top') when 'top' then h/2 when 'bottom' then -h/2 else 0 end;
   cx:=x+dx*cos(theta)-dy*sin(theta);cy:=y+dx*sin(theta)+dy*cos(theta);
   half_x:=(w*abs(cos(theta))+h*abs(sin(theta)))/2;half_y:=(w*abs(sin(theta))+h*abs(cos(theta)))/2;
   if cx-half_x<92.15 or cy-half_y<95.99 or cx+half_x>675.85 or cy+half_y>864.01 then raise exception '% artwork exceeds print area',face;end if;
   if lower(layer->>'type')='image' then
    select * into asset from private.uploads where id=(layer->>'assetId')::uuid and owner=customer and state='validated';
    if not found then raise exception 'Verified original required on %',face;end if;
    -- Fixture uses a 194.56 x 256 mm printable rectangle and 150 dpi minimum.
    if least(asset.width/(w/3/25.4),asset.height/(h/3/25.4))<150 then raise exception 'Original resolution is too low on %',face;end if;
   end if;
   marks:=marks+1;
  end loop;
 end loop;
 if marks not between 1 and 100 then raise exception 'Choose 1 to 100 printable layers';end if;
end $$;
create function private.check_cart_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin perform private.validate_fixture_revision(new.revision_id,new.owner);return new;end $$;
create trigger validate_cart_revision before insert or update on public.cart_lines for each row execute function private.check_cart_revision();
