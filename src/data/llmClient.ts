import type { CalorieResult, DailyRecord, DailySummary, LlmConfig, ProfileAnalysis, UserProfile, WeeklyPlan } from "../types";

type ChatPayload = {
  model: string;
  temperature: number;
  max_tokens: number;
  response_format?: { type: "json_object" };
  messages: Array<{ role: "system" | "user"; content: string }>;
};

const systemPrompt = `你是 PlanMan 的健身和营养规划智能体。请基于用户信息生成清晰、保守、可执行的中文建议。
你不是医生，不能替代医疗诊断。遇到疾病、伤病、疼痛、极端饮食或未成年人情况，要提醒咨询医生、营养师或专业教练。
所有回复必须是严格 JSON，不要返回 Markdown。数值允许估算，但要合理并说明不确定性。`;

export async function analyzeProfile(config: LlmConfig, profile: UserProfile): Promise<ProfileAnalysis> {
  return callJson<ProfileAnalysis>(config, "请分析用户基础信息，并返回 ProfileAnalysis JSON。", {
    profile,
    schema: {
      summary: "120-200字个人分析",
      bodyMetrics: { bmi: 0, bmr: 0, tdee: 0, targetCalories: 0, proteinGrams: 0, carbGrams: 0, fatGrams: 0 },
      strengths: ["优势，3-5条"],
      risks: ["风险或注意事项，3-5条"],
      strategy: ["接下来4周策略，4-6条"]
    }
  }, 4096);
}

export async function generateWeeklyPlan(config: LlmConfig, profile: UserProfile, analysis: ProfileAnalysis | null): Promise<WeeklyPlan> {
  return callJson<WeeklyPlan>(config, "请生成一周食谱和训练计划，训练动作必须包含推荐重量字段，饮食需考虑忌口。", {
    profile,
    analysis,
    requirements: [
      "输出7天计划",
      "每天包含早餐、午餐、晚餐，可按需包含加餐",
      "每个训练动作包含 sets、reps、recommendedWeight、rest、notes",
      "recommendedWeight 需要根据体重、经验、训练场景、器械和强度倾向给出保守区间",
      "休息日也给出恢复建议",
      "保留中文字段内容，但 JSON key 必须使用示例中的英文 key"
    ],
    schema: {
      weekLabel: "第1周",
      overview: "计划总览",
      nutritionGuidelines: ["饮食原则"],
      trainingGuidelines: ["训练原则"],
      days: [
        {
          day: "周一",
          focus: "训练重点",
          calories: 0,
          meals: [{ name: "早餐", foods: ["食物"], calories: 0, protein: 0, notes: "备注" }],
          training: [{ name: "动作", sets: "4", reps: "8-12", recommendedWeight: "推荐重量", userWeight: "", rest: "90秒", notes: "动作提示" }],
          recovery: "恢复建议"
        }
      ]
    }
  }, 12000);
}

export async function calculateCalories(config: LlmConfig, input: string, mode: "摄入" | "消耗", profile: UserProfile): Promise<CalorieResult> {
  return callJson<CalorieResult>(config, "请根据自然语言输入估算饮食摄入或运动消耗热量。", {
    mode,
    input,
    profile,
    schema: {
      mode,
      title: "简短标题",
      calories: 0,
      confidence: "低/中/高",
      breakdown: ["估算明细"],
      tips: ["建议"]
    }
  }, 3000);
}

export async function summarizeDailyRecord(config: LlmConfig, profile: UserProfile, record: DailyRecord, plan: WeeklyPlan | null): Promise<DailySummary> {
  return callJson<DailySummary>(config, "请基于用户今日记录生成每日总结。", {
    profile,
    record,
    weeklyPlan: plan,
    schema: {
      score: "0-100整数",
      intakeEstimate: "今日摄入估算大卡",
      burnEstimate: "今日运动消耗估算大卡",
      adherence: "完成度评价",
      bodyFeedback: "体重、酸痛、睡眠、状态反馈",
      tomorrowAdvice: ["明日建议，3-5条"],
      encouragement: "具体且不过度鸡血的鼓励语"
    }
  }, 4096);
}

