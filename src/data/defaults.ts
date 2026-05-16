import type { AppState, LlmConfig, ProfileAnalysis, UserProfile, WeeklyPlan } from "../types";

export const defaultProfile: UserProfile = {
  name: "PlanMan 用户",
  gender: "男",
  age: 25,
  heightCm: 175,
  weightKg: 72,
  targetWeightKg: 68,
  targetBody: "塑形",
  scenes: ["健身房"],
  experience: "初级",
  weeklyTrainingDays: 4,
  sessionMinutes: 60,
  intensity: "适中",
  equipment: "哑铃、杠铃、龙门架、跑步机",
  injuries: "无",
  medicalNotes: "无",
  dietaryRestrictions: "无",
  foodPreferences: "高蛋白、少油、可接受鸡胸肉和鱼虾",
  cookingAbility: "偶尔做饭",
  sleepHours: 7,
  dailyActivity: "轻度活动"
};

export const defaultLlmConfig: LlmConfig = {
  enabled: true,
  apiUrl: "https://token-plan-cn.xiaomimimo.com/v1",
  apiKey: "",
  model: "auto"
};

export const fallbackAnalysis: ProfileAnalysis = {
  summary: "请在设置中填写 API Key 后生成个性化分析。当前展示的是本地示例，用于帮助你快速了解 PlanMan 的工作流。",
  bodyMetrics: {
    bmi: 23.5,
    bmr: 1650,
    tdee: 2200,
    targetCalories: 2000,
    proteinGrams: 130,
    carbGrams: 220,
    fatGrams: 55
  },
  strengths: ["基础信息完整", "目标较明确", "每周训练频率适中"],
  risks: ["训练重量需要循序渐进", "饮食估算存在个体误差", "如有疼痛应降低强度并咨询专业人士"],
  strategy: ["优先建立稳定训练习惯", "每周记录体重和训练重量", "以蛋白质和总热量作为饮食主线"]
};

export const fallbackWeeklyPlan: WeeklyPlan = {
  weekLabel: "第 1 周",
  overview: "示例计划：以全身训练、基础动作和稳定饮食为主。填写 API Key 后可生成更贴合个人情况的计划。",
  nutritionGuidelines: ["每日优先保证蛋白质", "训练日前后安排碳水", "外食时选择少油烹饪"],
  trainingGuidelines: ["每组保留 2 次余力", "动作质量优先于重量", "疼痛时停止相关动作"],
  days: [
    {
      day: "周一",
      focus: "上肢推拉",
      calories: 2000,
      meals: [
        { name: "早餐", foods: ["燕麦", "鸡蛋", "牛奶"], calories: 520, protein: 30, notes: "训练日保持碳水" },
        { name: "午餐", foods: ["米饭", "鸡胸肉", "西兰花"], calories: 650, protein: 45, notes: "少油烹饪" },
        { name: "晚餐", foods: ["鱼肉", "红薯", "蔬菜"], calories: 620, protein: 42, notes: "晚餐不过量" }
      ],
      training: [
        { name: "卧推", sets: "4", reps: "8-10", recommendedWeight: "20-35kg", userWeight: "", rest: "90秒", notes: "保留 2 次余力" },
        { name: "坐姿划船", sets: "4", reps: "10-12", recommendedWeight: "25-40kg", userWeight: "", rest: "75秒", notes: "肩胛后收" }
      ],
      recovery: "训练后拉伸胸背 8 分钟。"
    },
    {
      day: "周二",
      focus: "低强度有氧",
      calories: 1900,
      meals: [
        { name: "早餐", foods: ["全麦面包", "酸奶"], calories: 430, protein: 24, notes: "轻量早餐" },
        { name: "午餐", foods: ["牛肉饭", "蔬菜"], calories: 680, protein: 42, notes: "控制酱汁" },
        { name: "晚餐", foods: ["豆腐", "杂粮饭", "青菜"], calories: 560, protein: 32, notes: "补充膳食纤维" }
      ],
      training: [
        { name: "快走或椭圆机", sets: "1", reps: "35分钟", recommendedWeight: "心率 120-140", userWeight: "", rest: "-", notes: "能说短句的强度" }
      ],
      recovery: "睡前放松 10 分钟。"
    }
  ]
};

export const initialState: AppState = {
  profile: defaultProfile,
  llm: defaultLlmConfig,
  analysis: null,
  weeklyPlan: null,
  calculatorHistory: [],
  records: [],
  lastUpdated: null
};
