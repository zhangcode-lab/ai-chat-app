# AI 流式对话应用

基于 **Next.js 16 App Router + Vercel AI SDK** 的流式对话 Demo，接入 **DeepSeek** 模型。

回答不是等整段生成完才出现，而是**按 token 逐字渲染**——首个字出现的延迟从几秒降到几百毫秒。

---

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | Next.js 16（App Router） |
| 语言 | TypeScript |
| UI | React 19 + TailwindCSS 4 |
| 模型接入 | Vercel AI SDK 7（`ai`）+ `@ai-sdk/deepseek` |
| 模型 | DeepSeek `deepseek-chat` |

---

## 架构

```
浏览器 (app/page.tsx, "use client")
  │  useChat({ transport: new DefaultChatTransport({ api: '/api/chat' }) })
  │  ① POST /api/chat  { messages }
  ▼
Route Handler (app/api/chat/route.ts, 服务端)
  │  ② createDeepSeek({ apiKey }) → streamText()
  │  ③ createUIMessageStreamResponse() 把流式结果包成 Response
  ▼
浏览器
     ④ useChat 消费流，message.parts 逐字追加 → 渲染
```

**API Key 只存在于服务端**：`route.ts` 运行在 Node 环境，从 `process.env` 读取；
浏览器只拿到已经生成的文本流，拿不到 key。

---

## 实现要点

### 1. 流式响应

服务端用 `streamText()` 拿到的不是一段字符串，而是**一个流**：

```ts
const result = streamText({ model: deepseek('deepseek-chat'), messages });
return createUIMessageStreamResponse({
  stream: toUIMessageStream({ stream: result.stream }),
});
```

浏览器端 `useChat` 直接消费这个流，`messages` 里的文本会不断追加，所以画面是逐字出现的。

### 2. 消息结构

AI SDK 7 里一条消息不是 `{ role, content }`，而是 `{ role, parts }`——
一次回复可能同时包含文本、工具调用等多种片段。所以渲染时要遍历 `parts`：

```tsx
message.parts.map((part, index) =>
  part.type === 'text' ? <span key={index}>{part.text}</span> : null,
)
```

### 3. 交互细节

- **自动滚动**：`useEffect` 监听 `messages`，每次更新把消息区滚到底部，否则长对话看不到新回复
- **发送中禁用**：`status !== 'ready'` 时按钮置灰，避免重复提交
- **失败可见**：`useChat` 返回的 `error` 直接显示在页面上，而不是静默失败
- **空状态**：没有消息时给一句提示，避免一片空白

---

## 本地运行

```bash
npm install

# 新建 .env.local（内容见 .env.example），填入你的 DeepSeek Key
# DEEPSEEK_API_KEY=sk-xxxxxxxx

npm run dev
# 打开 http://localhost:3000
```

> `.env.local` 已被 `.gitignore` 忽略，不会进入仓库。

---

## 已知不足

- **未部署到公网**，目前只能本地运行
- 对话历史不持久化，刷新即丢
- 没有登录与调用限流
- 没有「停止生成」按钮，正在输出的回答无法中断
- 没有多轮上下文长度控制（对话很长时会把全部历史发给模型）

---

## 后续计划

- [ ] 部署到 Vercel，提供在线 Demo
- [ ] 对话历史持久化（localStorage → 数据库）
- [ ] 增加「停止生成」与重新生成
- [ ] 多模型切换（利用 AI SDK 的 provider 抽象）
- [ ] 对话历史长度截断策略

---

## 目录结构

```
ai-chat-app/
├── app/
│   ├── api/chat/route.ts   POST /api/chat：接收消息，调用 DeepSeek，返回流
│   ├── layout.tsx          根布局与页面 metadata
│   ├── page.tsx            对话界面：输入框、消息列表、错误提示
│   └── globals.css         Tailwind 引入与基础变量
├── public/                 静态资源
├── .env.example            环境变量示例（复制为 .env.local）
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 开发记录

| 提交 | 内容 |
|---|---|
| Initial commit | `create-next-app` 脚手架 |
| UI 骨架 | 输入框、消息列表、空状态 |
| 完成 AI 流式对话功能 | 接入 AI SDK + DeepSeek，实现流式渲染 |
