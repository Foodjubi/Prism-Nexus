-- V4.2: versioned arcade configuration and personal cosmetic entitlements.
alter table public.prism_configs drop constraint if exists prism_configs_machine_check;
alter table public.prism_configs add constraint prism_configs_machine_check check(machine in ('crystal-rush','abyssal-surge','arcade-v42'));
create table public.prism_pack_state (
 player uuid primary key references auth.users(id) on delete cascade,
 owned text[] not null default '{}', equipped text, updated_at bigint not null default 0
);
alter table public.prism_pack_state enable row level security;
revoke all on public.prism_pack_state from public,anon,authenticated;
grant select,insert,update,delete on public.prism_pack_state to service_role;
-- Personal cosmetic state only; no verified credit or rank is ever affected.
create or replace function public.prism_merge_packs(p_player uuid,p_owned text[],p_equipped text,p_updated bigint)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare r prism_pack_state%rowtype;merged text[];chosen text;stamp bigint;
begin
 if p_owned is null or p_updated<0 or cardinality(p_owned)>3 or exists(select 1 from unnest(p_owned) x where x is null or x not in ('volcanic','snow','ocean')) or (p_equipped is not null and not(p_equipped=any(p_owned))) then raise exception 'invalid packs';end if;
 insert into prism_pack_state(player) values(p_player) on conflict do nothing;
 select * into r from prism_pack_state where player=p_player for update;
 select coalesce(array_agg(distinct x order by x),'{}'::text[]) into merged from unnest(r.owned||p_owned) x;
 if p_updated>r.updated_at or (p_updated=r.updated_at and r.equipped is null and p_equipped is not null) then chosen:=p_equipped;stamp:=p_updated;else chosen:=r.equipped;stamp:=r.updated_at;end if;
 update prism_pack_state set owned=merged,equipped=chosen,updated_at=stamp where player=p_player;
 return jsonb_build_object('owned',to_jsonb(merged),'equipped',chosen,'updatedAt',stamp);
end $$;
revoke all on function public.prism_merge_packs(uuid,text[],text,bigint) from public,anon,authenticated;
grant execute on function public.prism_merge_packs(uuid,text[],text,bigint) to service_role;

-- Initial approved 16-row configuration is itself versioned.
insert into public.prism_configs(machine,version,config) values ('arcade-v42','4.2.0-1','{"id":"arcade-v42","version":"4.2.0-1","plinko":{"rows":16,"rightPpm":[500000,500000,500000,500000,500000,500000,500000,500000,500000,500000,500000,500000,500000,500000,500000,500000],"multipliersBps":[500000,150000,70000,30000,17000,12000,8000,5500,4000,5500,8000,12000,17000,30000,70000,150000,500000],"durationMs":2250,"bet":{"min":"1000","max":"100000","presets":["1000","2500","5000","10000","25000","50000","100000"]}},"catalog":[{"id":"crystal-rush","category":"machines","available":true},{"id":"abyssal-surge","category":"machines","available":true},{"id":"plinko","category":"machines","available":true},{"id":"wheel","category":"events","available":true}],"packs":[{"id":"volcanic","price":"1800000","available":true,"content":["landscape","symbols","controls","particles","sound","victory","plinko-board","plinko-ball"]},{"id":"snow","price":"1800000","available":true,"content":["landscape","symbols","controls","particles","sound","victory","plinko-board","plinko-ball"]},{"id":"ocean","price":"2500000","available":true,"content":["landscape","symbols","controls","particles","sound","victory"]}]}'::jsonb) on conflict do nothing;
insert into public.prism_active(machine,version) values ('arcade-v42','4.2.0-1') on conflict do nothing;
