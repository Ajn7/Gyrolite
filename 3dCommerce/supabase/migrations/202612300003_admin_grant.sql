-- Register the singleton administrator.
-- Idempotent and environment-safe: inserts nothing where that confirmed user
-- does not exist (e.g. a fresh local or staging database), and the administrator
-- table's singleton primary key means any existing administrator is left as-is.
insert into private.administrator(user_id)
select id from auth.users
where email = 'muhammedsiyan088@gmail.com' and email_confirmed_at is not null
on conflict do nothing;
