const PYTHON_LPS = [
  [null, 'def build_lps(pattern):'],
  [null, '    m = len(pattern)'],
  [null, '    lps = [0] * m'],
  [null, '    k = 0'],
  ['lpsInit', '    i = 1'],
  [null, '    while i < m:'],
  ['lpsCompare', '        if pattern[i] == pattern[k]:'],
  ['lpsExtend', '            k += 1'],
  ['lpsExtend', '            lps[i] = k'],
  [null, '            i += 1'],
  [null, '        elif k > 0:'],
  ['lpsFallback', '            k = lps[k - 1]'],
  [null, '        else:'],
  ['lpsZero', '            lps[i] = 0'],
  [null, '            i += 1'],
  ['lpsReady', '    return lps'],
];

const PYTHON_SEARCH_CORRECT = [
  [null, ''],
  [null, ''],
  [null, 'def kmp_search(text, pattern):'],
  [null, '    lps = build_lps(pattern)'],
  [null, '    i = 0'],
  ['searchInit', '    j = 0'],
  [null, '    while i < len(text):'],
  ['searchCompare', '        if text[i] == pattern[j]:'],
  [null, '            i += 1'],
  ['searchAdvance', '            j += 1'],
  [null, '            if j == len(pattern):'],
  [['found', 'wrongMatch'], '                return i - j'],
  [null, '        elif j > 0:'],
  ['searchFallback', '            j = lps[j - 1]'],
  [null, '        else:'],
  ['searchSkip', '            i += 1  # only slide the text when j == 0'],
  [['notFound', 'missed'], '    return -1'],
];

const PYTHON_SEARCH_ADVANCE_I = [
  [null, ''],
  [null, ''],
  [null, 'def kmp_search_advance_i(text, pattern):'],
  [null, '    lps = build_lps(pattern)'],
  [null, '    i = 0'],
  ['searchInit', '    j = 0'],
  [null, '    while i < len(text):'],
  ['searchCompare', '        if text[i] == pattern[j]:'],
  [null, '            i += 1'],
  ['searchAdvance', '            j += 1'],
  [null, '            if j == len(pattern):'],
  [['found', 'wrongMatch'], '                return i - j'],
  [null, '        elif j > 0:'],
  ['searchFallback', '            j = lps[j - 1]'],
  ['bugAdvance', '            i += 1  # BUG: this line must not run after a fallback'],
  [null, '        else:'],
  ['searchSkip', '            i += 1  # only slide the text when j == 0'],
  [['notFound', 'missed'], '    return -1'],
];

const JAVASCRIPT_LPS = [
  [null, 'function buildLps(pattern) {'],
  [null, '  const m = pattern.length;'],
  [null, '  const lps = new Array(m).fill(0);'],
  [null, '  let k = 0;'],
  ['lpsInit', '  let i = 1;'],
  [null, '  while (i < m) {'],
  ['lpsCompare', '    if (pattern[i] === pattern[k]) {'],
  ['lpsExtend', '      k += 1;'],
  ['lpsExtend', '      lps[i] = k;'],
  [null, '      i += 1;'],
  [null, '    } else if (k > 0) {'],
  ['lpsFallback', '      k = lps[k - 1];'],
  [null, '    } else {'],
  ['lpsZero', '      lps[i] = 0;'],
  [null, '      i += 1;'],
  [null, '    }'],
  [null, '  }'],
  ['lpsReady', '  return lps;'],
  [null, '}'],
];

const JAVASCRIPT_SEARCH_CORRECT = [
  [null, ''],
  [null, ''],
  [null, 'function kmpSearch(text, pattern) {'],
  [null, '  const lps = buildLps(pattern);'],
  [null, '  let i = 0;'],
  ['searchInit', '  let j = 0;'],
  [null, '  while (i < text.length) {'],
  ['searchCompare', '    if (text[i] === pattern[j]) {'],
  [null, '      i += 1;'],
  ['searchAdvance', '      j += 1;'],
  [null, '      if (j === pattern.length) {'],
  [['found', 'wrongMatch'], '        return i - j;'],
  [null, '      }'],
  [null, '    } else if (j > 0) {'],
  ['searchFallback', '      j = lps[j - 1];'],
  [null, '    } else {'],
  ['searchSkip', '      i += 1; // only slide the text when j === 0'],
  [null, '    }'],
  [null, '  }'],
  [['notFound', 'missed'], '  return -1;'],
  [null, '}'],
];

const JAVASCRIPT_SEARCH_ADVANCE_I = [
  [null, ''],
  [null, ''],
  [null, 'function kmpSearchAdvanceI(text, pattern) {'],
  [null, '  const lps = buildLps(pattern);'],
  [null, '  let i = 0;'],
  ['searchInit', '  let j = 0;'],
  [null, '  while (i < text.length) {'],
  ['searchCompare', '    if (text[i] === pattern[j]) {'],
  [null, '      i += 1;'],
  ['searchAdvance', '      j += 1;'],
  [null, '      if (j === pattern.length) {'],
  [['found', 'wrongMatch'], '        return i - j;'],
  [null, '      }'],
  [null, '    } else if (j > 0) {'],
  ['searchFallback', '      j = lps[j - 1];'],
  ['bugAdvance', '      i += 1; // BUG: this line must not run after a fallback'],
  [null, '    } else {'],
  ['searchSkip', '      i += 1; // only slide the text when j === 0'],
  [null, '    }'],
  [null, '  }'],
  [['notFound', 'missed'], '  return -1;'],
  [null, '}'],
];

function compile(lines) {
  const code = lines.map(([, source]) => source).join('\n');
  const lineMap = {};
  lines.forEach(([ops], index) => {
    const list = ops == null ? [] : Array.isArray(ops) ? ops : [ops];
    for (const op of list) {
      if (!(op in lineMap)) lineMap[op] = [];
      lineMap[op].push(index + 1);
    }
  });
  return { code, lineMap };
}

const SNIPPETS = {
  python: {
    correct: compile([...PYTHON_LPS, ...PYTHON_SEARCH_CORRECT]),
    advanceI: compile([...PYTHON_LPS, ...PYTHON_SEARCH_ADVANCE_I]),
  },
  javascript: {
    correct: compile([...JAVASCRIPT_LPS, ...JAVASCRIPT_SEARCH_CORRECT]),
    advanceI: compile([...JAVASCRIPT_LPS, ...JAVASCRIPT_SEARCH_ADVANCE_I]),
  },
};

export function getCodeSnippet(language, mode) {
  const lang = language === 'javascript' ? 'javascript' : 'python';
  const variant = mode === 'advanceI' ? 'advanceI' : 'correct';
  const snippet = SNIPPETS[lang][variant];
  return { code: snippet.code, lineMap: { ...snippet.lineMap } };
}
