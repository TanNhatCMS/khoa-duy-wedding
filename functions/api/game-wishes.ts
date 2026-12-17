type D1Statement = {
  bind: (...values: unknown[]) => D1Statement;
  first: <T>() => Promise<T | null>;
  all: <T>() => Promise<{ results: T[] }>;
};
type Env = { DB?: { prepare: (query: string) => D1Statement } };
type Context = { env: Env };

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

function formatGuestbookWish(message: string, name: string): string {
  const cleanMsg = message.replace(/\s+/g, ' ').trim();
  const cleanName = name.replace(/\s+/g, ' ').trim();
  const truncated = cleanMsg.length > 110 ? `${cleanMsg.slice(0, 107).trimEnd()}…` : cleanMsg;
  return cleanName ? `${truncated} — ${cleanName}` : truncated;
}

export async function onRequestGet({ env }: Context) {
  let gameStream: string[] = DEFAULT_GAME_WISHES;
  let guestbookStream: string[] = [];

  if (env.DB) {
    try {
      const [settingsRow, guestRows] = await Promise.all([
        env.DB.prepare("SELECT value FROM moderation_settings WHERE key = 'game_wishes'").first<{ value: string }>(),
        env.DB.prepare("SELECT name, message FROM wishes WHERE status = 'approved' ORDER BY created_at DESC LIMIT 50").all<{ name: string; message: string }>(),
      ]);

      if (settingsRow?.value) {
        const parsed = JSON.parse(settingsRow.value);
        if (Array.isArray(parsed)) {
          const cleaned = parsed
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim());
          if (cleaned.length > 0) gameStream = cleaned;
        }
      }

      if (Array.isArray(guestRows?.results)) {
        guestbookStream = guestRows.results
          .filter((row) => typeof row.message === 'string' && row.message.trim().length > 0)
          .map((row) => formatGuestbookWish(row.message, row.name || ''));
      }
    } catch {
      // Fallback to defaults if DB query or parse fails
    }
  }

  const seen = new Set<string>();
  const combined: string[] = [];
  for (const wish of [...gameStream, ...guestbookStream]) {
    const key = wish.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(wish);
    }
  }

  return new Response(
    JSON.stringify({
      wishes: combined.length > 0 ? combined : DEFAULT_GAME_WISHES,
      sources: {
        gameCount: gameStream.length,
        guestbookCount: guestbookStream.length,
      },
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    },
  );
}
