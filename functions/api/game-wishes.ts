type D1Statement = { bind: (...values: unknown[]) => D1Statement; first: <T>() => Promise<T | null> };
type Env = { DB?: { prepare: (query: string) => D1Statement } };
type Context = { env: Env };

const DEFAULT_GAME_WISHES = [
  'Trăm năm hạnh phúc!',
  'Mãi yêu thương và đồng hành cùng nhau!',
  'Chúc Trần Đăng Khoa và Bùi Thị Thuý Duy luôn ngọt ngào!',
  'Một đời bình an, vạn dặm có nhau!',
  'Sớm đầy nhà tiếng cười trẻ thơ!',
];

export async function onRequestGet({ env }: Context) {
  let wishes = DEFAULT_GAME_WISHES;
  if (env.DB) {
    try {
      const row = await env.DB.prepare("SELECT value FROM moderation_settings WHERE key = 'game_wishes'").first<{ value: string }>();
      if (row?.value) {
        const parsed = JSON.parse(row.value);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((item) => item.trim());
          if (cleaned.length > 0) wishes = cleaned;
        }
      }
    } catch {
      // Fallback to defaults if DB query or parse fails
    }
  }
  return new Response(JSON.stringify({ wishes }), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
