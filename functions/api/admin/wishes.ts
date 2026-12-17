type D1Statement = { bind: (...values: unknown[]) => D1Statement; all: <T>() => Promise<{ results: T[] }>; run: () => Promise<unknown> };
type Env = { DB?: { prepare: (query: string) => D1Statement }; ADMIN_PASSWORD?: string; OPENAI_API_KEY?: string; OPENAI_MODEL?: string };
type Context = { request: Request; env: Env };
type Row = { id: string; name: string; message: string; status: string; aiStatus: string; aiReason: string; createdAt: string; moderatedAt: string | null };
const DEFAULT_GAME_WISHES = [
  'Trăm năm hạnh phúc!',
  'Mãi yêu thương và đồng hành cùng nhau!',
  'Chúc Trần Đăng Khoa và Bùi Thị Thuý Duy luôn ngọt ngào!',
  'Một đời bình an, vạn dặm có nhau!',
  'Sớm đầy nhà tiếng cười trẻ thơ!',
  'Tình yêu mãi đong đầy như ngày đầu tiên!',
  'Cùng nhau đi qua mọi mùa nắng mưa, bình yên bên nhau!',
  'Chúc hai bạn đầu bạc răng long, thuận vợ thuận chồng!',
  'Mỗi ngày bên nhau đều là một ngày hạnh phúc!',
  'Gia đình nhỏ luôn ngập tràn tiếng cười và sự sẻ chia!',
  'Yêu thương đủ lớn để mọi thử thách đều hóa nhẹ nhàng!',
  'Chúc mừng ngày chung đôi rực rỡ nhất của Khoa & Duy!',
  'Hạnh phúc viên mãn, an yên trọn đời bên nhau!',
  'Tay nắm chặt tay, đi hết chặng đường dài phía trước!',
  'Chúc tổ ấm mới luôn ấm áp, sum vầy và thịnh vượng!',
  'Mãi là bến đỗ bình yên nhất của đời nhau!',
  'Gửi ngàn lời chúc tốt đẹp nhất đến cô dâu và chú rể!',
  'Từ hôm nay, chung một mái nhà, chung một nhịp đập!',
];

function parseGameWishes(raw?: string): string[] {
  if (!raw) return DEFAULT_GAME_WISHES;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((item) => item.trim());
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
    // Fallback to default wishes if stored JSON is malformed
  }
  return DEFAULT_GAME_WISHES;
}
const cookieName = 'khoa_duy_admin';
const tokenSalt = 'khoa-duy-wedding-admin-v1';

function response(body: object, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}

