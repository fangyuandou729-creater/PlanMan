import React from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Apple,
  BarChart3,
  Bot,
  CalendarDays,
  Dumbbell,
  Flame,
  HeartPulse,
  NotebookPen,
  Save,
  Settings,
  Sparkles,
  UserRound
} from "lucide-react";
import "./styles.css";
import type {
  CalorieResult,
  DailyRecord,
  ExperienceLevel,
  FitnessGoal,
  Gender,
  IntensityPreference,
  TrainingExercise,
  TrainingScene,
  UserProfile,
  View
} from "./types";
import { fallbackAnalysis, fallbackWeeklyPlan } from "./data/defaults";
import { loadState, saveState } from "./data/storage";
import { analyzeProfile, calculateCalories, generateWeeklyPlan, summarizeDailyRecord } from "./data/llmClient";

const scenes: TrainingScene[] = ["家庭徒手", "家庭器械", "健身房", "户外", "办公室碎片训练", "康复低冲击"];
const goals: FitnessGoal[] = ["减脂", "增肌", "塑形", "提升体能", "维持健康"];
const genders: Gender[] = ["男", "女", "其他"];
const experiences: ExperienceLevel[] = ["零基础", "初级", "中级", "高级"];
const intensities: IntensityPreference[] = ["保守", "适中", "进阶", "高强度"];

