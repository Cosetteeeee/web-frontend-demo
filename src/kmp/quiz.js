import { buildTimeline } from './engine.js';

export function generateOverlapCase(mode = 'correct', random = Math.random) {
  const alphabet = 'ABC';
  for (let attempt = 0; attempt < 240; attempt += 1) {
    const patternLength = 5 + Math.floor(random() * 3);
    let pattern = Array.from({ length: patternLength }, () => alphabet[Math.floor(random() * alphabet.length)]).join('');
    if (attempt % 3 === 0) {
      const unit = alphabet[Math.floor(random() * alphabet.length)] + alphabet[Math.floor(random() * alphabet.length)];
      pattern = (unit.repeat(3) + alphabet[Math.floor(random() * alphabet.length)]).slice(0, patternLength);
    }
    const start = Math.floor(random() * 3);
    let text = Array.from({ length: start }, () => alphabet[Math.floor(random() * alphabet.length)]).join('') + pattern;
    while (text.length < patternLength + 2 + Math.floor(random() * 3)) {
      text += alphabet[Math.floor(random() * alphabet.length)];
    }
    text = text.slice(0, 16);
    const config = { text, pattern, mode };
    const timeline = buildTimeline(config);
    const ops = new Set(timeline.steps.map((step) => step.op));
    const hasBorder = timeline.steps.at(-1).lps.some((value) => value > 0);
    if (hasBorder && ops.has('searchFallback') && ops.has(mode === 'advanceI' ? 'missed' : 'found')) return config;
  }
  return { text: 'ABABABACA', pattern: 'ABABACA', mode };
}

