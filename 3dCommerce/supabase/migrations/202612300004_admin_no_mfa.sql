-- Admin access is validated by email + password only (authenticator/TOTP removed).
-- Drop the aal2 requirement from the admin authorization function. The enabled
-- flag and the valid_after/session-recency checks are kept, so disabling an admin
-- and the "changing the password signs other sessions out" behaviour still work.
-- create or replace preserves the function's existing grants.
create or replace function public.is_gyrolite_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.administrator a
 where a.user_id=auth.uid() and a.enabled
 and to_timestamp((auth.jwt()->>'iat')::double precision)>a.valid_after
 and exists(select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid
 and s.user_id=a.user_id and s.created_at>a.valid_after))
$$;