function getCookie(request: Request) {
  return request.headers.get('Cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1) || '';
}

async function tokenFor(password: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${tokenSalt}:${password}`));
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('');
}

async function isAdmin(request: Request, env: Env) {
  return Boolean(env.ADMIN_PASSWORD && getCookie(request) && getCookie(request) === await tokenFor(env.ADMIN_PASSWORD));
}

async function reviewWithOpenAI(env: Env, wish: { name: string; message: string }, prompts: { namePrompt: string; messagePrompt: string }) {
  if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY chưa được cấu hình.');
  const headers = { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' };
  const moderation = await fetch('https://api.openai.com/v1/moderations', { method: 'POST', headers, body: JSON.stringify({ model: 'omni-moderation-latest', input: [{ type: 'text', text: wish.name }, { type: 'text', text: wish.message }] }) });
  if (!moderation.ok) throw new Error('OpenAI Moderation không phản hồi.');
  const moderationData = await moderation.json() as { results?: Array<{ flagged?: boolean }> };
  if (moderationData.results?.some((item) => item.flagged)) return { status: 'rejected', reason: 'OpenAI Moderation phát hiện nội dung không an toàn.' };
  const completion = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers, body: JSON.stringify({ model: env.OPENAI_MODEL || 'gpt-4o-mini', temperature: 0, max_tokens: 160, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: `Đánh giá tên và lời chúc cưới. Chỉ trả JSON: {"name_ok":boolean,"message_ok":boolean,"relevant":boolean,"spam":boolean,"sensitive":boolean,"reason":string}. Quy tắc tên: ${prompts.namePrompt}. Quy tắc nội dung: ${prompts.messagePrompt}.` }, { role: 'user', content: JSON.stringify(wish) }] }) });
  if (!completion.ok) throw new Error('OpenAI đánh giá không phản hồi.');
  const data = await completion.json() as { choices?: Array<{ message?: { content?: string } }> };
  const match = (data.choices?.[0]?.message?.content || '').match(/\{[\s\S]*\}/);
  if (!match) throw new Error('OpenAI trả về dữ liệu không hợp lệ.');
  const decision = JSON.parse(match[0]) as { name_ok?: boolean; message_ok?: boolean; relevant?: boolean; spam?: boolean; sensitive?: boolean; reason?: string };
  const approved = decision.name_ok !== false && decision.message_ok !== false && decision.relevant !== false && !decision.spam && !decision.sensitive;
  return { status: approved ? 'approved' : 'rejected', reason: decision.reason || (approved ? 'OpenAI đánh giá phù hợp.' : 'OpenAI đánh giá không phù hợp.') };
}

export async function onRequestGet({ request, env }: Context) {
  if (!env.DB) return response({ message: 'Admin chưa được cấu hình.' }, 503);
  if (!await isAdmin(request, env)) return response({ message: 'Chưa đăng nhập.' }, 401);
  const { results } = await env.DB.prepare("SELECT id, name, message, status, CASE WHEN ai_status = 'rejected' AND ai_reason LIKE '%phù hợp%' THEN 'approved' ELSE ai_status END AS aiStatus, ai_reason AS aiReason, created_at AS createdAt, moderated_at AS moderatedAt FROM wishes ORDER BY created_at DESC LIMIT 100").all<Row>();
  const settingsRows = await env.DB.prepare("SELECT key, value FROM moderation_settings WHERE key IN ('name_prompt', 'message_prompt', 'game_wishes')").all<{ key: string; value: string }>();
  const settings = Object.fromEntries(settingsRows.results.map((row) => [row.key, row.value]));
  return response({
    wishes: results,
    settings: { namePrompt: settings.name_prompt || '', messagePrompt: settings.message_prompt || '' },
    gameWishes: parseGameWishes(settings.game_wishes),
  });
}

export async function onRequestPost({ request, env }: Context) {
  if (request.url.endsWith('/login')) {
    if (!env.ADMIN_PASSWORD) return response({ message: 'ADMIN_PASSWORD chưa được đặt.' }, 503);
    const body = await request.json().catch(() => null) as { password?: string } | null;
    if (!body?.password || body.password !== env.ADMIN_PASSWORD) return response({ message: 'Mật khẩu không đúng.' }, 401);
    return response({ ok: true }, 200, { 'Set-Cookie': `${cookieName}=${await tokenFor(env.ADMIN_PASSWORD)}; Max-Age=28800; Path=/; HttpOnly; Secure; SameSite=Strict` });
  }
  if (!env.DB || !await isAdmin(request, env)) return response({ message: 'Chưa đăng nhập.' }, 401);
  const body = await request.json().catch(() => null) as { id?: string; status?: 'approved' | 'rejected'; action?: string; namePrompt?: string; messagePrompt?: string; gameWishes?: unknown } | null;
  if (body?.action === 'retry-ai' && body.id) {
    const wish = await env.DB.prepare('SELECT name, message FROM wishes WHERE id = ?').bind(body.id).first<{ name: string; message: string }>();
    if (!wish) return response({ message: 'Không tìm thấy lời chúc.' }, 404);
    const rows = await env.DB.prepare("SELECT key, value FROM moderation_settings WHERE key IN ('name_prompt', 'message_prompt')").all<{ key: string; value: string }>();
    const values = Object.fromEntries(rows.results.map((row) => [row.key, row.value]));
    try {
      const result = await reviewWithOpenAI(env, wish, { namePrompt: values.name_prompt || 'Tên bình thường, không spam hoặc tục tĩu', messagePrompt: values.message_prompt || 'Chỉ nhận lời chúc cưới liên quan đến Đăng Khoa và Thuý Duy' });
      await env.DB.prepare("UPDATE wishes SET ai_status = ?, ai_reason = ? WHERE id = ?").bind(result.status, result.reason.slice(0, 240), body.id).run();
      return response({ ok: true, aiStatus: result.status, aiReason: result.reason });
    } catch (error) {
      return response({ message: error instanceof Error ? error.message : 'OpenAI không phản hồi.' }, 502);
    }
  }
  if (body?.action === 'save-settings') {
    if (!body.namePrompt?.trim() || !body.messagePrompt?.trim() || body.namePrompt.length > 2000 || body.messagePrompt.length > 4000) return response({ message: 'Prompt không hợp lệ.' }, 400);
    await env.DB.prepare("INSERT INTO moderation_settings (key, value, updated_at) VALUES ('name_prompt', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(body.namePrompt.trim()).run();
    await env.DB.prepare("INSERT INTO moderation_settings (key, value, updated_at) VALUES ('message_prompt', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(body.messagePrompt.trim()).run();
    return response({ ok: true });
  }
  if (body?.action === 'save-game-wishes') {
    if (!Array.isArray(body.gameWishes)) return response({ message: 'Danh sách câu chúc không hợp lệ.' }, 400);
    const cleaned = body.gameWishes
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    if (cleaned.length === 0 || cleaned.length > 30 || cleaned.some((item) => item.length > 200)) {
      return response({ message: 'Cần từ 1 đến 30 câu chúc, mỗi câu tối đa 200 ký tự.' }, 400);
    }
    await env.DB.prepare("INSERT INTO moderation_settings (key, value, updated_at) VALUES ('game_wishes', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(JSON.stringify(cleaned)).run();
    return response({ ok: true, gameWishes: cleaned });
  }
  if (!body?.id || !body.status || !['approved', 'rejected'].includes(body.status)) return response({ message: 'Dữ liệu không hợp lệ.' }, 400);
  // Manual moderation is separate from the original AI decision. Never
  // overwrite ai_status when an admin changes the public visibility status.
  await env.DB.prepare("UPDATE wishes SET status = ?, moderated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(body.status, body.id).run();
  return response({ ok: true });
}

export async function onRequestDelete({ request, env }: Context) {
  if (!env.DB || !await isAdmin(request, env)) return response({ message: 'Chưa đăng nhập.' }, 401);
  const body = await request.json().catch(() => null) as { id?: string } | null;
  if (!body?.id) return response({ message: 'Thiếu id.' }, 400);
  await env.DB.prepare('DELETE FROM wishes WHERE id = ?').bind(body.id).run();
  return response({ ok: true });
}
