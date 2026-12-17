import { createOpenAI } from '@ai-sdk/openai';
import { generateText, Output } from 'ai';
import { z } from 'zod';

export type ModerationSettings = { namePrompt: string; messagePrompt: string };
export type ModerationDecision = {
  name_ok: boolean;
  message_ok: boolean;
  relevant: boolean;
  spam: boolean;
  sensitive: boolean;
  needs_guard: boolean;
  reason: string;
};

type OpenAIEnv = { OPENAI_API_KEY?: string; OPENAI_MODEL?: string };

const decisionSchema = z.object({
  name_ok: z.boolean(),
  message_ok: z.boolean(),
  relevant: z.boolean(),
  spam: z.boolean(),
  sensitive: z.boolean(),
  needs_guard: z.boolean(),
  reason: z.string(),
});

const nameSchema = z.object({
  ok: z.boolean(),
  reason: z.string(),
});

async function openAiModeration(env: OpenAIEnv, name: string, message: string) {
  if (!env.OPENAI_API_KEY) throw new Error('OpenAI fallback is not configured');
  const response = await fetch('https://api.openai.com/v1/moderations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'omni-moderation-latest', input: [{ type: 'text', text: name }, { type: 'text', text: message }] }),
  });
  if (!response.ok) throw new Error('OpenAI Moderation không phản hồi.');
  const data = await response.json() as { results?: Array<{ flagged?: boolean }> };
  return Boolean(data.results?.some((result) => result.flagged));
}

async function generateStructured<T>(env: OpenAIEnv, schema: z.ZodType<T>, system: string, prompt: string): Promise<T> {
  if (!env.OPENAI_API_KEY) throw new Error('OpenAI fallback is not configured');
  const provider = createOpenAI({ apiKey: env.OPENAI_API_KEY });
  const models = [...new Set([env.OPENAI_MODEL, 'gpt-4o-mini'].filter((model): model is string => Boolean(model)))];
  let lastError: unknown;
  for (const model of models) {
    try {
      const result = await generateText({ model: provider(model), system, prompt, output: Output.object({ schema }), maxOutputTokens: 160, temperature: 0, maxRetries: 0 });
      if (result.output) return result.output;
      throw new Error('AI SDK không trả về kết quả có cấu trúc.');
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('OpenAI không phản hồi.');
}

export async function reviewWishWithOpenAI(env: OpenAIEnv, wish: { name: string; message: string }, settings: ModerationSettings): Promise<ModerationDecision> {
  if (await openAiModeration(env, wish.name, wish.message)) {
    return { name_ok: true, message_ok: false, relevant: false, spam: false, sensitive: true, needs_guard: false, reason: 'OpenAI Moderation phát hiện nội dung không an toàn.' };
  }
  return generateStructured(
    env,
    decisionSchema,
    `Bạn là bộ kiểm duyệt sổ lời chúc cưới. Đánh giá riêng tên người gửi và lời chúc.
Quy tắc tên: ${settings.namePrompt}
Quy tắc nội dung: ${settings.messagePrompt}
Chỉ relevant nếu lời nhắn dành cho Trần Đăng Khoa và Bùi Thị Thuý Duy. Từ chối tục tĩu, chửi thề, lăng mạ, quảng cáo, spam, ngoài lề, vô nghĩa và nội dung nhạy cảm.`,
    JSON.stringify(wish),
  );
}

export async function reviewNameWithOpenAI(env: OpenAIEnv, name: string, prompt: string) {
  return generateStructured(env, nameSchema, `Đánh giá tên người gửi cho sổ lời chúc cưới. ${prompt}
Từ chối tên tục tĩu, chửi thề, quảng cáo, link, spam, chuỗi vô nghĩa, xúc phạm hoặc cố tình né bộ lọc.`, name);
}
