-- ---- order emails -----------------------------------------------------------
-- When a shopper checks out, the database calls the `order-email` edge function, which
-- sends the order to the shop through its own Hostinger mailbox. Doing it here (instead
-- of in the browser) means the email still goes out if the customer closes the page.
--
-- The mailbox password lives only in Supabase → Edge Functions → Secrets (SMTP_PASSWORD).
-- Safe to run more than once.
create extension if not exists pg_net with schema extensions;

-- settings only the admin can read (the notification address is never shown to shoppers)
create table if not exists public.private_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.private_settings enable row level security;
drop policy if exists "admin all" on public.private_settings;
create policy "admin all" on public.private_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.private_settings to authenticated;

-- functionKey must match the NOTIFY_KEY secret; set it once with:
--   update private_settings set value = value || jsonb_build_object('functionKey', '<key>') where key = 'notifications';
insert into public.private_settings (key, value)
values ('notifications', '{"enabled": true, "orderEmail": "support@cannabuddyhub.com", "functionKey": ""}')
on conflict (key) do nothing;

create or replace function public.call_order_email(payload jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare cfg jsonb;
begin
  select value into cfg from public.private_settings where key = 'notifications';
  if cfg is null or coalesce(cfg->>'functionKey', '') = '' then
    raise exception 'order emails are not set up yet (missing function key)';
  end if;
  return net.http_post(
    url := 'https://uuvmjpbiuhcijudjdabx.supabase.co/functions/v1/order-email',
    body := payload || jsonb_build_object('to', cfg->>'orderEmail'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-key', cfg->>'functionKey'),
    timeout_milliseconds := 20000
  );
end $$;
revoke execute on function public.call_order_email(jsonb) from public, anon, authenticated;

create or replace function public.notify_order_email() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cfg jsonb;
begin
  select value into cfg from public.private_settings where key = 'notifications';
  if coalesce((cfg->>'enabled')::boolean, false) then
    perform public.call_order_email(jsonb_build_object('orderId', new.id));
  end if;
  return new;
exception when others then
  return new; -- an email problem must never stop an order from being saved
end $$;

drop trigger if exists orders_notify on public.orders;
create trigger orders_notify after insert on public.orders for each row execute function public.notify_order_email();

-- Admin → Settings → Order emails
create or replace function public.send_test_order_email() returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return public.call_order_email('{"test": true}'::jsonb);
end $$;

-- what happened to the last email the database sent (for the admin screen)
create or replace function public.last_email_status() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select status_code, content, error_msg, created into r from net._http_response order by created desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('status', r.status_code, 'content', left(r.content, 400), 'error', r.error_msg, 'at', r.created);
end $$;

revoke execute on function public.send_test_order_email() from public, anon;
revoke execute on function public.last_email_status() from public, anon;
grant execute on function public.send_test_order_email() to authenticated;
grant execute on function public.last_email_status() to authenticated;
