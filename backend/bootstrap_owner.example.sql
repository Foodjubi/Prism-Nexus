-- Execute manually in Supabase SQL Editor only AFTER your Google account has signed in.
-- Replace the placeholder UUID with the verified auth.users.id from Supabase dashboard.
-- Never use an e-mail supplied by an anonymous client as an authorization claim.
begin;
do $$
declare owner_id uuid := '00000000-0000-0000-0000-000000000000';
begin
 if owner_id='00000000-0000-0000-0000-000000000000' then raise exception 'Replace placeholder with verified owner UUID';end if;
 if exists(select 1 from public.prism_roles where role='owner') then raise exception 'Owner already exists';end if;
 if not exists(select 1 from auth.identities where user_id=owner_id and provider='google') then raise exception 'Google identity required';end if;
 insert into public.prism_roles(player,role,permissions) values(owner_id,'owner',array['dashboard','profiles','credits','config','delete']);
 insert into public.prism_admin_audit(actor,action,target,after_value) values(owner_id,'bootstrap_owner',owner_id::text,'{"role":"owner"}');
end $$;
commit;
