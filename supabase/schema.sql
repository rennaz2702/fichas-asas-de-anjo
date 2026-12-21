-- ============================================================================
-- ASAS DE ANJO RPG (v.1.4) - ESQUEMA SUPABASE ENDURECIDO (PostgreSQL + RLS + Realtime)
-- Execute este script no SQL Editor do seu projeto Supabase gratuito.
-- Em Authentication > Providers > Email, desative "Confirm email" para que
-- o login por Nickname + Senha funcione imediatamente sem confirmação externa.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Perfis de Jogadores (Nickname único e imutável)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (
    char_length(trim(nickname)) between 3 and 32
    and nickname ~ '^[a-zA-Z0-9](?:[a-zA-Z0-9_-]|[.](?![.]))*[a-zA-Z0-9]$'
  ),
  nickname_lower text generated always as (lower(trim(nickname))) stored unique,
  display_name text not null,
  created_at timestamptz not null default now()
);

-- Impede alteração do nickname após cadastro (previne sequestro de convites)
create or replace function public.prevent_nickname_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.nickname is distinct from new.nickname then
    raise exception 'O nickname não pode ser alterado após o registro.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_immutable_nickname on public.profiles;
create trigger trg_profiles_immutable_nickname
  before update on public.profiles
  for each row execute function public.prevent_nickname_change();

