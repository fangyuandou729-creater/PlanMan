import type { AppState } from "../types";
import { initialState } from "./defaults";

const storageKey = "planman-state-v1";

export function loadState(): AppState {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) {
      return initialState;
    }

    const parsed = JSON.parse(stored) as Partial<AppState>;
    return {
      ...initialState,
      ...parsed,
      profile: { ...initialState.profile, ...(parsed.profile ?? {}) },
      llm: { ...initialState.llm, ...(parsed.llm ?? {}) },
      calculatorHistory: Array.isArray(parsed.calculatorHistory) ? parsed.calculatorHistory : [],
      records: Array.isArray(parsed.records) ? parsed.records : []
    };
  } catch {
    return initialState;
  }
}

export function saveState(state: AppState) {
  window.localStorage.setItem(storageKey, JSON.stringify(state));
}
