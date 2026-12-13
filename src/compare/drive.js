/**
 * 难点三 · 接管驾驶：用户自己扮演 KMP 的回退决策。
 *
 * 一次字符比较 = 一步：
 *   - 相等 → i、j 同时前进（不需要决策，连点即可）；
 *   - 失配且 j = 0 → 只前进 i；
 *   - 失配且 j > 0 → 停下，等用户在模式串上点一格 k，决定从哪一格重新对接。
 *
 * 判定用「前缀 p[0..k-1] 是否等于文本已匹配的后缀 text[i-k..i-1]」：
 * 不等的直接拒绝并给出两段字符；相等但不是最长真前后缀的放行，但提示会跳过起点。
 * 回退太小可能让整轮搜索漏掉唯一匹配——结束时用最优 KMP 的结论比对，给出"漏匹配"。
 */
const MAX_COMPARISONS = 512;
const HISTORY_LIMIT = 60;

function snapshot(state) {
  return { ...state, history: [] };
}

/** 新的一局：位置、计数、决策记录全部归零。run 是 buildCompare 的结果。 */
export function createDrive(run) {
  return {
    run,
    i: 0,
    j: 0,
    comparisons: 0,
    view: null,
    status: 'compare',
    foundAt: null,
    missedAt: null,
    chipIndex: null,
    decisions: [],
    error: '',
    warning: '',
    history: [],
  };
}

/** 把演示第 index 次比较（frames[index]）接成一局接管态，位置与计数不回到开头。 */
function seedDrive(run, step, index) {
  const m = run.pattern.length;
  const n = run.text.length;
  const state = {
    run,
    i: step.i,
    j: step.j,
    comparisons: index + 1,
    view: { i: step.i, j: step.j, equal: step.equal },
    status: 'compare',
    foundAt: null,
    missedAt: null,
    chipIndex: null,
    decisions: [],
    error: '',
    warning: '',
    history: [],
  };
  if (step.found) {
    state.i = step.i + 1;
    state.j = m;
    state.status = 'found';
    state.foundAt = state.i - m;
    return state;
  }
  if (step.equal === false) {
    if (step.j > 0) {
      state.status = 'fallback';
      state.chipIndex = step.j - 1;
      return state;
    }
    state.i = step.i + 1;
  } else {
    state.i = step.i + 1;
    state.j = step.j + 1;
  }
  if (state.i >= n) {
    if (run.kmp.found) {
      state.status = 'missed';
      state.missedAt = run.kmp.final.align;
    } else {
      state.status = 'failed';
    }
    return state;
  }
  return driveToDecision(state);
}

/**
 * 从当前演示位置接管：续上进度并推进到当前进度之后的下一次失配，
 * 而不是回到开头。frameIndex 是演示 frames 的下标（第 frameIndex+1 次比较）。
 * 演示已结束（该帧是终态）时，回退到最近一次失配决策，让用户接管那一步。
 */
export function createDriveAt(run, frameIndex) {
  const last = run.frames.length - 1;
  const at = Math.max(0, Math.min(frameIndex, last - 1));
  const step = at >= 0 ? run.frames[at].kmp : null;
  if (step && !step.done) {
    const seeded = seedDrive(run, step, at);
    return seeded.status === 'compare' ? driveToDecision(seeded) : seeded;
  }
  for (let k = at - 1; k >= 0; k -= 1) {
    const earlier = run.frames[k].kmp;
    if (!earlier.done && earlier.equal === false && earlier.j > 0) return seedDrive(run, earlier, k);
  }
  return driveToDecision(createDrive(run));
}

/** 文本走完就结算：最优 KMP 有匹配而这一局没有，就是"漏匹配"。 */
function settle(state) {
  if (state.status !== 'compare') return state;
  const { run } = state;
  if (state.i < run.text.length) return state;
  if (run.kmp.found) {
    return { ...state, status: 'missed', missedAt: run.kmp.final.align, warning: '' };
  }
  return { ...state, status: 'failed', warning: '' };
}

/** 进行一次字符比较。 */
export function driveStep(state) {
  if (state.status !== 'compare') return state;
  const { run } = state;
  const { text, pattern } = run;
  if (state.i >= text.length) return settle(state);

  const equal = text[state.i] === pattern[state.j];
  const next = {
    ...state,
    comparisons: state.comparisons + 1,
    view: { i: state.i, j: state.j, equal },
    error: '',
    warning: '',
    history: [...state.history, snapshot(state)].slice(-HISTORY_LIMIT),
  };

  if (equal) {
    const i = state.i + 1;
    const j = state.j + 1;
    if (j >= pattern.length) {
      return { ...next, i, j, status: 'found', foundAt: i - pattern.length, chipIndex: null };
    }
    return settle({ ...next, i, j, status: 'compare' });
  }
  if (state.j === 0) {
    return settle({ ...next, i: state.i + 1, chipIndex: null });
  }
  return { ...next, status: 'fallback', chipIndex: state.j - 1 };
}

/** 自动连比，直到需要用户决策（失配且 j > 0）或整局结束。 */
export function driveToDecision(state) {
  let current = state;
  for (let guard = 0; guard < MAX_COMPARISONS; guard += 1) {
    if (current.status !== 'compare') return current;
    const next = driveStep(current);
    if (next.status !== 'compare') return next;
    current = next;
  }
  return current;
}