-- Provisionamento atômico do perfil ao criar usuário em auth.users
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_nick text;
begin
  raw_nick := coalesce(
    nullif(trim(new.raw_user_meta_data->>'nickname'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  if char_length(raw_nick) >= 3 then
    insert into public.profiles (id, nickname, display_name)
    values (new.id, raw_nick, raw_nick)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. Fichas de Personagem (JSON completo + campos indexados)
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  level integer not null default 1,
  race_id text not null,
  class_id text not null,
  subclass_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_characters_owner on public.characters(owner_id);

-- Atualiza updated_at usando o relógio do servidor
create or replace function public.set_character_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_characters_updated_at on public.characters;
create trigger trg_characters_updated_at
  before update on public.characters
  for each row execute function public.set_character_updated_at();

-- 3. Sessões do Mestre (com Código Curto para entrada zero-fricção)
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  gm_id uuid not null references public.profiles(id) on delete cascade,
  gm_nickname text not null,
  title text not null,
  description text not null default '',
  join_code text not null default ('ANJO-' || upper(encode(gen_random_bytes(4), 'hex'))) unique,
  created_at timestamptz not null default now(),
  unique (id, gm_id)
);

create index if not exists idx_sessions_gm on public.sessions(gm_id);

-- 4. Convites e Vínculos de Fichas às Sessões
create table if not exists public.session_invites (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  session_title text not null,
  session_description text not null default '',
  gm_id uuid not null references public.profiles(id) on delete cascade,
  gm_nickname text not null,
  invitee_nickname text not null,
  invitee_nickname_lower text generated always as (lower(trim(invitee_nickname))) stored,
  invitee_id uuid references public.profiles(id) on delete set null,
  character_id uuid references public.characters(id) on delete set null,
  character_name text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  constraint fk_invite_session_gm foreign key (session_id, gm_id) references public.sessions(id, gm_id) on delete cascade
);

alter table public.session_invites drop constraint if exists chk_invite_not_self;

create index if not exists idx_invites_session on public.session_invites(session_id);
create index if not exists idx_invites_invitee_lower on public.session_invites(invitee_nickname_lower);
create index if not exists idx_invites_character on public.session_invites(character_id);
drop index if exists public.idx_invites_unique_active;
create unique index if not exists idx_invites_unique_pending
  on public.session_invites(session_id, invitee_nickname_lower)
  where status = 'pending';
create unique index if not exists idx_invites_unique_accepted_char
  on public.session_invites(session_id, character_id)
  where status = 'accepted' and character_id is not null;

-- Limita até 5 fichas vinculadas por conta em uma única missão
create or replace function public.enforce_session_invite_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if new.status = 'accepted' then
    select count(*) into v_count
      from public.session_invites si
     where si.session_id = new.session_id
       and si.invitee_nickname_lower = lower(trim(new.invitee_nickname))
       and si.status = 'accepted'
       and si.id <> new.id;
    if v_count >= 5 then
      raise exception 'Limite de 5 fichas por conta nesta missão atingido.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_session_invites_limit on public.session_invites;
create trigger trg_session_invites_limit
  before insert or update on public.session_invites
  for each row execute function public.enforce_session_invite_limits();

-- Sincroniza character_name automaticamente quando o nome da ficha mudar
create or replace function public.sync_invite_character_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.name is distinct from new.name then
    update public.session_invites
       set character_name = new.name
     where character_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_characters_sync_name on public.characters;
create trigger trg_characters_sync_name
  after update of name on public.characters
  for each row execute function public.sync_invite_character_name();

-- Ao excluir uma ficha vinculada, reseta o convite para pending (evita vínculo fantasma)
create or replace function public.reset_invites_on_character_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.session_invites si
   where si.character_id = old.id
     and exists (
       select 1 from public.session_invites p
        where p.session_id = si.session_id
          and p.invitee_nickname_lower = si.invitee_nickname_lower
          and p.status = 'pending'
          and p.id <> si.id
     );
  update public.session_invites
     set character_id = null,
         character_name = null,
         status = 'pending'
   where character_id = old.id;
  return old;
end;
$$;

drop trigger if exists trg_characters_before_delete on public.characters;
create trigger trg_characters_before_delete
  before delete on public.characters
  for each row execute function public.reset_invites_on_character_delete();

-- Impede alterações indevidas em colunas imutáveis de session_invites e valida posse da ficha
create or replace function public.guard_session_invite_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.session_id is distinct from old.session_id
     or new.gm_id is distinct from old.gm_id
     or new.gm_nickname is distinct from old.gm_nickname
     or new.session_title is distinct from old.session_title
     or new.session_description is distinct from old.session_description
     or new.invitee_nickname is distinct from old.invitee_nickname
     or new.created_at is distinct from old.created_at then
    raise exception 'Campos estruturais do convite são imutáveis.';
  end if;

  if auth.uid() is not null then
    if new.invitee_id is distinct from auth.uid() then
      raise exception 'Apenas o próprio convidado pode responder ao convite.';
    end if;

    if new.status = 'accepted' then
      if new.character_id is null then
        raise exception 'É obrigatório informar uma ficha ao aceitar o convite.';
      end if;
      if not exists (
        select 1 from public.characters c
        where c.id = new.character_id and c.owner_id = auth.uid()
      ) then
        raise exception 'Você só pode vincular uma ficha de sua própria autoria.';
      end if;
    else
      new.character_id := null;
      new.character_name := null;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_session_invites_guard_update on public.session_invites;
create trigger trg_session_invites_guard_update
  before update on public.session_invites
  for each row execute function public.guard_session_invite_update();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.sessions enable row level security;
alter table public.session_invites enable row level security;

-- PROFILES
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- CHARACTERS: dono tem acesso total; Mestre lê apenas fichas aceitas pelo próprio dono
drop policy if exists "characters_owner_all" on public.characters;
create policy "characters_owner_all"
  on public.characters for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "characters_gm_read_linked" on public.characters;
create policy "characters_gm_read_linked"
  on public.characters for select
  to authenticated
  using (
    exists (
      select 1
      from public.session_invites si
      where si.character_id = characters.id
        and si.gm_id = auth.uid()
        and si.invitee_id = characters.owner_id
        and si.status = 'accepted'
    )
  );

-- SESSIONS
drop policy if exists "sessions_gm_all" on public.sessions;
create policy "sessions_gm_all"
  on public.sessions for all
  to authenticated
  using (auth.uid() = gm_id)
  with check (auth.uid() = gm_id);

-- Funções auxiliares SECURITY DEFINER para evitar recursão infinita de RLS
-- entre public.sessions e public.session_invites
create or replace function public.is_session_gm(p_session_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.sessions s
    where s.id = p_session_id
      and s.gm_id = auth.uid()
  );
$$;

create or replace function public.is_session_invitee(p_session_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.session_invites si
    join public.profiles p on p.id = auth.uid()
    where si.session_id = p_session_id
      and (
        si.invitee_id = auth.uid()
        or (si.invitee_id is null and si.invitee_nickname_lower = p.nickname_lower)
      )
  );
$$;

revoke all on function public.is_session_gm(uuid) from public;
grant execute on function public.is_session_gm(uuid) to authenticated;
revoke all on function public.is_session_invitee(uuid) from public;
grant execute on function public.is_session_invitee(uuid) to authenticated;

drop policy if exists "sessions_invitee_select" on public.sessions;
create policy "sessions_invitee_select"
  on public.sessions for select
  to authenticated
  using (public.is_session_invitee(sessions.id));

-- SESSION INVITES: Mestre apenas cria (pending, sem character_id), lê e exclui;
-- jogador convidado apenas lê e responde (UPDATE validado por trigger)
drop policy if exists "invites_gm_all" on public.session_invites;
drop policy if exists "invites_gm_select" on public.session_invites;
drop policy if exists "invites_gm_insert" on public.session_invites;
drop policy if exists "invites_gm_delete" on public.session_invites;

create policy "invites_gm_select"
  on public.session_invites for select
  to authenticated
  using (auth.uid() = gm_id);

create policy "invites_gm_insert"
  on public.session_invites for insert
  to authenticated
  with check (
    auth.uid() = gm_id
    and status = 'pending'
    and character_id is null
    and character_name is null
    and public.is_session_gm(session_id)
  );

create policy "invites_gm_delete"
  on public.session_invites for delete
  to authenticated
  using (auth.uid() = gm_id);

drop policy if exists "invites_player_select" on public.session_invites;
create policy "invites_player_select"
  on public.session_invites for select
  to authenticated
  using (
    invitee_id = auth.uid()
    or (
      invitee_id is null
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.nickname_lower = session_invites.invitee_nickname_lower
      )
    )
  );

drop policy if exists "invites_player_update" on public.session_invites;
create policy "invites_player_update"
  on public.session_invites for update
  to authenticated
  using (
    invitee_id = auth.uid()
    or (
      invitee_id is null
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.nickname_lower = session_invites.invitee_nickname_lower
      )
    )
  )
  with check (invitee_id = auth.uid());

