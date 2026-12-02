import { createDeepSeek } from '@ai-sdk/deepseek';
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  UIMessage,
} from 'ai';

// 允许流式响应最多运行 30 秒（部署到 Vercel 时生效）
export const maxDuration = 30;

export async function POST(req: Request) {
  // 没配 key 时直接返回明确错误，而不是让前端一直转圈
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return new Response('服务端未配置 DEEPSEEK_API_KEY', { status: 500 });
  }

  const deepseek = createDeepSeek({ apiKey });

  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: deepseek('deepseek-chat'),
    messages: await convertToModelMessages(messages),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
