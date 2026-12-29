-- All gameplay here uses fictional credits. No client table write access.
create table public.prism_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null default 'Joueur' check (char_length(nickname) between 1 and 24),
  nickname_at timestamptz, is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.prism_roles (
  player uuid primary key references auth.users(id) on delete cascade,
  role text not null check(role in ('owner','admin')), permissions text[] not null default '{}'
);
create unique index prism_single_owner on public.prism_roles(role) where role='owner';
create table public.prism_wallets (
  player uuid primary key references auth.users(id) on delete cascade,
  balance text not null default '1000000' check(balance ~ '^[0-9]+$'), revision bigint not null default 0
);
create table public.prism_configs (
  machine text not null check(machine in ('crystal-rush','abyssal-surge')),
  version text not null, config jsonb not null, published_at timestamptz not null default now(),
  primary key(machine,version)
);
create table public.prism_active (
  machine text primary key, version text not null,
  foreign key(machine,version) references public.prism_configs(machine,version)
);
create table public.prism_bonuses (
  player uuid references auth.users(id) on delete cascade, machine text not null,
  state jsonb not null, primary key(player,machine)
);
create table public.prism_spins (
  player uuid references auth.users(id) on delete cascade, id uuid not null,
  machine text not null, version text not null, created_at timestamptz not null default now(),
  eligible boolean not null, record jsonb not null, result jsonb,
  cascades int not null, largest_group int not null, multiplier text not null,
  appearances jsonb not null default '{}', reply jsonb,
  primary key(player,id)
);
create index prism_spins_leaderboard on public.prism_spins(machine,version,eligible,created_at);
create table public.prism_ledger (
  player uuid references auth.users(id) on delete cascade, id text not null,
  amount text not null, kind text not null, created_at timestamptz not null default now(), primary key(player,id)
);
create table public.prism_saves (
  player uuid references auth.users(id) on delete cascade, device uuid not null,
  revision bigint not null, snapshot jsonb not null, updated_at timestamptz not null default now(),
  primary key(player,device)
);
create table public.prism_friends (
  sender uuid references auth.users(id) on delete cascade, recipient uuid references auth.users(id) on delete cascade,
  status text not null check(status in ('pending','accepted')), created_at timestamptz not null default now(),
  check(sender<>recipient), primary key(sender,recipient)
);
create unique index prism_friend_pair on public.prism_friends(least(sender,recipient),greatest(sender,recipient));
create table public.prism_admin_audit (
  id bigint generated always as identity primary key, actor uuid, action text not null,
  target text, before_value jsonb, after_value jsonb, created_at timestamptz not null default now()
);
create table public.prism_wheel (
  player uuid references auth.users(id) on delete cascade, id uuid not null, at timestamptz not null default now(),
  sector text not null,reward text not null, primary key(player,id)
);
create table public.prism_cosmetics (
  player uuid references auth.users(id) on delete cascade, item text not null, acquired_at timestamptz default now(),primary key(player,item)
);
do $$ declare t text; begin
 foreach t in array array['prism_profiles','prism_roles','prism_wallets','prism_configs','prism_active','prism_bonuses','prism_spins','prism_ledger','prism_saves','prism_friends','prism_admin_audit','prism_wheel','prism_cosmetics'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;
grant usage,select on sequence public.prism_admin_audit_id_seq to service_role;
-- Exact wallet arithmetic, idempotent and serialized by wallet row.
create or replace function public.prism_commit_spin(p_player uuid,p_id uuid,p_machine text,p_version text,p_revision bigint,p_stake text,p_debit text,p_credit text,p_record jsonb,p_result jsonb,p_next_bonus jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare w prism_wallets%rowtype; prior prism_spins%rowtype; nr numeric; admin boolean; out jsonb; rec jsonb; eligible boolean;
begin
 select * into w from prism_wallets where player=p_player for update;
 if not found then raise exception 'wallet missing';end if;
 select * into prior from prism_spins where player=p_player and id=p_id;
 if found then
  if prior.reply is null then raise exception 'spin already committed, replay expired';end if;
  return prior.reply;
 end if;
 if w.revision<>p_revision then raise exception 'revision conflict';end if;
 if p_stake !~ '^[0-9]+$' or p_debit !~ '^[0-9]+$' or p_credit !~ '^[0-9]+$' then raise exception 'amount';end if;
 select exists(select 1 from prism_roles where player=p_player) into admin;
 if admin and exists(select 1 from prism_roles where player=p_player and role='owner') then nr:=w.balance::numeric;
 else nr:=w.balance::numeric-p_debit::numeric+p_credit::numeric;end if;
 if nr<0 or ((not admin or not exists(select 1 from prism_roles where player=p_player and role='owner')) and w.balance::numeric<p_debit::numeric) then raise exception 'insufficient verified credits';end if;
 eligible:=not admin;
 update prism_wallets set balance=nr::text,revision=revision+1 where player=p_player;
 if p_next_bonus is null then delete from prism_bonuses where player=p_player and machine=p_machine;
 else insert into prism_bonuses(player,machine,state) values(p_player,p_machine,p_next_bonus) on conflict(player,machine) do update set state=excluded.state;end if;
 if p_debit::numeric>0 then insert into prism_ledger values(p_player,p_id::text||'-bet','-'||p_debit,'bet',now());end if;
 insert into prism_ledger values(p_player,p_id::text||'-settlement',p_credit,'settlement',now());
 rec:=p_record||jsonb_build_object('balance',nr::text);
 out:=jsonb_build_object('record',rec,'result',p_result,'balance',nr::text,'remaining',coalesce((p_next_bonus->>'remaining')::int,0),'pending',coalesce(p_next_bonus->>'pending','0'),'stake',coalesce(p_next_bonus->>'stake',p_stake),'positions',coalesce(p_next_bonus->'positions',p_result->'positions'),'carry',coalesce(p_next_bonus->>'carry','0'));
 insert into prism_spins(player,id,machine,version,eligible,record,result,cascades,largest_group,multiplier,appearances,reply)
 values(p_player,p_id,p_machine,p_version,eligible,rec,p_result,(p_record->>'cascadeCount')::int,
 coalesce((select max((x->>'size')::int) from jsonb_array_elements(p_record->'groups') x),0),
 p_record->>'maxMultiplier',p_result->'appearances',out);
 -- Preserve immutable IDs and summary metrics, but only last fifty detailed replays per machine.
 update prism_spins set result=null,reply=null where player=p_player and machine=p_machine and id in(
  select id from prism_spins where player=p_player and machine=p_machine order by created_at desc,id desc offset 50
 ) and reply is not null;
 return out;
end $$;
revoke all on function public.prism_commit_spin(uuid,uuid,text,text,bigint,text,text,text,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.prism_commit_spin(uuid,uuid,text,text,bigint,text,text,text,jsonb,jsonb,jsonb) to service_role;

create or replace function public.prism_publish(p_actor uuid,p_machine text,p_version text,p_config jsonb)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare previous jsonb;
begin
 if not exists(select 1 from prism_roles where player=p_actor and (role='owner' or 'config'=any(permissions))) then raise exception 'forbidden';end if;
 select c.config into previous from prism_configs c join prism_active a using(machine,version) where c.machine=p_machine;
 insert into prism_configs(machine,version,config) values(p_machine,p_version,p_config);
 insert into prism_active(machine,version) values(p_machine,p_version) on conflict(machine) do update set version=excluded.version;
 insert into prism_admin_audit(actor,action,target,before_value,after_value) values(p_actor,'publish',p_machine,previous,p_config);
end $$;
revoke all on function public.prism_publish(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.prism_publish(uuid,text,text,jsonb) to service_role;

create or replace function public.prism_save(p_player uuid,p_device uuid,p_revision bigint,p_snapshot jsonb)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into prism_saves(player,device,revision,snapshot) values(p_player,p_device,p_revision,p_snapshot)
 on conflict(player,device) do update set revision=excluded.revision,snapshot=excluded.snapshot,updated_at=now()
 where prism_saves.revision<excluded.revision;
 return found;
end $$;
revoke all on function public.prism_save(uuid,uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.prism_save(uuid,uuid,bigint,jsonb) to service_role;

create or replace function public.prism_ranking(p_player uuid,p_machine text,p_version text,p_since timestamptz,p_metric text,p_friends boolean)
returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 with eligible as (
 select s.* from prism_spins s where s.machine=p_machine and s.version=p_version and s.eligible and s.created_at>=p_since
 and not exists(select 1 from prism_roles z where z.player=s.player)
 and (not p_friends or s.player=p_player or exists(select 1 from prism_friends f where f.status='accepted' and ((f.sender=p_player and f.recipient=s.player) or (f.recipient=p_player and f.sender=s.player))))
 ), values_by as (
 select player,case p_metric when 'cascade' then max(cascades)::numeric when 'group' then max(largest_group)::numeric when 'multiplier' then max(multiplier::numeric)
 when 'achievement' then (1+(case when max(cascades)>=3 then 1 else 0 end)+(case when max(largest_group)>=12 then 1 else 0 end))::numeric
 when 'collection' then (select count(distinct k) from eligible e cross join lateral jsonb_object_keys(e.appearances) k where e.player=eligible.player)::numeric else 0 end val,min(created_at) first_at from eligible group by player
 ), ranked as (
 select row_number() over(order by val desc,first_at,player) rank,
 case when p.is_public or v.player=p_player then p.nickname else 'Joueur privé' end nickname,val::text value,v.player=p_player self
 from values_by v join prism_profiles p on p.id=v.player
 )
 select jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(r) order by r.rank) from ranked r where rank<=100),'[]'::jsonb),'me',(select to_jsonb(r) from ranked r where self))
$$;
revoke all on function public.prism_ranking(uuid,text,text,timestamptz,text,boolean) from public,anon,authenticated;
grant execute on function public.prism_ranking(uuid,text,text,timestamptz,text,boolean) to service_role;

create or replace function public.prism_admin_grant(p_actor uuid,p_target uuid,p_id uuid,p_amount text)
returns text language plpgsql security definer set search_path=public,pg_temp as $$
declare old text; newval text;
begin
 if not exists(select 1 from prism_roles where player=p_actor and (role='owner' or 'credits'=any(permissions))) then raise exception 'forbidden';end if;
 if p_amount !~ '^-?[0-9]+$' then raise exception 'invalid amount';end if;
 select balance into old from prism_wallets where player=p_target for update;
 if not found then raise exception 'unknown wallet';end if;
 if exists(select 1 from prism_ledger where player=p_target and id=p_id::text) then return old;end if;
 newval:=(old::numeric+p_amount::numeric)::text;if newval::numeric<0 then raise exception 'negative balance';end if;
 update prism_wallets set balance=newval,revision=revision+1 where player=p_target;
 insert into prism_ledger values(p_target,p_id::text,p_amount,'admin',now());
 insert into prism_admin_audit(actor,action,target,before_value,after_value) values(p_actor,'credit',p_target::text,to_jsonb(old),to_jsonb(newval));
 return newval;
end $$;
revoke all on function public.prism_admin_grant(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.prism_admin_grant(uuid,uuid,uuid,text) to service_role;

create or replace function public.prism_claim_wheel(p_player uuid,p_id uuid,p_sector text,p_reward text,p_cosmetic text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare w prism_wallets%rowtype; prev prism_wheel%rowtype; reward text:=p_reward; new_balance text;
begin
 select * into w from prism_wallets where player=p_player for update;if not found then raise exception 'wallet missing';end if;
 select * into prev from prism_wheel where player=p_player and id=p_id;if found then return to_jsonb(prev);end if;
 if exists(select 1 from prism_wheel where player=p_player and at>now()-interval '24 hours') then raise exception 'wheel cooldown';end if;
 if p_cosmetic is not null then
  if exists(select 1 from prism_cosmetics where player=p_player and item=p_cosmetic) then reward:='500000';
  else insert into prism_cosmetics(player,item) values(p_player,p_cosmetic);end if;
 end if;
 insert into prism_wheel(player,id,sector,reward) values(p_player,p_id,p_sector,reward) returning * into prev;
new_balance:=(w.balance::numeric+reward::numeric)::text;
 update prism_wallets set balance=new_balance,revision=revision+1 where player=p_player;
 insert into prism_ledger values(p_player,p_id::text||'-wheel',reward,'wheel',now());
 return to_jsonb(prev);
end $$;
revoke all on function public.prism_claim_wheel(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.prism_claim_wheel(uuid,uuid,text,text,text) to service_role;