-- ============================================================================
-- FUNÇÕES RPC (definidas após todas as tabelas)
-- ============================================================================
create or replace function public.search_player_nicknames(query_text text)
returns table(nickname text)
language sql
security definer
set search_path = public
as $$
  select p.nickname
  from public.profiles p
  where auth.uid() is not null
    and char_length(trim(query_text)) >= 2
    and p.nickname_lower like (
      replace(replace(replace(lower(trim(query_text)), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    ) escape '\'
  order by p.nickname
  limit 8;
$$;

revoke all on function public.search_player_nicknames(text) from public;
grant execute on function public.search_player_nicknames(text) to authenticated;

create or replace function public.join_session_by_code(code_text text, char_id uuid)
returns public.session_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.sessions%rowtype;
  v_profile public.profiles%rowtype;
  v_char public.characters%rowtype;
  v_invite public.session_invites%rowtype;
  v_pending_id uuid;
  v_accepted_count integer;
begin
  if auth.uid() is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_session from public.sessions
   where upper(trim(join_code)) = upper(trim(code_text));
  if not found then
    raise exception 'Código de mesa não encontrado.';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'Perfil do jogador não encontrado.';
  end if;

  select * into v_char from public.characters where id = char_id and owner_id = auth.uid();
  if not found then
    raise exception 'Selecione uma ficha sua para entrar na mesa.';
  end if;

  if exists (
    select 1 from public.session_invites si
     where si.session_id = v_session.id
       and si.character_id = v_char.id
       and si.status = 'accepted'
  ) then
    raise exception 'Esta ficha já está vinculada a esta missão.';
  end if;

  select count(*) into v_accepted_count
    from public.session_invites si
   where si.session_id = v_session.id
     and si.invitee_nickname_lower = v_profile.nickname_lower
     and si.status = 'accepted';

  if v_accepted_count >= 5 then
    raise exception 'Limite de 5 fichas por conta nesta missão atingido.';
  end if;

  select si.id into v_pending_id
    from public.session_invites si
   where si.session_id = v_session.id
     and si.invitee_nickname_lower = v_profile.nickname_lower
     and si.status = 'pending'
   limit 1;

  if v_pending_id is not null then
    update public.session_invites
       set invitee_id = auth.uid(),
           character_id = v_char.id,
           character_name = v_char.name,
           status = 'accepted'
     where id = v_pending_id
    returning * into v_invite;
  else
    insert into public.session_invites (
      session_id, session_title, session_description, gm_id, gm_nickname,
      invitee_nickname, invitee_id, character_id, character_name, status
    )
    values (
      v_session.id, v_session.title, v_session.description, v_session.gm_id, v_session.gm_nickname,
      v_profile.nickname, auth.uid(), v_char.id, v_char.name, 'accepted'
    )
    returning * into v_invite;
  end if;

  return v_invite;
end;
$$;

revoke all on function public.join_session_by_code(text, uuid) from public;
grant execute on function public.join_session_by_code(text, uuid) to authenticated;

-- 5. Rolagens em Tempo Real por Sessão (Sanctuary Dice & Testes de Ficha)
create table if not exists public.session_rolls (
  id text primary key,
  session_id uuid not null references public.sessions(id) on delete cascade,
  player_id uuid references public.profiles(id) on delete set null,
  actor text not null,
  visibility text not null default 'publico' check (visibility in ('publico', 'mestre')),
  label text not null,
  dice_results jsonb not null default '[]'::jsonb,
  modifier integer not null default 0,
  mode text not null default 'normal',
  total integer not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_session_rolls_session_time
  on public.session_rolls(session_id, created_at desc);

alter table public.session_rolls enable row level security;

drop policy if exists "session_rolls_select" on public.session_rolls;
create policy "session_rolls_select"
  on public.session_rolls for select
  to authenticated
  using (
    (visibility = 'publico' and (public.is_session_gm(session_id) or public.is_session_invitee(session_id)))
    or (visibility = 'mestre' and public.is_session_gm(session_id))
  );

drop policy if exists "session_rolls_insert" on public.session_rolls;
create policy "session_rolls_insert"
  on public.session_rolls for insert
  to authenticated
  with check (
    auth.uid() is not null
    and (player_id is null or player_id = auth.uid())
    and (public.is_session_gm(session_id) or public.is_session_invitee(session_id))
    and (visibility = 'publico' or public.is_session_gm(session_id))
  );

-- ============================================================================
-- PERMISSÕES DE TABELA (necessárias junto ao RLS em projetos Supabase novos)
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.profiles,
  public.characters,
  public.sessions,
  public.session_invites,
  public.session_rolls
to authenticated;

-- ============================================================================
-- REALTIME (Sincronização ao vivo)
-- ============================================================================
revoke all on function public.enforce_session_invite_limits() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.reset_invites_on_character_delete() from public, anon, authenticated;
revoke all on function public.sync_invite_character_name() from public, anon, authenticated;

alter publication supabase_realtime add table public.characters;
alter publication supabase_realtime add table public.session_invites;
alter publication supabase_realtime add table public.session_rolls;
