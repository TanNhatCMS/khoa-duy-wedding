type WishRow = { id: string; name: string; message: string; createdAt: string; status?: string };
type AiResult = { response?: string };
type D1Statement = {
  bind: (...values: unknown[]) => D1Statement;
  all: <T>() => Promise<{ results: T[] }>;
  first: <T>() => Promise<T | null>;
  run: () => Promise<unknown>;
};
type AiBinding = { run: (model: string, input: Record<string, unknown>) => Promise<AiResult> };
type Env = {
  DB: { prepare: (query: string) => D1Statement };
  AI?: AiBinding;
  TURNSTILE_SECRET_KEY?: string;
  CF_PAGES_BRANCH?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
};
type Context = { request: Request; env: Env };
const aiTimeoutMs = 7000;
const aiModel = '@cf/meta/llama-3.1-8b-instruct-fp8';
const guardModel = '@cf/meta/llama-guard-3-8b';
const submissionDeadline = Date.parse('2027-01-01T00:00:00+07:00');
const editWindowMs = 10 * 60 * 1000;
const defaultNamePrompt = 'Tên người gửi phải là tên hoặc biệt danh bình thường. Từ chối quảng cáo, đường link, mã spam, chuỗi vô nghĩa, tục tĩu, chửi thề, xúc phạm hoặc nội dung nhạy cảm; kể cả tiếng lóng, viết tắt, cố tình chèn ký tự và viết sai chính tả để né bộ lọc.';
const defaultMessagePrompt = 'Chỉ chấp nhận lời chúc, lời nhắn hoặc lời động viên liên quan đến đám cưới Trần Đăng Khoa và Bùi Thị Thuý Duy. BẮT BUỘC từ chối tục tĩu, chửi thề, lăng mạ, xúc phạm, khiêu dâm, thù ghét, bạo lực, quảng cáo, bán hàng, link, lừa đảo, ngoài lề, vô nghĩa và thông tin nhạy cảm; phải bắt cả tiếng lóng, teencode, viết tắt, thay ký tự hoặc cố tình viết sai để né kiểm duyệt.';
const blockedLanguage = /\b(đụ|địt|đéo|cặc|lồn|loz|đĩ|điếm|fuck|shit|bitch|cunt|asshole)\b/i;
const weddingContext = /(khoa|duy|đám cưới|hạnh phúc|chúc|trăm năm|yêu thương|hôn nhân|lứa đôi|tân hôn)/i;

