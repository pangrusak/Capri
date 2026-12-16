// Free NVIDIA NIM (build.nvidia.com) provider: OpenAI-compatible chat completions.
// Used when NVIDIA_API_KEY is set; Gemini remains the fallback when it is not.

export const DEFAULT_NVIDIA_MODEL = "qwen/qwen4-35b-a3b";

const NVIDIA_CHAT_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

export type NvidiaMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: any;
  tool_calls?: any[];
  tool_call_id?: string;
};

export type NvidiaToolCall = {
  id: string;
  name: string;
  args: Record<string, any>;
  rawArguments: string;
};

function toJsonSchema(schema: any): any {
  if (!schema || typeof schema !== "object") return schema;
  const out: any = {};
  if (schema.type) out.type = String(schema.type).toLowerCase();
  if (schema.description) out.description = schema.description;
  if (schema.enum) out.enum = schema.enum;
  if (schema.properties) {
    out.properties = {};
    for (const [key, value] of Object.entries(schema.properties)) {
      out.properties[key] = toJsonSchema(value);
    }
    if (Array.isArray(schema.required) && schema.required.length > 0) {
      out.required = schema.required;
    }
  }
  if (schema.items) out.items = toJsonSchema(schema.items);
  return out;
}

// Gemini functionDeclarations use uppercase types ("OBJECT", "STRING", ...); OpenAI tools need JSON Schema.
export function geminiDeclarationsToOpenAiTools(declarations: any[]): any[] {
  return (declarations || []).map((decl) => ({
    type: "function",
    function: {
      name: decl.name,
      description: decl.description || "",
      parameters: decl.parameters ? toJsonSchema(decl.parameters) : { type: "object", properties: {} },
    },
  }));
}

export async function callNvidiaChat(opts: {
  apiKey?: string;
  model?: string;
  messages: NvidiaMessage[];
  tools?: any[];
  temperature?: number;
  maxTokens?: number;
}) {
  const apiKey = opts.apiKey || process.env.NVIDIA_API_KEY;
  if (!apiKey) throw new Error("NVIDIA_API_KEY is not configured");

  const payload: Record<string, any> = {
    model: opts.model || process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL,
    messages: opts.messages,
    max_tokens: opts.maxTokens ?? 1024,
    temperature: opts.temperature ?? 0.4,
    stream: false,
  };
  if (opts.tools && opts.tools.length > 0) {
    payload.tools = geminiDeclarationsToOpenAiTools(opts.tools);
    payload.tool_choice = "auto";
  }

  const res = await fetch(NVIDIA_CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`NVIDIA API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const message = data?.choices?.[0]?.message || {};
  const rawCalls: any[] = Array.isArray(message.tool_calls) ? message.tool_calls : [];

  const toolCalls: NvidiaToolCall[] = rawCalls.map((tc, index) => {
    const raw = tc?.function?.arguments ?? "{}";
    const rawArguments = typeof raw === "string" ? raw : JSON.stringify(raw);
    let args: Record<string, any> = {};
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (parsed && typeof parsed === "object") args = parsed;
    } catch {
      args = {};
    }
    return {
      id: tc?.id || `call_${index}`,
      name: tc?.function?.name || "",
      args,
      rawArguments,
    };
  });

  return {
    content: typeof message.content === "string" ? message.content : "",
    toolCalls,
  };
}

export function parseJsonLoose(text: string): any {
  const cleaned = (text || "").replace(/```json\s*|\s*```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.search(/[\[{]/);
    if (start === -1) throw new Error("Model did not return JSON");
    const openChar = cleaned[start];
    const closeChar = openChar === "{" ? "}" : "]";
    const end = cleaned.lastIndexOf(closeChar);
    if (end <= start) throw new Error("Model returned incomplete JSON");
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

// Single-shot JSON completion (no tools) used by lib/ai.ts and voice commands.
export async function nvidiaJsonCompletion(opts: {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
}): Promise<any> {
  const res = await callNvidiaChat({
    model: opts.model,
    messages: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ],
    temperature: opts.temperature ?? 0.2,
    maxTokens: opts.maxTokens ?? 2048,
  });
  return parseJsonLoose(res.content);
}

// Adapter that gives the chat route a Gemini-like `sendMessage` handle on top of NVIDIA.
// It tracks the pending tool call so the route's follow-up text is sent back as a `tool` message.
export function createNvidiaChat(opts: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  functionDeclarations: any[];
  history: { role: string; parts: { text: string }[] }[];
}) {
  const messages: NvidiaMessage[] = [
    { role: "system", content: opts.systemInstruction },
    ...opts.history.map((msg) => ({
      role: (msg.role === "model" ? "assistant" : "user") as NvidiaMessage["role"],
      content: msg.parts.map((p) => p.text).join("\n"),
    })),
  ];
  let pendingToolCall: { id: string } | null = null;

  async function complete(withTools: boolean) {
    const res = await callNvidiaChat({
      apiKey: opts.apiKey,
      model: opts.model,
      messages,
      tools: withTools ? opts.functionDeclarations : undefined,
    });
    const text = res.content || "";
    const call = res.toolCalls.find((c) => c.name);

    if (call) {
      messages.push({
        role: "assistant",
        content: text || null,
        tool_calls: [
          {
            id: call.id,
            type: "function",
            function: { name: call.name, arguments: call.rawArguments },
          },
        ],
      });
      pendingToolCall = { id: call.id };
      return {
        response: {
          functionCalls: () => [{ name: call.name, args: call.args }],
          text: () => text,
        },
      };
    }

    messages.push({ role: "assistant", content: text });
    return {
      response: {
        functionCalls: () => undefined,
        text: () => text,
      },
    };
  }

  return {
    async sendMessage(input: string | { text: string }[]) {
      const text = typeof input === "string" ? input : input.map((p) => p?.text || "").join("\n");
      if (pendingToolCall) {
        messages.push({ role: "tool", tool_call_id: pendingToolCall.id, content: text });
        pendingToolCall = null;
        return complete(false);
      }
      messages.push({ role: "user", content: text });
      return complete(true);
    },
  };
}
