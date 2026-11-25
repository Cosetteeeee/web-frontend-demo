import { useSyncExternalStore } from 'react';

const KEY = 'app:prefs';
const DEFAULTS = { lang: 'zh', background: 'white', showLogs: true };
const VALID_BG = ['white', 'grid', 'dots'];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      lang: saved.lang === 'en' ? 'en' : 'zh',
      background: VALID_BG.includes(saved.background) ? saved.background : 'white',
      showLogs: saved.showLogs !== false,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

let state = load();
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export function getPrefs() { return state; }

export function setPref(key, value) {
  state = { ...state, [key]: value };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 隐私模式忽略 */ }
  listeners.forEach((fn) => fn());
}

export function usePrefs() {
  return useSyncExternalStore(subscribe, getPrefs, getPrefs);
}
