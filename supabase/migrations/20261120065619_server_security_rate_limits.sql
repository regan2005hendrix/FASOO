begin;
create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;
grant usage on schema app_private to service_role;
create table app_private.security_rate_limits (
  bucket_key text primary key,
  attempts integer not null,
  expires_at timestamptz not null
);
alter table app_private.security_rate_limits enable row level security;
revoke all on app_private.security_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on app_private.security_rate_limits to service_role;
create index security_rate_limits_expiry on app_private.security_rate_limits(expires_at);

create function public.consume_security_rate_limit(bucket_key text, max_attempts integer, window_seconds integer)
returns table(allowed boolean, retry_after integer)
language plpgsql security invoker set search_path = '' as $$
declare
  current_time_value timestamptz := clock_timestamp();
  attempt_count integer;
  expiry timestamptz;
begin
  if length(bucket_key) <> 64 or max_attempts < 1 or max_attempts > 10000
     or window_seconds < 1 or window_seconds > 86400 then
    raise exception 'Invalid rate limit configuration';
  end if;
  delete from app_private.security_rate_limits limits where limits.bucket_key in
    (select expired.bucket_key from app_private.security_rate_limits expired
     where expired.expires_at <= current_time_value limit 100);
  insert into app_private.security_rate_limits as limits (bucket_key,attempts,expires_at)
    values (consume_security_rate_limit.bucket_key,1,current_time_value + make_interval(secs => window_seconds))
  on conflict on constraint security_rate_limits_pkey do update set
    attempts = case when limits.expires_at <= current_time_value then 1
      else least(limits.attempts+1, max_attempts+1) end,
    expires_at = case when limits.expires_at <= current_time_value
      then current_time_value + make_interval(secs => window_seconds) else limits.expires_at end
  returning attempts,expires_at into attempt_count,expiry;
  return query select attempt_count <= max_attempts,
    greatest(1,ceil(extract(epoch from expiry-current_time_value))::integer);
end;
$$;
revoke all on function public.consume_security_rate_limit(text,integer,integer) from public, anon, authenticated;
grant execute on function public.consume_security_rate_limit(text,integer,integer) to service_role;
commit;
