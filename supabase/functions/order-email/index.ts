// Emails the shop when a customer places an order.
//
// The database calls this function (trigger `orders_notify` on public.orders), so the email
// is sent even if the customer closes the page straight after checking out. Mail goes out
// through the shop's own Hostinger mailbox — no third-party email service is involved.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   SMTP_PASSWORD  password of the sending mailbox        (required)
//   SMTP_USER      mailbox to send from  (default support@cannabuddyhub.com)
//   SMTP_HOST      default smtp.hostinger.com
//   SMTP_PORT      default 465 (SSL)
//   MAIL_TO        where orders are sent (default: SMTP_USER)
//   NOTIFY_KEY     shared secret; the database sends it in the x-notify-key header
import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts'

const env = (name: string, fallback = '') => Deno.env.get(name) ?? fallback
const escape = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
const money = (n: unknown) => `$${Number(n ?? 0).toFixed(2)}`

type Item = { qty?: number; name?: string; each?: number | null; plan?: string }
type Order = {
  id: number
  created_at: string
  customer: { name?: string; phone?: string; fulfilment?: string; address?: string; note?: string }
  items: Item[]
  total: number | null
  payment: string | null
  status: string
}

function orderEmail(order: Order) {
  const c = order.customer ?? {}
  const placed = new Date(order.created_at).toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' })
  const rows = (order.items ?? []).map((i) => {
    const plan = i.plan && !/one-time/i.test(i.plan) ? ` (${i.plan})` : ''
    return { text: `${i.qty} x ${i.name}${plan}${i.each != null ? ` — ${money(i.each * (i.qty ?? 1))}` : ''}`, plan }
  })
  const where = c.fulfilment === 'delivery' ? `Deliver to: ${c.address ?? ''}` : 'Pickup in store'

  const text = [
    `New order #${order.id}`,
    '',
    ...rows.map((r) => `• ${r.text}`),
    '',
    `Total: ${money(order.total)}`,
    `Payment: ${order.payment ?? '—'}`,
    '',
    `Customer: ${c.name ?? ''}`,
    `Phone: ${c.phone || 'not given'}`,
    where,
    c.note ? `Note: ${c.note}` : '',
    `Placed: ${placed} (Eastern)`,
    '',
    'Manage this order: https://cannabuddyhub.com/admin/orders',
  ]
    .filter(Boolean)
    .join('\n')

  const html = `<!doctype html><html><body style="margin:0;background:#f6f3ef;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#2b2522">
  <table role="presentation" width="100%" style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">
    <tr><td style="background:#2b2522;padding:18px 24px;color:#fff;font-size:18px;font-weight:700">CannaBuddyHub — new order #${order.id}</td></tr>
    <tr><td style="padding:24px">
      <table role="presentation" width="100%" style="border-collapse:collapse;font-size:15px">
        ${rows.map((r) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ece5de">${escape(r.text)}</td></tr>`).join('')}
        <tr><td style="padding:12px 0;font-size:17px;font-weight:700">Total: ${money(order.total)}</td></tr>
      </table>
      <p style="margin:18px 0 6px"><strong>Payment:</strong> ${escape(order.payment ?? '—')}</p>
      <p style="margin:6px 0"><strong>Customer:</strong> ${escape(c.name)}${c.phone ? ` · <a href="tel:${escape(c.phone)}" style="color:#ef742a">${escape(c.phone)}</a>` : ''}</p>
      <p style="margin:6px 0"><strong>${escape(where)}</strong></p>
      ${c.note ? `<p style="margin:6px 0"><strong>Note:</strong> ${escape(c.note)}</p>` : ''}
      <p style="margin:6px 0;color:#6b625c;font-size:13px">Placed ${escape(placed)} (Eastern)</p>
      <p style="margin:22px 0 0"><a href="https://cannabuddyhub.com/admin/orders" style="display:inline-block;background:#ef742a;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:8px">Open Orders</a></p>
    </td></tr>
  </table></body></html>`

  return { subject: `New order #${order.id} — ${c.name ?? 'customer'} — ${money(order.total)}`, text, html }
}

async function loadOrder(id: number): Promise<Order | null> {
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/orders?id=eq.${id}&select=*`, {
    headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}` },
  })
  if (!res.ok) throw new Error(`could not read order: ${res.status}`)
  return (await res.json())[0] ?? null
}

async function send({ subject, text, html }: { subject: string; text: string; html: string }) {
  const password = env('SMTP_PASSWORD')
  if (!password) throw new Error('SMTP_PASSWORD is not set — add it under Edge Functions → Secrets')
  const user = env('SMTP_USER', 'support@cannabuddyhub.com')
  const port = Number(env('SMTP_PORT', '465'))
  const client = new SMTPClient({
    connection: { hostname: env('SMTP_HOST', 'smtp.hostinger.com'), port, tls: port === 465, auth: { username: user, password } },
  })
  try {
    await client.send({ from: `CannaBuddyHub <${user}>`, to: env('MAIL_TO', user), replyTo: user, subject, content: text, html })
  } finally {
    await client.close()
  }
}

Deno.serve(async (req) => {
  const key = env('NOTIFY_KEY')
  if (key && req.headers.get('x-notify-key') !== key) return new Response('forbidden', { status: 403 })

  try {
    const body = await req.json().catch(() => ({}))
    if (body.test) {
      await send({
        subject: 'Test — order emails from CannaBuddyHub are working',
        text: 'This is a test. From now on you get an email like this every time a customer checks out on cannabuddyhub.com.',
        html: '<p>This is a test. From now on you get an email like this every time a customer checks out on cannabuddyhub.com.</p><p><a href="https://cannabuddyhub.com/admin/orders">Open Orders</a></p>',
      })
      return Response.json({ sent: true, test: true })
    }
    const order = body.order ?? (body.orderId ? await loadOrder(Number(body.orderId)) : null)
    if (!order) return Response.json({ error: 'order not found' }, { status: 404 })
    await send(orderEmail(order))
    return Response.json({ sent: true, order: order.id })
  } catch (e) {
    console.error(e)
    return Response.json({ error: String(e instanceof Error ? e.message : e) }, { status: 500 })
  }
})
