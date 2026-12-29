create or replace function public.prism_health()
returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('database','ok','players',(select count(*) from prism_profiles),'spins',(select count(*) from prism_spins),'bytes',pg_database_size(current_database()),'utc',now())
$$;
revoke all on function public.prism_health() from public,anon,authenticated;
grant execute on function public.prism_health() to service_role;
