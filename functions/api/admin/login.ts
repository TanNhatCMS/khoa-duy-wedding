type Env = { ADMIN_PASSWORD?: string };
type Context = { request: Request; env: Env };
const cookieName = 'khoa_duy_admin';
const tokenSalt = 'khoa-duy-wedding-admin-v1';

async function tokenFor(password: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${tokenSalt}:${password}`));
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }: Context) {
  if (!env.ADMIN_PASSWORD) return new Response(JSON.stringify({ message: 'ADMIN_PASSWORD chưa được đặt.' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  const body = await request.json().catch(() => null) as { password?: string } | null;
  if (!body?.password || body.password !== env.ADMIN_PASSWORD) return new Response(JSON.stringify({ message: 'Mật khẩu không đúng.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json', 'Set-Cookie': `${cookieName}=${await tokenFor(env.ADMIN_PASSWORD)}; Max-Age=28800; Path=/; HttpOnly; Secure; SameSite=Strict` } });
}