/** 用户点了模式串第 k 格：校验并落子。 */
export function driveChoose(state, k) {
  if (state.status !== 'fallback') return state;
  const { run } = state;
  const { text, pattern } = run;
  if (!Number.isInteger(k) || k < 0 || k >= state.j) {
    return { ...state, error: `只能在前 ${state.j} 个已匹配字符里选一格重新对接。` };
  }

  const prefix = pattern.slice(0, k);
  const suffix = text.slice(state.i - k, state.i);
  if (prefix !== suffix) {
    return {
      ...state,
      error: `这里对不上：前缀 “${prefix}” ≠ 文本 “${suffix}”。回退点的前提是这段前缀能直接复用。`,
    };
  }

  const maximal = run.lps[state.j - 1];
  const base = {
    ...state,
    j: k,
    view: { i: state.i, j: k, equal: null },
    status: 'compare',
    error: '',
    decisions: [...state.decisions, { i: state.i, j: state.j, k, maximal }],
    history: [...state.history, snapshot(state)].slice(-HISTORY_LIMIT),
  };
  if (k < maximal) {
    return settle({
      ...base,
      warning: `合法，但不是最长真前后缀：还能复用 ${maximal} 个字符，只用了 ${k} 个，可能跳过匹配起点。`,
    });
  }
  return settle({ ...base, warning: '' });
}

/** 悔一步：退回上一次比较 / 上一次决策之前。 */
export function driveUndo(state) {
  if (!state.history.length) return state;
  const previous = state.history[state.history.length - 1];
  return { ...previous, history: state.history.slice(0, -1) };
}

/**
 * 回到「等待选择回退点」的状态：选短了/漏匹配时用来重选。
 * 漏匹配时定位到最早跳过匹配的那次回退；找到但用过短回退时定位到最后一次短回退。
 * 其余情况回到最近一次回退。
 */
export function driveRewindToDecision(state) {
  let target = null;
  if (state.status === 'missed') {
    target = state.decisions.findIndex((item) => item.i - item.k > state.missedAt);
    if (target < 0) target = state.decisions.length - 1;
    if (target < 0) target = null;
  } else if (state.status === 'found') {
    for (let index = state.decisions.length - 1; index >= 0; index -= 1) {
      const item = state.decisions[index];
      if (item.k < item.maximal) { target = index; break; }
    }
  }
  let current = state;
  let fallbackState = null;
  for (let guard = 0; guard <= HISTORY_LIMIT && current.history.length; guard += 1) {
    const previous = current.history[current.history.length - 1];
    current = { ...previous, history: current.history.slice(0, -1) };
    if (previous.status !== 'fallback') continue;
    if (target === null) return current;
    if (previous.decisions.length === target) return current;
    if (fallbackState === null) fallbackState = current;
  }
  return fallbackState || state;
}

/** 把驾驶态投影成 Column 需要的 KMP 状态。 */
export function driveKmpState(state) {
  const { run, view } = state;
  const done = state.status === 'found' || state.status === 'failed' || state.status === 'missed';
  if (!view) {
    return {
      i: 0, j: 0, start: 0, align: 0, matched: 0,
      comparisons: state.comparisons, equal: null,
      fallbackTo: null, chipIndex: null, found: false, done: false,
    };
  }
  const align = Math.max(0, Math.min(run.text.length - 1, view.i - view.j));
  return {
    i: view.i,
    j: view.j,
    start: align,
    align,
    matched: state.status === 'found' ? run.pattern.length : view.j,
    comparisons: state.comparisons,
    equal: view.equal,
    fallbackTo: state.chipIndex === null ? null : run.lps[state.chipIndex],
    chipIndex: state.chipIndex,
    found: state.status === 'found',
    done,
  };
}

/**
 * 朴素栏跟着用户的比较次数走：frames 本来就是按"第 k 次比较"对齐的，
 * 所以取第 comparisons 次比较那一帧即可，不需要第二套引擎。
 */
export function naiveAt(run, comparisons) {
  if (comparisons <= 0) {
    return {
      i: 0,
      j: 0,
      start: 0,
      align: 0,
      matched: 0,
      comparisons: 0,
      equal: null,
      fallbackTo: null,
      found: false,
      done: false,
    };
  }
  const index = Math.min(comparisons - 1, run.frames.length - 1);
  return run.frames[index].naive;
}


/** 换页时把一局驾驶压成可存的纯数据（丢掉 run 与撤销栈）。 */
export function packDrive(state) {
  if (!state) return null;
  return {
    i: state.i,
    j: state.j,
    comparisons: state.comparisons,
    status: state.status,
    foundAt: state.foundAt,
    missedAt: state.missedAt,
    chipIndex: state.chipIndex,
    decisions: state.decisions,
    error: state.error,
    warning: state.warning,
    view: state.view,
  };
}

/** 还原一局驾驶：run 用当前 buildCompare 的结果重新挂上，撤销栈清空。 */
export function unpackDrive(saved, run) {
  if (!saved || !run) return null;
  return { ...saved, run, history: [] };
}