async function callJson<T>(config: LlmConfig, instruction: string, input: unknown, maxTokens: number): Promise<T> {
  if (!config.enabled || !config.apiUrl.trim() || !config.model.trim()) {
    throw new Error("大模型配置不完整");
  }
  if (!config.apiKey.trim()) {
    throw new Error("请先在设置中填写 API Key");
  }

  const payload: ChatPayload = {
    model: config.model.trim(),
    temperature: 0.35,
    max_tokens: maxTokens,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify({ instruction, input, outputLanguage: "zh-CN" }) }
    ]
  };

  const data = await requestChatCompletion(config, payload);
  const content = data?.choices?.[0]?.message?.content ?? data?.output_text ?? data?.content;
  return parseJsonContent<T>(content);
}

async function requestChatCompletion(config: LlmConfig, basePayload: ChatPayload) {
  const url = toChatCompletionsUrl(config.apiUrl);
  const headers = buildHeaders(config);
  const modelCandidates = buildModelCandidates(basePayload.model, url);
  const errors: string[] = [];

  for (const model of modelCandidates) {
    const payload = { ...basePayload, model };
    const first = await postChatPayload(url, headers, payload);
    if (first.ok) {
      return first.data;
    }

    errors.push(`${model}: ${first.error}`);
    if (shouldRetryWithoutJsonMode(first.error)) {
      const retry = await postChatPayload(url, headers, withoutJsonMode(payload));
      if (retry.ok) {
        return retry.data;
      }
      errors.push(`${model} 无 JSON 模式: ${retry.error}`);
    }
  }

  throw new Error(`大模型请求失败：${errors.slice(0, 4).join("；")}`);
}

async function postChatPayload(url: string, headers: Record<string, string>, payload: ChatPayload) {
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload)
  });
  const text = await response.text();

  if (!response.ok) {
    return {
      ok: false as const,
      error: `${response.status} ${response.statusText}${text ? ` - ${truncate(text, 240)}` : ""}`
    };
  }

  try {
    return { ok: true as const, data: text ? JSON.parse(text) : {} };
  } catch {
    return { ok: false as const, error: `返回内容不是 JSON：${truncate(text, 160)}` };
  }
}

function withoutJsonMode(payload: ChatPayload): ChatPayload {
  const next = { ...payload };
  delete next.response_format;
  return next;
}

function shouldRetryWithoutJsonMode(error: string) {
  return /response_format|json_object|json mode|Param Incorrect/i.test(error);
}

function buildModelCandidates(model: string, providerUrl: string) {
  const trimmed = model.trim();
  const isMimoProvider = /xiaomimimo\.com/i.test(providerUrl);
  const candidates = isMimoProvider
    ? [
        "mimo-v2.5-pro",
        "xiaomi/mimo-v2.5-pro",
        "mimo-v2.5",
        "xiaomi/mimo-v2.5",
        "mimo-v2-pro",
        "xiaomi/mimo-v2-pro",
        "mimo-v2-flash",
        "xiaomi/mimo-v2-flash",
        "MiMo-V2.5-Pro",
        "MiMo-V2.5",
        "MiMo-V2-Pro"
      ]
    : [trimmed];

  if (/^mimo/i.test(trimmed) || /^xiaomi\/mimo/i.test(trimmed)) {
    if (/v2\.5-pro/i.test(trimmed)) {
      candidates.unshift("mimo-v2.5-pro", "mimo-v2-pro", "mimo-v2-flash");
    } else if (/v2\.5/i.test(trimmed)) {
      candidates.unshift("mimo-v2.5", "mimo-v2-pro", "mimo-v2-flash");
    } else if (/v2-pro/i.test(trimmed)) {
      candidates.unshift("mimo-v2-pro", "mimo-v2-flash");
    } else {
      candidates.push("mimo-v2-flash", "mimo-v2-pro");
    }
  } else {
    candidates.push(trimmed);
  }

  return Array.from(new Set(candidates.filter(Boolean)));
}

function toChatCompletionsUrl(url: string) {
  const trimmed = fixKnownProviderUrlTypos(url.trim()).replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

function fixKnownProviderUrlTypos(url: string) {
  return url.replace("xiaomimo.com", "xiaomimimo.com");
}

function buildHeaders(config: LlmConfig) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey.trim()}`
  };
}

function parseJsonContent<T>(content: unknown): T {
  if (typeof content === "object" && content !== null) {
    return content as T;
  }
  if (typeof content !== "string") {
    throw new Error("大模型没有返回可解析内容");
  }

  const trimmed = content.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "");
  return JSON.parse(trimmed) as T;
}

function truncate(value: string, length: number) {
  return value.length > length ? `${value.slice(0, length)}...` : value;
}
