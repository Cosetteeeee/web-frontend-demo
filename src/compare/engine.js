/**
 * 难点三：朴素匹配与 KMP 的同步对照轨迹。
 *
 * 统一的步骤单位 = 一次字符比较：
 *   - 朴素匹配：每个起点从左往右比较，失配后 start += 1，下一次比较的 i 会回退；
 *   - KMP：失配且 j > 0 时 j = lps[j - 1]、i 不动；j = 0 时只前进 i。
 *
 * 两侧轨迹长度不同，帧按「第 k 次比较」对齐；一侧先结束时保持终态。
 */

export function lpsOf(pattern) {
  const lps = new Array(pattern.length).fill(0);
  let len = 0;
  for (let k = 1; k < pattern.length;) {
    if (pattern[k] === pattern[len]) {
      len += 1;
      lps[k] = len;
      k += 1;
    } else if (len > 0) {
      len = lps[len - 1];
    } else {
      lps[k] = 0;
      k += 1;
    }
  }
  return lps;
}

function naiveTrace(text, pattern) {
  const n = text.length;
  const m = pattern.length;
  const steps = [];
  let comparisons = 0;
  let start = 0;
  let found = false;
  let foundStart = -1;

  while (start + m <= n) {
    let matched = true;
    for (let j = 0; j < m; j += 1) {
      comparisons += 1;
      const equal = text[start + j] === pattern[j];
      const step = {
        side: 'naive',
        i: start + j,
        j,
        start,
        align: start,
        comparisons,
        equal,
        matched: j,
        fallbackTo: null,
        found: false,
      };
      steps.push(step);
      if (!equal) { matched = false; break; }
      if (j === m - 1) {
        step.found = true;
        found = true;
        foundStart = start;
      }
    }
    if (found) break;
    start += 1;
  }

  const final = found
    ? { done: true, found: true, i: foundStart + m - 1, j: m - 1, start: foundStart, align: foundStart, comparisons, equal: null, matched: m, fallbackTo: null }
    : { done: true, found: false, i: Math.max(0, n - 1), j: 0, start: Math.max(0, Math.min(start, n)), align: Math.max(0, Math.min(start, n)), comparisons, equal: null, matched: 0, fallbackTo: null };

  return { side: 'naive', steps, final, found, comparisons };
}

function kmpTrace(text, pattern, lps) {
  const n = text.length;
  const m = pattern.length;
  const steps = [];
  let i = 0;
  let j = 0;
  let comparisons = 0;
  let found = false;

  while (i < n && j < m) {
    comparisons += 1;
    const equal = text[i] === pattern[j];
    const step = {
      side: 'kmp',
      i,
      j,
      start: i - j,
      align: i - j,
      comparisons,
      equal,
      matched: j,
      fallbackTo: null,
      found: false,
    };
    steps.push(step);
    if (equal) {
      i += 1;
      j += 1;
      if (j === m) {
        step.found = true;
        found = true;
      }
    } else if (j > 0) {
      const reuse = lps[j - 1];
      step.fallbackTo = reuse;
      j = reuse;
    } else {
      i += 1;
    }
  }

  const final = {
    done: true,
    found,
    i: Math.min(i, n),
    j: found ? m - 1 : j,
    start: Math.max(0, i - (found ? m : j)),
    align: Math.max(0, i - (found ? m : j)),
    comparisons,
    equal: null,
    matched: found ? m : j,
    fallbackTo: null,
  };

  return { side: 'kmp', steps, final, found, comparisons };
}

function stateAt(trace, index) {
  const step = trace.steps[index];
  if (step) return { ...step, done: false };
  return { ...trace.final };
}

export function buildCompare(text, pattern) {
  const lps = lpsOf(pattern);
  const naive = naiveTrace(text, pattern);
  const kmp = kmpTrace(text, pattern, lps);
  /* 末尾多留一帧：让两侧都落到 final（最后一格也变绿、状态改成“匹配成功”），否则最后一帧永远停在“当前比较” */
  const total = Math.max(naive.steps.length, kmp.steps.length, 1) + 1;
  const frames = [];
  for (let index = 0; index < total; index += 1) {
    frames.push({ index, naive: stateAt(naive, index), kmp: stateAt(kmp, index) });
  }
  return { text, pattern, lps, frames, naive, kmp, total };
}

/** 「推进到下次失配」：从 from 之后找第一个任一栏失配的帧。 */
export function nextMismatchFrame(frames, from) {
  for (let index = from + 1; index < frames.length; index += 1) {
    const frame = frames[index];
    if (frame.naive.equal === false || frame.kmp.equal === false) return index;
  }
  return frames.length - 1;
}
