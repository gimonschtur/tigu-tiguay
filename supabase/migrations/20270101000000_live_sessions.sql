-- FR-M23: shared store for live sessions.
-- Nobody reads or writes the table directly. The app calls two functions:
-- push_session needs the scorekeeper phone's secret token (FR-M10);
-- fetch_session needs the join code (FR-M19) and is read-only.

create table public.live_sessions (
  join_code text primary key check (join_code ~ '^[A-Z2-9]{6}$'),
  token_hash bytea not null,
  revision bigint not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index live_sessions_created_at_idx on public.live_sessions (created_at);

alter table public.live_sessions enable row level security;
revoke all on public.live_sessions from anon, authenticated;

create function public.push_session(p_code text, p_token text, p_revision bigint, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_hash bytea := sha256(convert_to(p_token, 'UTF8'));
  v_row public.live_sessions%rowtype;
begin
  if p_token is null or length(p_token) < 32 or p_revision is null
     or p_data is null or jsonb_typeof(p_data) <> 'object'
     or octet_length(p_data::text) > 1000000 then
    return jsonb_build_object('status', 'invalid');
  end if;

  select * into v_row from public.live_sessions where join_code = p_code for update;

  if not found then
    -- Abuse guard: the public key can create sessions, so cap them per day.
    if (select count(*) from public.live_sessions where created_at > now() - interval '1 day') >= 100 then
      return jsonb_build_object('status', 'limit');
    end if;
    insert into public.live_sessions (join_code, token_hash, revision, data)
    values (p_code, v_hash, p_revision, p_data)
    on conflict (join_code) do nothing;
    if found then
      return jsonb_build_object('status', 'ok', 'revision', p_revision);
    end if;
    select * into v_row from public.live_sessions where join_code = p_code for update;
  end if;

  if v_row.token_hash <> v_hash then
    return jsonb_build_object('status', 'code_taken');
  end if;

  -- NFR-M04: a late, older upload never replaces a newer one.
  if p_revision > v_row.revision then
    update public.live_sessions
    set revision = p_revision, data = p_data, updated_at = now()
    where join_code = p_code;
    return jsonb_build_object('status', 'ok', 'revision', p_revision);
  end if;
  return jsonb_build_object('status', 'ok', 'revision', v_row.revision);
end $$;

-- Sends the scores only when they changed, which keeps polling small.
create function public.fetch_session(p_code text, p_known_revision bigint default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select case when revision = p_known_revision
       then jsonb_build_object('status', 'unchanged')
       else jsonb_build_object('status', 'ok', 'revision', revision, 'data', data) end
     from public.live_sessions where join_code = p_code),
    jsonb_build_object('status', 'not_found'));
$$;

revoke all on function public.push_session(text, text, bigint, jsonb) from public;
revoke all on function public.fetch_session(text, bigint) from public;
grant execute on function public.push_session(text, text, bigint, jsonb) to anon, authenticated;
grant execute on function public.fetch_session(text, bigint) to anon, authenticated;
