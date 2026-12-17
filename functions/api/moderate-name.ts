type AiBinding = { run: (model: string, input: Record<string, unknown>) => Promise<{ response?: string }> };
type Env = { AI?: AiBinding; OPENAI_API_KEY?: string; OPENAI_MODEL?: string; DB?: { prepare: (query: string) => { all: <T>() => Promise<{ results: T[] }> } } };
type Context = { request: Request; env: Env };
const model = '@cf/meta/llama-3.1-8b-instruct-fp8';
const blockedLanguage = /\b(đụ|địt|đéo|cặc|lồn|loz|đĩ|điếm|fuck|shit|bitch|cunt|asshole)\b/i;
const defaultPrompt = 'Tên phải là tên hoặc biệt danh bình thường. Từ chối quảng cáo, link, spam, chuỗi vô nghĩa, tục tĩu, chửi thề, xúc phạm hoặc nội dung nhạy cảm; kể cả tiếng lóng, viết tắt và cách viết né bộ lọc.';
const aiTimeoutMs = 7000;

function json(body: object, status = 200) { return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
async function promptFor(env: Env) { try { const rows = await env.DB?.prepare("SELECT value FROM moderation_settings WHERE key = 'name_prompt'").all<{ value: string }>(); return rows?.results[0]?.value || defaultPrompt; } catch { return defaultPrompt; } }
function parse(raw: string) { const match = raw.match(/\{[\s\S]*\}/); if (!match) throw new Error('invalid'); const value = JSON.parse(match[0]) as { ok?: boolean; reason?: string }; if (typeof value.ok !== 'boolean') throw new Error('invalid'); return value; }
async function runAiWithTimeout<T>(task: Promise<T>): Promise<T> { let timer: ReturnType<typeof setTimeout> | undefined; try { return await Promise.race([task, new Promise<T>((_, reject) => { timer = setTimeout(() => reject(new Error('Workers AI timeout')), aiTimeoutMs); })]); } finally { if (timer) clearTimeout(timer); } }

export async function onRequestPost({ request, env }: Context) {
  const body = await request.json().catch(() => null) as { name?: string } | null;
  const name = body?.name?.trim().normalize('NFC') || '';
  if (!name || name.length > 50) return json({ ok: false, message: 'Tên chưa hợp lệ.' }, 400);
  if (blockedLanguage.test(name)) return json({ ok: false, message: 'Tên có ngôn từ tục tĩu hoặc không phù hợp.' });
  const prompt = await promptFor(env);
  try {
    if (!env.AI) throw new Error('Workers AI binding is unavailable');
    const result = await runAiWithTimeout(env.AI.run(model, { prompt: `Chỉ trả JSON: {"ok":true|false,"reason":"..."}. ${prompt}\nTên cần kiểm tra: ${name}`, max_tokens: 48, temperature: 0 }));
    const decision = parse(result?.response || '');
    return json({ ok: decision.ok, message: decision.ok ? 'Tên phù hợp.' : (decision.reason || 'Tên không phù hợp.') });
  } catch {
    if (env.OPENAI_API_KEY) {
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: env.OPENAI_MODEL || 'gpt-4o-mini', temperature: 0, max_tokens: 48, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: `Đánh giá tên người gửi. ${prompt}. Trả JSON {"ok":boolean,"reason":string}.` }, { role: 'user', content: name }] }) });
        const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
        const decision = parse(data.choices?.[0]?.message?.content || '');
        return json({ ok: decision.ok, message: decision.ok ? 'Tên phù hợp.' : (decision.reason || 'Tên không phù hợp.') });
      } catch { /* final check still runs on submission */ }
    }
    return json({ ok: true, pending: true, message: 'Tên sẽ được AI kiểm tra lần cuối khi gửi.' });
  }
}