function App() {
  const [state, setState] = React.useState(loadState);
  const [view, setView] = React.useState<View>("dashboard");
  const [busy, setBusy] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [calorieInput, setCalorieInput] = React.useState("米饭一碗、鸡胸肉150g、炒青菜一份");
  const [calorieMode, setCalorieMode] = React.useState<"摄入" | "消耗">("摄入");
  const [recordDraft, setRecordDraft] = React.useState(createRecordDraft(state.profile));

  React.useEffect(() => {
    saveState(state);
  }, [state]);

  const analysis = state.analysis ?? fallbackAnalysis;
  const weeklyPlan = state.weeklyPlan ?? fallbackWeeklyPlan;

  function patchState(patch: Partial<typeof state>) {
    setState((current) => ({ ...current, ...patch, lastUpdated: new Date().toISOString() }));
  }

  function updateProfile<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    patchState({ profile: { ...state.profile, [key]: value } });
  }

  async function runAnalysis() {
    setBusy("analysis");
    setNotice("");
    try {
      const nextAnalysis = await analyzeProfile(state.llm, state.profile);
      patchState({ analysis: nextAnalysis });
      setNotice("个人分析已更新。");
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function runWeeklyPlan() {
    setBusy("plan");
    setNotice("");
    try {
      const nextPlan = await generateWeeklyPlan(state.llm, state.profile, state.analysis);
      patchState({ weeklyPlan: nextPlan });
      setNotice("本周食谱和训练计划已生成。");
      setView("plan");
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function runCalorieTool() {
    if (!calorieInput.trim()) {
      setNotice("请先输入饮食或运动内容。");
      return;
    }
    setBusy("calorie");
    setNotice("");
    try {
      const result = await calculateCalories(state.llm, calorieInput, calorieMode, state.profile);
      patchState({ calculatorHistory: [result, ...state.calculatorHistory].slice(0, 12) });
      setNotice("热量估算完成。");
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function saveRecord(withSummary: boolean) {
    setBusy(withSummary ? "summary" : "record");
    setNotice("");
    try {
      const record: DailyRecord = { ...recordDraft, id: recordDraft.id || crypto.randomUUID() };
      const savedRecord = withSummary
        ? { ...record, summary: await summarizeDailyRecord(state.llm, state.profile, record, state.weeklyPlan) }
        : record;
      patchState({ records: [savedRecord, ...state.records.filter((item) => item.id !== savedRecord.id)].slice(0, 60) });
      setRecordDraft(createRecordDraft(state.profile));
      setNotice(withSummary ? "每日记录和 AI 总结已保存。" : "每日记录已保存。");
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  function updateExerciseWeight(dayIndex: number, exerciseIndex: number, value: string) {
    if (!state.weeklyPlan) {
      const next = structuredClone(fallbackWeeklyPlan);
      next.days[dayIndex].training[exerciseIndex].userWeight = value;
      patchState({ weeklyPlan: next });
      return;
    }
    const next = structuredClone(state.weeklyPlan);
    next.days[dayIndex].training[exerciseIndex].userWeight = value;
    patchState({ weeklyPlan: next });
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="/assets/app-icon.png" alt="PlanMan" />
          <div>
            <strong>PlanMan</strong>
            <span>AI 健身管家</span>
          </div>
        </div>
        <nav>
          <NavButton active={view === "dashboard"} icon={<BarChart3 size={18} />} label="总览" onClick={() => setView("dashboard")} />
          <NavButton active={view === "profile"} icon={<UserRound size={18} />} label="个人信息" onClick={() => setView("profile")} />
          <NavButton active={view === "plan"} icon={<CalendarDays size={18} />} label="周计划" onClick={() => setView("plan")} />
          <NavButton active={view === "calculator"} icon={<Flame size={18} />} label="热量工具" onClick={() => setView("calculator")} />
          <NavButton active={view === "journal"} icon={<NotebookPen size={18} />} label="每日记录" onClick={() => setView("journal")} />
          <NavButton active={view === "settings"} icon={<Settings size={18} />} label="设置" onClick={() => setView("settings")} />
        </nav>
        <div className="safety">
          <HeartPulse size={18} />
          <p>PlanMan 提供健身与饮食参考，不替代医疗诊断。若有疾病、伤病或疼痛，请咨询医生或专业教练。</p>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <span className="eyebrow">{viewTitle(view)}</span>
            <h1>{state.profile.name} 的训练计划</h1>
          </div>
          <div className="actions">
            <button onClick={runAnalysis} disabled={!!busy}><Sparkles size={17} />生成分析</button>
            <button className="primary" onClick={runWeeklyPlan} disabled={!!busy}><Bot size={17} />生成周计划</button>
          </div>
        </header>

        {notice && <div className={notice.includes("失败") || notice.includes("请先") ? "notice warning" : "notice"}>{notice}</div>}
        {busy && <div className="busy">PlanMan 正在思考：{busyLabel(busy)}</div>}

        {view === "dashboard" && <Dashboard analysis={analysis} profile={state.profile} onProfile={() => setView("profile")} onPlan={() => setView("plan")} />}
        {view === "profile" && <ProfileView profile={state.profile} updateProfile={updateProfile} />}
        {view === "plan" && <PlanView plan={weeklyPlan} updateExerciseWeight={updateExerciseWeight} />}
        {view === "calculator" && (
          <CalculatorView
            input={calorieInput}
            mode={calorieMode}
            history={state.calculatorHistory}
            busy={busy === "calorie"}
            setInput={setCalorieInput}
            setMode={setCalorieMode}
            run={runCalorieTool}
          />
        )}
        {view === "journal" && (
          <JournalView
            draft={recordDraft}
            records={state.records}
            setDraft={setRecordDraft}
            saveRecord={saveRecord}
            busy={busy}
          />
        )}
        {view === "settings" && (
          <SettingsView
            apiKey={state.llm.apiKey}
            onApiKey={(apiKey) => patchState({ llm: { ...state.llm, apiKey } })}
          />
        )}
      </section>
    </main>
  );
}

function Dashboard({ analysis, profile, onProfile, onPlan }: { analysis: typeof fallbackAnalysis; profile: UserProfile; onProfile: () => void; onPlan: () => void }) {
  return (
    <div className="dashboard">
      <section className="hero-panel">
        <div>
          <span className="eyebrow">目标：{profile.targetBody}</span>
          <h2>{analysis.summary}</h2>
          <div className="hero-actions">
            <button onClick={onProfile}><UserRound size={17} />完善信息</button>
            <button className="primary" onClick={onPlan}><CalendarDays size={17} />查看计划</button>
          </div>
        </div>
        <div className="metric-ring">
          <strong>{analysis.bodyMetrics.targetCalories}</strong>
          <span>目标 kcal/日</span>
        </div>
      </section>

      <section className="metrics-grid">
        <Metric label="BMI" value={analysis.bodyMetrics.bmi.toFixed(1)} />
        <Metric label="基础代谢" value={`${analysis.bodyMetrics.bmr} kcal`} />
        <Metric label="日消耗" value={`${analysis.bodyMetrics.tdee} kcal`} />
        <Metric label="蛋白质" value={`${analysis.bodyMetrics.proteinGrams} g`} />
      </section>

      <section className="three-columns">
        <InfoList title="优势" icon={<Activity size={18} />} items={analysis.strengths} />
        <InfoList title="注意事项" icon={<HeartPulse size={18} />} items={analysis.risks} />
        <InfoList title="执行策略" icon={<Dumbbell size={18} />} items={analysis.strategy} />
      </section>
    </div>
  );
}

function ProfileView({ profile, updateProfile }: { profile: UserProfile; updateProfile: <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => void }) {
  return (
    <div className="form-view">
      <section>
        <h2><UserRound size={20} />基础信息</h2>
        <div className="form-grid">
          <Field label="昵称"><input value={profile.name} onChange={(event) => updateProfile("name", event.target.value)} /></Field>
          <Field label="性别"><Select value={profile.gender} options={genders} onChange={(value) => updateProfile("gender", value as Gender)} /></Field>
          <Field label="年龄"><NumberInput value={profile.age} onChange={(value) => updateProfile("age", value)} /></Field>
          <Field label="身高 cm"><NumberInput value={profile.heightCm} onChange={(value) => updateProfile("heightCm", value)} /></Field>
          <Field label="当前体重 kg"><NumberInput value={profile.weightKg} onChange={(value) => updateProfile("weightKg", value)} /></Field>
          <Field label="目标体重 kg"><NumberInput value={profile.targetWeightKg} onChange={(value) => updateProfile("targetWeightKg", value)} /></Field>
          <Field label="目标身材"><Select value={profile.targetBody} options={goals} onChange={(value) => updateProfile("targetBody", value as FitnessGoal)} /></Field>
          <Field label="训练经验"><Select value={profile.experience} options={experiences} onChange={(value) => updateProfile("experience", value as ExperienceLevel)} /></Field>
        </div>
      </section>

      <section>
        <h2><Dumbbell size={20} />训练条件</h2>
        <div className="scene-grid">
          {scenes.map((scene) => (
            <label key={scene} className={profile.scenes.includes(scene) ? "chip selected" : "chip"}>
              <input
                type="checkbox"
                checked={profile.scenes.includes(scene)}
                onChange={(event) => {
                  const next = event.target.checked ? [...profile.scenes, scene] : profile.scenes.filter((item) => item !== scene);
                  updateProfile("scenes", next.length ? next : ["家庭徒手"]);
                }}
              />
              {scene}
            </label>
          ))}
        </div>
        <div className="form-grid">
          <Field label="每周训练天数"><NumberInput value={profile.weeklyTrainingDays} min={1} max={7} onChange={(value) => updateProfile("weeklyTrainingDays", value)} /></Field>
          <Field label="单次训练分钟"><NumberInput value={profile.sessionMinutes} min={15} max={150} onChange={(value) => updateProfile("sessionMinutes", value)} /></Field>
          <Field label="强度倾向"><Select value={profile.intensity} options={intensities} onChange={(value) => updateProfile("intensity", value as IntensityPreference)} /></Field>
          <Field label="日常活动"><Select value={profile.dailyActivity} options={["久坐", "轻度活动", "中度活动", "高度活动"]} onChange={(value) => updateProfile("dailyActivity", value as UserProfile["dailyActivity"])} /></Field>
        </div>
        <Field label="可用器械"><textarea value={profile.equipment} onChange={(event) => updateProfile("equipment", event.target.value)} /></Field>
        <Field label="伤病或动作禁忌"><textarea value={profile.injuries} onChange={(event) => updateProfile("injuries", event.target.value)} /></Field>
        <Field label="健康备注"><textarea value={profile.medicalNotes} onChange={(event) => updateProfile("medicalNotes", event.target.value)} /></Field>
      </section>

      <section>
        <h2><Apple size={20} />饮食偏好</h2>
        <div className="form-grid">
          <Field label="做饭条件"><Select value={profile.cookingAbility} options={["经常做饭", "偶尔做饭", "基本外食"]} onChange={(value) => updateProfile("cookingAbility", value as UserProfile["cookingAbility"])} /></Field>
          <Field label="睡眠小时"><NumberInput value={profile.sleepHours} min={3} max={12} onChange={(value) => updateProfile("sleepHours", value)} /></Field>
        </div>
        <Field label="忌口/过敏/宗教饮食"><textarea value={profile.dietaryRestrictions} onChange={(event) => updateProfile("dietaryRestrictions", event.target.value)} /></Field>
        <Field label="口味偏好和预算"><textarea value={profile.foodPreferences} onChange={(event) => updateProfile("foodPreferences", event.target.value)} /></Field>
      </section>
    </div>
  );
}

function PlanView({ plan, updateExerciseWeight }: { plan: typeof fallbackWeeklyPlan; updateExerciseWeight: (dayIndex: number, exerciseIndex: number, value: string) => void }) {
  return (
    <div className="plan-view">
      <section className="plan-overview">
        <div>
          <span className="eyebrow">{plan.weekLabel}</span>
          <h2>{plan.overview}</h2>
        </div>
        <InfoList title="饮食原则" icon={<Apple size={18} />} items={plan.nutritionGuidelines} />
        <InfoList title="训练原则" icon={<Dumbbell size={18} />} items={plan.trainingGuidelines} />
      </section>
      <div className="day-list">
        {plan.days.map((day, dayIndex) => (
          <article className="day-panel" key={`${day.day}-${dayIndex}`}>
            <div className="day-head">
              <div>
                <span>{day.day}</span>
                <h3>{day.focus}</h3>
              </div>
              <strong>{day.calories} kcal</strong>
            </div>
            <div className="meal-grid">
              {day.meals.map((meal) => (
                <div className="meal" key={meal.name}>
                  <b>{meal.name}</b>
                  <p>{meal.foods.join(" / ")}</p>
                  <span>{meal.calories} kcal · 蛋白 {meal.protein}g</span>
                  <small>{meal.notes}</small>
                </div>
              ))}
            </div>
            <div className="exercise-table">
              {day.training.map((exercise, exerciseIndex) => (
                <ExerciseRow
                  key={`${exercise.name}-${exerciseIndex}`}
                  exercise={exercise}
                  onWeight={(value) => updateExerciseWeight(dayIndex, exerciseIndex, value)}
                />
              ))}
            </div>
            <p className="recovery">{day.recovery}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function ExerciseRow({ exercise, onWeight }: { exercise: TrainingExercise; onWeight: (value: string) => void }) {
  return (
    <div className="exercise-row">
      <div>
        <b>{exercise.name}</b>
        <span>{exercise.sets} 组 · {exercise.reps} · 休息 {exercise.rest}</span>
      </div>
      <div>
        <span>推荐：{exercise.recommendedWeight}</span>
        <input value={exercise.userWeight} onChange={(event) => onWeight(event.target.value)} placeholder="我的重量" />
      </div>
      <small>{exercise.notes}</small>
    </div>
  );
}

function CalculatorView(props: {
  input: string;
  mode: "摄入" | "消耗";
  history: CalorieResult[];
  busy: boolean;
  setInput: (value: string) => void;
  setMode: (value: "摄入" | "消耗") => void;
  run: () => void;
}) {
  return (
    <div className="tool-view">
      <section className="calculator">
        <h2><Flame size={20} />热量计算工具</h2>
        <div className="segmented">
          <button className={props.mode === "摄入" ? "active" : ""} onClick={() => props.setMode("摄入")}>饮食摄入</button>
          <button className={props.mode === "消耗" ? "active" : ""} onClick={() => props.setMode("消耗")}>运动消耗</button>
        </div>
        <textarea value={props.input} onChange={(event) => props.setInput(event.target.value)} placeholder="例如：米饭一碗、鸡胸肉150g；或 跑步30分钟，配速6分半" />
        <button className="primary" onClick={props.run} disabled={props.busy}><Bot size={17} />估算热量</button>
      </section>
      <section className="history">
        <h2>历史估算</h2>
        {props.history.length === 0 ? <p className="empty">暂无记录，输入饮食或运动后开始估算。</p> : props.history.map((item, index) => (
          <article className="result-card" key={`${item.title}-${index}`}>
            <div>
              <span>{item.mode}</span>
              <strong>{item.title}</strong>
            </div>
            <b>{item.calories} kcal</b>
            <p>{item.breakdown.join("；")}</p>
            <small>置信度：{item.confidence} · {item.tips.join(" / ")}</small>
          </article>
        ))}
      </section>
    </div>
  );
}

function JournalView({ draft, records, setDraft, saveRecord, busy }: {
  draft: DailyRecord;
  records: DailyRecord[];
  setDraft: React.Dispatch<React.SetStateAction<DailyRecord>>;
  saveRecord: (withSummary: boolean) => void;
  busy: string;
}) {
  const patchDraft = <K extends keyof DailyRecord>(key: K, value: DailyRecord[K]) => setDraft((current) => ({ ...current, [key]: value }));
  return (
    <div className="journal-view">
      <section className="record-form">
        <h2><NotebookPen size={20} />今日记录</h2>
        <div className="form-grid">
          <Field label="日期"><input type="date" value={draft.date} onChange={(event) => patchDraft("date", event.target.value)} /></Field>
          <Field label="体重 kg"><NumberInput value={draft.weightKg} onChange={(value) => patchDraft("weightKg", value)} /></Field>
          <Field label="睡眠小时"><NumberInput value={draft.sleepHours} onChange={(value) => patchDraft("sleepHours", value)} /></Field>
          <Field label="饮水 L"><NumberInput value={draft.waterLiters} onChange={(value) => patchDraft("waterLiters", value)} /></Field>
          <Field label="酸痛 0-10"><NumberInput value={draft.soreness} min={0} max={10} onChange={(value) => patchDraft("soreness", value)} /></Field>
          <Field label="心情/状态"><input value={draft.mood} onChange={(event) => patchDraft("mood", event.target.value)} /></Field>
        </div>
        <Field label="完成训练"><textarea value={draft.completedTraining} onChange={(event) => patchDraft("completedTraining", event.target.value)} /></Field>
        <Field label="今日饮食"><textarea value={draft.meals} onChange={(event) => patchDraft("meals", event.target.value)} /></Field>
        <Field label="其他备注"><textarea value={draft.notes} onChange={(event) => patchDraft("notes", event.target.value)} /></Field>
        <div className="actions">
          <button onClick={() => saveRecord(false)} disabled={!!busy}><Save size={17} />保存记录</button>
          <button className="primary" onClick={() => saveRecord(true)} disabled={!!busy}><Sparkles size={17} />保存并总结</button>
        </div>
      </section>

      <section className="record-list">
        <h2>记录回顾</h2>
        {records.length === 0 ? <p className="empty">今天开始记录，PlanMan 会逐渐理解你的节奏。</p> : records.map((record) => (
          <article className="record-card" key={record.id}>
            <div className="day-head">
              <div>
                <span>{record.date}</span>
                <h3>{record.mood || "今日状态"}</h3>
              </div>
              <strong>{record.weightKg} kg</strong>
            </div>
            <p>{record.completedTraining}</p>
            {record.summary && (
              <div className="summary-box">
                <b>{record.summary.score} 分 · {record.summary.adherence}</b>
                <p>{record.summary.bodyFeedback}</p>
                <small>{record.summary.tomorrowAdvice.join(" / ")}</small>
                <em>{record.summary.encouragement}</em>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}

function SettingsView({ apiKey, onApiKey }: { apiKey: string; onApiKey: (value: string) => void }) {
  return (
    <div className="settings-view">
      <section>
        <h2><Bot size={20} />大模型设置</h2>
        <p className="muted">PlanMan 已内置与参考项目一致的 Base URL 和模型候选，只需要填写 API Key。</p>
        <Field label="API Key">
          <input type="password" value={apiKey} onChange={(event) => onApiKey(event.target.value)} placeholder="sk-..." />
        </Field>
        <div className="model-help">
          <b>默认接口</b>
          <span>https://token-plan-cn.xiaomimimo.com/v1</span>
          <b>模型</b>
          <span>auto，自动尝试 MiMo 候选模型</span>
        </div>
      </section>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return <button className={active ? "active" : ""} onClick={onClick}>{icon}{label}</button>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong></div>;
}

function InfoList({ title, icon, items }: { title: string; icon: React.ReactNode; items: string[] }) {
  return (
    <article className="info-list">
      <h3>{icon}{title}</h3>
      <ul>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
    </article>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function Select({ value, options, onChange }: { value: string; options: readonly string[]; onChange: (value: string) => void }) {
  return <select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>;
}

function NumberInput({ value, min, max, onChange }: { value: number; min?: number; max?: number; onChange: (value: number) => void }) {
  return <input type="number" value={value} min={min} max={max} onChange={(event) => onChange(Number(event.target.value))} />;
}

function createRecordDraft(profile: UserProfile): DailyRecord {
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString().slice(0, 10),
    weightKg: profile.weightKg,
    mood: "精神不错",
    sleepHours: profile.sleepHours,
    soreness: 2,
    completedTraining: "",
    meals: "",
    waterLiters: 2,
    notes: ""
  };
}

function viewTitle(view: View) {
  const titles: Record<View, string> = {
    dashboard: "Dashboard",
    profile: "Profile",
    plan: "Weekly Plan",
    calculator: "Calorie Tool",
    journal: "Daily Journal",
    settings: "Settings"
  };
  return titles[view];
}

function busyLabel(key: string) {
  const labels: Record<string, string> = {
    analysis: "分析个人情况",
    plan: "生成周计划",
    calorie: "估算热量",
    summary: "总结今日记录",
    record: "保存记录"
  };
  return labels[key] ?? "处理中";
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "操作失败，请稍后重试";
}

createRoot(document.getElementById("root")!).render(<App />);