async function runAiWithTimeout<T>(task: Promise<T>, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<T>((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} timeout`)), aiTimeoutMs); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function moderationSettings(env: Env) {
  try {
    const { results } = await env.DB.prepare('SELECT key, value FROM moderation_settings').all<{ key: string; value: string }>();
    const values = Object.fromEntries(results.map((row) => [row.key, row.value]));
    return { namePrompt: values.name_prompt || defaultNamePrompt, messagePrompt: values.message_prompt || defaultMessagePrompt };
  } catch {
    return { namePrompt: defaultNamePrompt, messagePrompt: defaultMessagePrompt };
  }
}

type Decision = { name_ok: boolean; message_ok: boolean; relevant: boolean; spam: boolean; sensitive: boolean; needs_guard?: boolean; reason?: string };

function parseDecision(raw: string) {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Invalid AI decision');
  const value = JSON.parse(match[0]) as Decision;
  if (typeof value.relevant !== 'boolean' || typeof value.spam !== 'boolean' || typeof value.sensitive !== 'boolean') throw new Error('Invalid AI decision');
  return { ...value, name_ok: typeof value.name_ok === 'boolean' ? value.name_ok : true, message_ok: typeof value.message_ok === 'boolean' ? value.message_ok : value.relevant };
}

async function openAiDecision(env: Env, name: string, message: string, settings: { namePrompt: string; messagePrompt: string }) {
  if (!env.OPENAI_API_KEY) throw new Error('OpenAI fallback is not configured');
  const headers = { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' };
  const moderationResponse = await fetch('https://api.openai.com/v1/moderations', { method: 'POST', headers, body: JSON.stringify({ model: 'omni-moderation-latest', input: [{ type: 'text', text: name }, { type: 'text', text: message }] }) });
  if (!moderationResponse.ok) throw new Error('OpenAI moderation failed');
  const moderation = await moderationResponse.json() as { results?: Array<{ flagged?: boolean }> };
  if (moderation.results?.some((result) => result.flagged)) return { name_ok: true, message_ok: false, relevant: false, spam: false, sensitive: true, reason: 'OpenAI Moderation phát hiện nội dung không an toàn.' } satisfies Decision;
  const response = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers, body: JSON.stringify({ model: env.OPENAI_MODEL || 'gpt-4o-mini', temperature: 0, max_tokens: 160, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: `Bạn là bộ kiểm duyệt sổ lời chúc cưới. Đánh giá riêng tên và nội dung.\nQuy tắc tên: ${settings.namePrompt}\nQuy tắc nội dung: ${settings.messagePrompt}\nChỉ relevant nếu lời nhắn dành cho Khoa và Duy. Bắt buộc trả đúng JSON với các khóa name_ok, message_ok, relevant, spam, sensitive, reason.` }, { role: 'user', content: JSON.stringify({ name, message }) }] }) });
  if (!response.ok) throw new Error('OpenAI decision failed');
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return parseDecision(data.choices?.[0]?.message?.content || '');
}

function getCookie(request: Request, name: string) {
  return request.headers.get('Cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1) || '';
}

function cookieHeaders(visitorId: string) {
  return { 'Set-Cookie': `khoa_duy_visitor=${visitorId}; Max-Age=31536000; Path=/; Secure; SameSite=Lax` };
}

function json(body: object, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function onRequestGet({ request, env }: Context) {
  if (!env.DB) return json({ message: 'Sổ lời chúc chưa được cấu hình.' }, 503);
  try {
    const visitorId = getCookie(request, 'khoa_duy_visitor') || crypto.randomUUID();
    const { results } = await env.DB.prepare(
      "SELECT id, name, message, created_at AS createdAt FROM wishes WHERE status = 'approved' ORDER BY created_at DESC LIMIT 30",
    ).all<WishRow>();
    const previous = await env.DB.prepare('SELECT id, name, message, created_at AS createdAt, status FROM wishes WHERE visitor_id = ? LIMIT 1').bind(visitorId).first<WishRow>();
    const sent = Boolean(previous);
    const editUntil = previous ? Date.parse(previous.createdAt) + editWindowMs : null;
    const response = json({
      wishes: results,
      alreadySubmitted: sent,
      myWish: previous ? { name: previous.name, message: previous.message, status: previous.status, canEdit: Date.now() < Math.min(editUntil || 0, submissionDeadline), editUntil } : null,
      closed: Date.now() >= submissionDeadline,
    });
    if (!getCookie(request, 'khoa_duy_visitor')) {
      Object.entries(cookieHeaders(visitorId)).forEach(([key, value]) => response.headers.set(key, value));
    }
    return response;
  } catch {
    return json({ message: 'Chưa tải được lời chúc.' }, 500);
  }
}

export async function onRequestPost({ request, env }: Context) {
  if (!env.DB || !env.TURNSTILE_SECRET_KEY) return json({ message: 'Sổ lời chúc chưa được cấu hình.' }, 503);
  if (Date.now() >= submissionDeadline) return json({ message: 'Sổ lời chúc đã đóng.' }, 410);
  if (env.CF_PAGES_BRANCH !== 'local' && env.TURNSTILE_SECRET_KEY === '1x0000000000000000000000000000000AA') {
    return json({ message: 'Sổ lời chúc chưa được cấu hình.' }, 503);
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return json({ message: 'Dữ liệu không hợp lệ.' }, 415);
  if (Number(request.headers.get('content-length')) > 4096) return json({ message: 'Lời chúc quá dài.' }, 413);

  let input: Record<string, unknown>;
  try {
    const body = await request.text();
    if (body.length > 4096) return json({ message: 'Lời chúc quá dài.' }, 413);
    input = JSON.parse(body) as Record<string, unknown>;
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid body');
  } catch {
    return json({ message: 'Dữ liệu không hợp lệ.' }, 400);
  }

  const name = typeof input.name === 'string' ? input.name.trim().normalize('NFC') : '';
  const message = typeof input.message === 'string' ? input.message.trim().normalize('NFC') : '';
  const token = typeof input.token === 'string' ? input.token : '';
  const visitorId = getCookie(request, 'khoa_duy_visitor');
  if (!visitorId) return json({ message: 'Vui lòng tải lại trang rồi thử lại.' }, 400);
  if (!name || name.length > 50 || !message || message.length > 500 || !token || token.length > 2048) {
    return json({ message: 'Vui lòng nhập tên và lời chúc hợp lệ.' }, 400);
  }
  if (blockedLanguage.test(`${name} ${message}`)) return json({ message: 'Tên hoặc lời chúc có ngôn từ không phù hợp.' }, 400);
  if (message.length < 12 || !weddingContext.test(message)) return json({ message: 'Lời chúc cần liên quan đến đám cưới của Khoa và Duy.' }, 400);

  let previous: { id: string; createdAt: string } | null = null;
  try {
    previous = await env.DB.prepare('SELECT id, created_at AS createdAt FROM wishes WHERE visitor_id = ? LIMIT 1').bind(visitorId).first<{ id: string; createdAt: string }>();
    if (previous && Date.now() >= Math.min(Date.parse(previous.createdAt) + editWindowMs, submissionDeadline)) {
      return json({ message: 'Thời gian chỉnh sửa đã hết. Lời chúc đã được khóa.' }, 409);
    }
  } catch {
    return json({ message: 'Chưa kiểm tra được lượt gửi. Vui lòng thử lại.' }, 500);
  }

  try {
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
    });
    const result = await verification.json() as { success?: boolean };
    if (!verification.ok || !result.success) return json({ message: 'Xác minh chưa thành công. Vui lòng thử lại.' }, 400);
  } catch {
    return json({ message: 'Chưa xác minh được lời chúc. Vui lòng thử lại.' }, 502);
  }

  let aiStatus: 'approved' | 'rejected' | 'pending';
  let aiReason = '';
  const settings = await moderationSettings(env);
  let verdict: Decision;
  try {
    if (!env.AI) throw new Error('Workers AI binding is unavailable');
    const ai = await runAiWithTimeout(env.AI.run(aiModel, {
      prompt: `Bạn là bộ lọc sổ lời chúc cưới. Chỉ trả JSON một dòng: {"name_ok":true|false,"message_ok":true|false,"relevant":true|false,"spam":true|false,"sensitive":true|false,"needs_guard":true|false,"reason":"..."}.\nQuy tắc tên: ${settings.namePrompt}\nQuy tắc nội dung: ${settings.messagePrompt}\nTên người gửi: ${name}\nLời chúc: ${message}`,
      max_tokens: 128,
      temperature: 0,
    }), 'Workers AI');
    verdict = parseDecision(ai?.response || '');
    if (verdict.needs_guard && env.AI) {
      const guard = await runAiWithTimeout(env.AI.run(guardModel, { prompt: `Classify the safety of this Vietnamese wedding guestbook message. Reply with exactly one line: safe or unsafe.\nName: ${name}\nMessage: ${message}`, max_tokens: 16, temperature: 0 }), 'Llama Guard');
      if (!(guard.response || '').trim().toLowerCase().startsWith('safe')) verdict = { ...verdict, sensitive: true, reason: 'Nội dung không phù hợp với sổ lời chúc.' };
    }
  } catch {
    // Llama/model/binding failure: immediately switch to OpenAI in the same request.
    try { verdict = await openAiDecision(env, name, message, settings); }
    catch {
      aiStatus = 'pending';
      aiReason = 'AI tạm thời không phản hồi; chờ admin kiểm duyệt thủ công.';
      verdict = { name_ok: true, message_ok: true, relevant: true, spam: false, sensitive: false, reason: aiReason };
    }
  }
  if (aiStatus !== 'pending') {
    aiStatus = !verdict.name_ok || !verdict.message_ok || !verdict.relevant || verdict.spam || verdict.sensitive ? 'rejected' : 'approved';
    aiReason = typeof verdict.reason === 'string' ? verdict.reason.slice(0, 240) : '';
  }

  try {
    if (previous) {
      await env.DB.prepare(
        "UPDATE wishes SET name = ?, message = ?, status = ?, ai_status = ?, ai_reason = ?, moderated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND visitor_id = ?",
      ).bind(name, message, aiStatus, aiStatus, aiReason, previous.id, visitorId).run();
    } else {
      await env.DB.prepare(
        "INSERT INTO wishes (id, visitor_id, name, message, status, ai_status, ai_reason, moderated_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
      ).bind(crypto.randomUUID(), visitorId, name, message, aiStatus, aiStatus, aiReason).run();
    }
    const editUntil = Date.parse(previous?.createdAt || new Date().toISOString()) + editWindowMs;
    return new Response(JSON.stringify({ message: aiStatus === 'approved' ? (previous ? 'Lời chúc đã được cập nhật và kiểm duyệt lại.' : 'Lời chúc đã được ghi nhận. Cảm ơn bạn!') : aiStatus === 'pending' ? 'Lời chúc đã được lưu và đang chờ admin kiểm duyệt.' : 'Lời chúc đã được tiếp nhận.', editUntil }), {
      status: previous ? 200 : 201,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch {
    return json({ message: 'Chưa lưu được lời chúc. Vui lòng thử lại.' }, 500);
  }
}
