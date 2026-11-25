/**
 * 难点一「最长相等真前后缀」的纯逻辑。
 * next 采用开题定义：next[j] = p[0..j-1] 的最长相等真前后缀长度，next[0] = 0。
 */

/** 单串自身的 border（最长相等真前后缀）长度。 */
export function borderLength(text) {
  const n = text.length;
  for (let L = n - 1; L > 0; L -= 1) {
    if (text.slice(0, L) === text.slice(n - L)) return L;
  }
  return 0;
}

/** next[0..n]：next[j] 取 p[0..j-1] 的 border 长度。 */
export function nextArray(text) {
  const out = [0];
  for (let j = 1; j <= text.length; j += 1) out.push(borderLength(text.slice(0, j)));
  return out;
}

/**
 * 判定长度 L 的对齐：下条前 L 个字符（前缀）对 上条后 L 个字符（后缀）。
 * compared 给出逐字符比较结果，firstDiff 是第一个不相等的下标。
 */
export function judgeAlignment(text, L) {
  const n = text.length;
  const length = Math.max(0, Math.min(n, Math.round(Number(L) || 0)));
  if (length <= 0) return null;
  const prefix = text.slice(0, length);
  const suffix = text.slice(n - length);
  const compared = [...prefix].map((ch, i) => ({ a: ch, b: suffix[i], equal: ch === suffix[i] }));
  const firstDiff = compared.findIndex((item) => !item.equal);
  const equal = firstDiff < 0;
  const proper = length < n;
  return {
    L: length,
    prefix,
    suffix,
    compared,
    equal,
    proper,
    valid: equal && proper,
    firstDiff: equal ? null : firstDiff,
  };
}

/** 当前字符串下所有 1..n 的对齐结果。 */
export function allAlignments(text) {
  const out = [];
  for (let L = text.length; L >= 1; L -= 1) out.push(judgeAlignment(text, L));
  return out;
}

export function longestValid(candidates) {
  return candidates.reduce((best, item) => (!best || item.L > best.L ? item : best), null);
}
