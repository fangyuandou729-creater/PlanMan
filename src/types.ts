export type View = "dashboard" | "profile" | "plan" | "calculator" | "journal" | "settings";

export type FitnessGoal = "减脂" | "增肌" | "塑形" | "提升体能" | "维持健康";
export type Gender = "男" | "女" | "其他";
export type ExperienceLevel = "零基础" | "初级" | "中级" | "高级";
export type TrainingScene = "家庭徒手" | "家庭器械" | "健身房" | "户外" | "办公室碎片训练" | "康复低冲击";
export type IntensityPreference = "保守" | "适中" | "进阶" | "高强度";

export type UserProfile = {
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  targetBody: FitnessGoal;
  scenes: TrainingScene[];
  experience: ExperienceLevel;
  weeklyTrainingDays: number;
  sessionMinutes: number;
  intensity: IntensityPreference;
  equipment: string;
  injuries: string;
  medicalNotes: string;
  dietaryRestrictions: string;
  foodPreferences: string;
  cookingAbility: "经常做饭" | "偶尔做饭" | "基本外食";
  sleepHours: number;
  dailyActivity: "久坐" | "轻度活动" | "中度活动" | "高度活动";
};

export type LlmConfig = {
  enabled: boolean;
  apiUrl: string;
  apiKey: string;
  model: string;
};

export type ProfileAnalysis = {
  summary: string;
  bodyMetrics: {
    bmi: number;
    bmr: number;
    tdee: number;
    targetCalories: number;
    proteinGrams: number;
    carbGrams: number;
    fatGrams: number;
  };
  strengths: string[];
  risks: string[];
  strategy: string[];
};

export type Meal = {
  name: string;
  foods: string[];
  calories: number;
  protein: number;
  notes: string;
};

export type TrainingExercise = {
  name: string;
  sets: string;
  reps: string;
  recommendedWeight: string;
  userWeight: string;
  rest: string;
  notes: string;
};

export type DailyPlan = {
  day: string;
  focus: string;
  calories: number;
  meals: Meal[];
  training: TrainingExercise[];
  recovery: string;
};

export type WeeklyPlan = {
  weekLabel: string;
  overview: string;
  nutritionGuidelines: string[];
  trainingGuidelines: string[];
  days: DailyPlan[];
};

export type CalorieResult = {
  mode: "摄入" | "消耗";
  title: string;
  calories: number;
  confidence: "低" | "中" | "高";
  breakdown: string[];
  tips: string[];
};

export type DailyRecord = {
  id: string;
  date: string;
  weightKg: number;
  mood: string;
  sleepHours: number;
  soreness: number;
  completedTraining: string;
  meals: string;
  waterLiters: number;
  notes: string;
  summary?: DailySummary;
};

export type DailySummary = {
  score: number;
  intakeEstimate: number;
  burnEstimate: number;
  adherence: string;
  bodyFeedback: string;
  tomorrowAdvice: string[];
  encouragement: string;
};

export type AppState = {
  profile: UserProfile;
  llm: LlmConfig;
  analysis: ProfileAnalysis | null;
  weeklyPlan: WeeklyPlan | null;
  calculatorHistory: CalorieResult[];
  records: DailyRecord[];
  lastUpdated: string | null;
};