export function buildQuiz(config) {
  const timeline = buildTimeline(config);
  const steps = timeline.steps;
  const indexOf = (op, fallback = 0) => Math.max(0, steps.findIndex((step) => step.op === op) < 0 ? fallback : steps.findIndex((step) => step.op === op));
  const extend = steps.find((step) => step.op === 'lpsExtend') ?? steps[0];
  const extendIndex = extend.writtenLpsIndex ?? extend.k ?? 0;
  const fallback = steps.find((step) => step.op === 'searchFallback');
  const final = steps.at(-1);
  const expectedIndex = Number.isInteger(final.expectedMatchIndex) ? final.expectedMatchIndex : null;
  const resultText = final.op === 'found' ? `返回 ${expectedIndex ?? 0}` : '返回 -1';
  const resultBase = [0, 1, 2, 3].filter((value) => value !== expectedIndex);
  const resultOptions = final.op === 'found'
    ? ['返回 -1', `返回 ${Math.max(0, (expectedIndex ?? 0) + 1)}`, resultText, `返回 ${(expectedIndex ?? 0) + 2}`]
    : [`返回 ${resultBase[0]}`, `返回 ${resultBase[1]}`, resultText, `返回 ${resultBase[2]}`];
  const resultTextEn = final.op === 'found' ? `return ${expectedIndex ?? 0}` : 'return -1';
  const resultOptionsEn = final.op === 'found'
    ? ['return -1', `return ${Math.max(0, (expectedIndex ?? 0) + 1)}`, resultTextEn, `return ${(expectedIndex ?? 0) + 2}`]
    : [`return ${resultBase[0]}`, `return ${resultBase[1]}`, resultTextEn, `return ${resultBase[2]}`];

  return [
    {
      category: '定义',
      categoryEn: 'Definition',
      question: '为什么任何非空模式串都满足 lps[0] = 0？',
      questionEn: 'Why does lps[0] = 0 hold for every non-empty pattern?',
      options: ['长度为 1 时，真前缀不能覆盖整个字符串', '首字符一定不相等', 'LPS 从第二个字符才开始计算', '空串的边界长度约定为 1'],
      optionsEn: ['With length 1 a proper prefix cannot cover the whole string', 'The first characters are never equal', 'LPS starts at the second character', 'The border of an empty string is 1'],
      answer: 0,
      explanation: '真前缀不能等于整个字符串。单字符没有非空的相等真前后缀，所以边界长度只能是 0。',
      explanationEn: 'A proper prefix cannot equal the whole string. A single character has no non-empty border, so the length must be 0.',
      stepIndex: indexOf('lpsInit'),
    },
    {
      category: '建表',
      categoryEn: 'Construction',
      question: `本次匹配成功后写入 lps[${extendIndex}] = ${extend.len ?? 0}，这个数字表示什么？`,
      questionEn: `After this match the table stores lps[${extendIndex}] = ${extend.len ?? 0}. What does that number mean?`,
      options: ['模式串应移动的格数', '最长相等真前后缀的长度', '文本指针前进的次数', '文本中该字符重复出现的次数'],
      optionsEn: ['How many cells the pattern should slide', 'The length of the longest proper border', 'How many times the text pointer advanced', 'How often that character repeats in the text'],
      answer: 1,
      explanation: 'LPS 存的是之后失配时仍能复用的前缀长度，不是位移距离。',
      explanationEn: 'LPS stores how many prefix characters can be reused after a mismatch — not a shift distance.',
      stepIndex: indexOf('lpsExtend'),
    },
    {
      category: '不变量',
      categoryEn: 'Invariant',
      question: '建表失配且 len > 0，执行 len = lps[len - 1] 后，k 应该怎样变化？',
      questionEn: 'During construction, a mismatch with len > 0 triggers len = lps[len - 1]. What happens to k?',
      options: ['k 加 1', 'k 清零', 'k 保持不变，用更短边界重试', 'k 减 1'],
      optionsEn: ['k increases by 1', 'k resets to 0', 'k stays and retries with a shorter border', 'k decreases by 1'],
      answer: 2,
      explanation: '当前 pattern[k] 尚未得到结论，必须保持 k，用更短候选边界重新比较。',
      explanationEn: 'pattern[k] is still undecided, so k must stay and be compared again against a shorter candidate border.',
      stepIndex: indexOf('lpsFallback', indexOf('lpsReady')),
    },
    {
      category: '搜索',
      categoryEn: 'Search',
      question: fallback
        ? `搜索回退保留 ${fallback.retainedLength} 个字符、移动 ${fallback.shiftBy} 格时，文本下标 i = ${fallback.i} 如何变化？`
        : '搜索失配且 j > 0 时，文本下标 i 如何变化？',
      questionEn: fallback
        ? `When the fallback keeps ${fallback.retainedLength} characters and shifts ${fallback.shiftBy} cells, how does i = ${fallback.i} change?`
        : 'On a mismatch with j > 0, how does the text pointer i change?',
      options: ['回退到模式串起点', '保持不变，重试当前文本字符', '与 j 减少相同的数量', '前进到下一个文本字符'],
      optionsEn: ['Moves back to the pattern start', 'Stays put and retries the current text character', 'Decreases by the same amount as j', 'Advances to the next text character'],
      answer: 1,
      explanation: 'KMP 的关键不变量是 i 不回退；正长度回退时 i 也不增加，否则可能跳过真实匹配。',
      explanationEn: 'The key invariant is that i never moves back — and it must not advance either during a positive-length fallback, or a real match could be skipped.',
      stepIndex: indexOf('searchFallback', indexOf('searchCompare')),
    },
    {
      category: '复杂度',
      categoryEn: 'Complexity',
      question: '文本长度为 n、模式串长度为 m 时，KMP 的总体时间与辅助空间分别是多少？',
      questionEn: 'With text length n and pattern length m, what are the total time and extra space of KMP?',
      options: ['O(nm) / O(1)', 'O(n log m) / O(n)', 'O(n + m) / O(m)', 'O(m log n) / O(m)'],
      optionsEn: ['O(nm) / O(1)', 'O(n log m) / O(n)', 'O(n + m) / O(m)', 'O(m log n) / O(m)'],
      answer: 2,
      explanation: '预处理 O(m)，搜索 O(n)，LPS 表需要 O(m) 辅助空间。',
      explanationEn: 'Preprocessing is O(m), the search is O(n), and the LPS table needs O(m) extra space.',
      stepIndex: indexOf('searchInit'),
    },
    {
      category: '结果',
      categoryEn: 'Result',
      question: final.op === 'found' ? '这组输入在 Correct 变体中的返回结果是什么？' : '这组输入在当前变体中的返回结果是什么？',
      questionEn: final.op === 'found' ? 'What does this input return in the Correct variant?' : 'What does this input return in the current variant?',
      options: resultOptions,
      optionsEn: resultOptionsEn,
      answer: 2,
      explanation: final.op === 'found'
        ? `完整匹配后返回 i - j，真实匹配起点为 ${final.expectedMatchIndex}。`
        : `文本耗尽后返回 -1。真实匹配起点是 ${final.expectedMatchIndex}，错误地前进 i 跳过了必要重试。`,
      explanationEn: final.op === 'found'
        ? `A full match returns i - j; the real start is ${final.expectedMatchIndex}.`
        : `The text runs out and returns -1. The real start is ${final.expectedMatchIndex}; the buggy i += 1 skipped a needed retry.`,
      stepIndex: steps.length - 1,
    },
  ];
}
