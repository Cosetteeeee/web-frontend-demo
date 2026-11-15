export const FPS = 30;
export const REGULAR_STEP_FRAMES = 30;
export const EMPHASIS_STEP_FRAMES = 45;
export const WIDTH = 1920;
export const HEIGHT = 1080;

const EMPHASIS_OPS = new Set([
  'lpsReady',
  'searchInit',
  'searchFallback',
  'found',
  'missed',
  'wrongMatch',
]);

const quote = (ch) => (ch === undefined ? 'undefined' : `"${ch}"`);

function stepFrames(op) {
  return EMPHASIS_OPS.has(op) ? EMPHASIS_STEP_FRAMES : REGULAR_STEP_FRAMES;
}

/** Independent correct KMP scan; only used as ground truth for "expected" indices. */
function firstMatchIndex(text, pattern) {
  const n = text.length;
  const m = pattern.length;
  if (m === 0) return 0;
  const lps = new Array(m).fill(0);
  let k = 0;
  for (let i = 1; i < m; i += 1) {
    while (k > 0 && pattern[i] !== pattern[k]) k = lps[k - 1];
    if (pattern[i] === pattern[k]) k += 1;
    lps[i] = k;
  }
  let i = 0;
  let j = 0;
  while (i < n) {
    if (text[i] === pattern[j]) {
      i += 1;
      j += 1;
      if (j === m) return i - j;
    } else if (j > 0) {
      j = lps[j - 1];
    } else {
      i += 1;
    }
  }
  return null;
}

export function buildTimeline(config) {
  const source = config || {};
  const text = typeof source.text === 'string' ? source.text : '';
  const pattern = typeof source.pattern === 'string' ? source.pattern : '';
  const mode = source.mode === 'advanceI' ? 'advanceI' : 'correct';
  const n = text.length;
  const m = pattern.length;

  const steps = [];
  const lps = new Array(m).fill(null);
  if (m > 0) lps[0] = 0;
  let k = 0;
  let i = 0;
  let j = 0;
  let comparisons = 0;
  let textAdvances = 0;
  let fallbacks = 0;

  const push = (step) => {
    steps.push({
      op: step.op,
      stage: step.stage,
      text,
      pattern,
      lps: lps.slice(),
      k: step.k,
      len: step.len,
      i: step.i,
      j: step.j,
      alignment: step.alignment,
      comparedTextIndex: step.comparedTextIndex ?? null,
      comparedPatternIndex: step.comparedPatternIndex ?? null,
      comparedPatternIndices: (step.comparedPatternIndices || []).slice(),
      referencedLpsIndex: step.referencedLpsIndex ?? null,
      retainedLength: step.retainedLength ?? null,
      shiftBy: step.shiftBy ?? 0,
      writtenLpsIndex: step.writtenLpsIndex ?? null,
      matchedTextRange: step.matchedTextRange ? step.matchedTextRange.slice() : null,
      claimedMatchRange: step.claimedMatchRange ? step.claimedMatchRange.slice() : null,
      expectedMatchIndex: step.expectedMatchIndex ?? null,
      skippedTextIndex: step.skippedTextIndex ?? null,
      comparisons,
      textAdvances,
      fallbacks,
      message: step.message,
    });
  };

  /* ------------------------------------------------------------------ */
  /* Stage 1: lps (prefix function)                                      */
  /* A successful comparison and a k == 0 failure each fold their        */
  /* comparison into the step that writes the value (lpsExtend/lpsZero). */
  /* A failure with k > 0 needs two beats: the failed comparison and     */
  /* then the jump (lpsCompare + lpsFallback).                          */
  /* ------------------------------------------------------------------ */
  if (m === 0) {
    push({
      op: 'lpsInit',
      stage: 'lps',
      k: 0,
      len: 0,
      i: 0,
      j: -1,
      alignment: 0,
      comparedPatternIndices: [],
      message: 'The pattern is empty, so there are no prefix lengths to compute; lps stays [].',
    });
    push({
      op: 'lpsReady',
      stage: 'lps',
      k: 0,
      len: 0,
      i: 0,
      j: -1,
      alignment: 0,
      comparedPatternIndices: [],
      message: 'lps is ready as an empty array; an empty pattern matches text index 0 immediately.',
    });
  } else {
    i = 1;
    push({
      op: 'lpsInit',
      stage: 'lps',
      k: 0,
      len: 0,
      i,
      j: -1,
      alignment: 0,
      comparedPatternIndices: [],
      writtenLpsIndex: 0,
      message: `Initialise lps[0] = 0; the candidate prefix length is k = 0 and the next pattern index is i = 1.`,
    });

    while (i < m) {
      const charAtI = pattern[i];
      const charAtK = pattern[k];

      if (charAtI === charAtK) {
        comparisons += 1;
        const matchedPatternIndex = k;
        const writtenIndex = i;
        k += 1;
        lps[writtenIndex] = k;
        i = writtenIndex + 1;
        push({
          op: 'lpsExtend',
          stage: 'lps',
          k,
          len: k,
          i,
          j: -1,
          alignment: 0,
          comparedPatternIndex: matchedPatternIndex,
          comparedPatternIndices: [matchedPatternIndex, writtenIndex],
          writtenLpsIndex: writtenIndex,
          message: `pattern[${writtenIndex}] = ${quote(charAtI)} equals pattern[${matchedPatternIndex}] = ${quote(charAtK)}, so the prefix extends: lps[${writtenIndex}] = ${k} and k becomes ${k}; move to i = ${i}.`,
        });
      } else if (k > 0) {
        comparisons += 1;
        push({
          op: 'lpsCompare',
          stage: 'lps',
          k,
          len: k,
          i,
          j: -1,
          alignment: 0,
          comparedPatternIndex: k,
          comparedPatternIndices: [k, i],
          message: `pattern[${i}] = ${quote(charAtI)} differs from pattern[${k}] = ${quote(charAtK)} while k = ${k} > 0, so this candidate prefix cannot be extended.`,
        });
        const referencedLpsIndex = k - 1;
        const retained = lps[referencedLpsIndex];
        fallbacks += 1;
        push({
          op: 'lpsFallback',
          stage: 'lps',
          k: retained,
          len: retained,
          i,
          j: -1,
          alignment: 0,
          comparedPatternIndices: [],
          referencedLpsIndex,
          retainedLength: retained,
          shiftBy: k - retained,
          message: `Fall back along the prefix chain: lps[${referencedLpsIndex}] = ${retained}, so k drops from ${k} to ${retained}; i stays at ${i}.`,
        });
        k = retained;
      } else {
        comparisons += 1;
        const writtenIndex = i;
        lps[writtenIndex] = 0;
        i = writtenIndex + 1;
        push({
          op: 'lpsZero',
          stage: 'lps',
          k: 0,
          len: 0,
          i,
          j: -1,
          alignment: 0,
          comparedPatternIndex: 0,
          comparedPatternIndices: [0, writtenIndex],
          writtenLpsIndex: writtenIndex,
          message: `pattern[${writtenIndex}] = ${quote(charAtI)} differs from pattern[0] = ${quote(charAtK)} with k = 0, so lps[${writtenIndex}] = 0; move to i = ${i}.`,
        });
      }
    }

    push({
      op: 'lpsReady',
      stage: 'lps',
      k,
      len: k,
      i: m,
      j: -1,
      alignment: 0,
      comparedPatternIndices: [],
      message: `lps is complete: [${lps.join(', ')}]. Every mismatch can now jump to a precomputed fallback index.`,
    });
  }

  /* ------------------------------------------------------------------ */
  /* Stage 2: search                                                     */
  /* Every character comparison is its own step (searchCompare); every   */
  /* matched comparison is followed by searchAdvance; every failed one   */
  /* by searchFallback / searchSkip.                                     */
  /* ------------------------------------------------------------------ */
  i = 0;
  j = 0;
  comparisons = 0;
  textAdvances = 0;
  fallbacks = 0;
  const expected = firstMatchIndex(text, pattern);

  push({
    op: 'searchInit',
    stage: 'search',
    k: 0,
    len: 0,
    i: 0,
    j: 0,
    alignment: 0,
    comparedPatternIndices: [],
    message:
      m === 0
        ? 'The pattern is empty, so it matches text index 0 before any comparison.'
        : n === 0
          ? 'Start the scan with i = 0 and j = 0, but the text is empty so there is nothing to compare.'
          : `Start the scan with i = 0 and j = 0: pattern[0] = ${quote(pattern[0])} is aligned with text[0] = ${quote(text[0])}.`,
  });

  if (m === 0) {
    push({
      op: 'found',
      stage: 'search',
      k: 0,
      len: 0,
      i: 0,
      j: 0,
      alignment: 0,
      comparedPatternIndices: [],
      claimedMatchRange: null,
      expectedMatchIndex: 0,
      message: 'The empty pattern matches at text index 0.',
    });
  } else {
    let finished = false;

    while (i < n) {
      const charAtI = text[i];
      const charAtJ = pattern[j];
      const matchedRange = j > 0 ? [i - j, i - 1] : null;
      const equal = charAtI === charAtJ;
      comparisons += 1;

      push({
        op: 'searchCompare',
        stage: 'search',
        k: 0,
        len: j,
        i,
        j,
        alignment: i - j,
        comparedTextIndex: i,
        comparedPatternIndex: j,
        comparedPatternIndices: [j],
        matchedTextRange: matchedRange,
        message: equal
          ? `text[${i}] = ${quote(charAtI)} equals pattern[${j}] = ${quote(charAtJ)}, so both cursors can advance.`
          : j > 0
            ? `text[${i}] = ${quote(charAtI)} differs from pattern[${j}] = ${quote(charAtJ)} with j = ${j} > 0, so the alignment has to shift.`
            : `text[${i}] = ${quote(charAtI)} differs from pattern[0] = ${quote(charAtJ)} with j = 0, so the pattern must slide.`,
      });

      if (equal) {
        const comparedText = i;
        const comparedPattern = j;
        i += 1;
        j += 1;
        textAdvances += 1;
        push({
          op: 'searchAdvance',
          stage: 'search',
          k: 0,
          len: j,
          i,
          j,
          alignment: i - j,
          comparedTextIndex: null,
          comparedPatternIndex: null,
          comparedPatternIndices: [],
          matchedTextRange: [i - j, i - 1],
          message: `Both cursors advance after matching text[${comparedText}] with pattern[${comparedPattern}]: i becomes ${i}, j becomes ${j} (${j} of ${m} pattern characters matched).`,
        });

        if (j === m) {
          const start = i - m;
          if (mode === 'correct' || (expected !== null && start === expected)) {
            push({
              op: 'found',
              stage: 'search',
              k: 0,
              len: j,
              i,
              j,
              alignment: i - j,
              comparedPatternIndices: [],
              matchedTextRange: [start, i - 1],
              claimedMatchRange: [start, i - 1],
              expectedMatchIndex: start,
              message:
                mode === 'correct'
                  ? `The whole pattern matches: text[${start}..${i - 1}] = ${quote(text.slice(start, i))} starts at text index ${start}.`
                  : `The buggy advance still lands on a real match: text[${start}..${i - 1}] = ${quote(text.slice(start, i))} starts at text index ${start}.`,
            });
          } else {
            push({
              op: 'wrongMatch',
              stage: 'search',
              k: 0,
              len: j,
              i,
              j,
              alignment: i - j,
              comparedPatternIndices: [],
              matchedTextRange: [start, i - 1],
              claimedMatchRange: [start, i - 1],
              expectedMatchIndex: expected,
              message:
                expected === null
                  ? `The buggy advance claims a match at text index ${start}, but the pattern does not occur in the text at all.`
                  : `The buggy advance claims a match starting at text index ${start}, but the real first match starts at text index ${expected}.`,
            });
          }
          finished = true;
          break;
        }
      } else if (j > 0) {
        const referencedLpsIndex = j - 1;
        const retained = lps[referencedLpsIndex];
        fallbacks += 1;
        push({
          op: 'searchFallback',
          stage: 'search',
          k: 0,
          len: retained,
          i,
          j: retained,
          alignment: i - retained,
          comparedPatternIndices: [],
          referencedLpsIndex,
          retainedLength: retained,
          shiftBy: j - retained,
          matchedTextRange: retained > 0 ? [i - retained, i - 1] : null,
          message: `Reuse the prefix: lps[${referencedLpsIndex}] = ${retained}, so j drops from ${j} to ${retained} and pattern[0] now sits at text index ${i - retained}; i stays at ${i}.`,
        });
        j = retained;

        if (mode === 'advanceI') {
          const skipped = i;
          i += 1;
          textAdvances += 1;
          push({
            op: 'bugAdvance',
            stage: 'search',
            k: 0,
            len: j,
            i,
            j,
            alignment: i - j,
            comparedPatternIndices: [],
            matchedTextRange: j > 0 ? [i - j, i - 1] : null,
            skippedTextIndex: skipped,
            message: `Bug: the code also runs i += 1 after the fallback, so i jumps from ${skipped} to ${i} while j = ${j}; text[${skipped}] = ${quote(charAtI)} is never compared again.`,
          });
        }
      } else {
        const skipped = i;
        i += 1;
        textAdvances += 1;
        push({
          op: 'searchSkip',
          stage: 'search',
          k: 0,
          len: 0,
          i,
          j: 0,
          alignment: i,
          comparedPatternIndices: [],
          skippedTextIndex: skipped,
          message: `Slide the pattern forward: text[${skipped}] = ${quote(charAtI)} cannot start a match, so i becomes ${i} and j stays at 0.`,
        });
      }
    }

    if (!finished) {
      if (mode === 'correct') {
        push({
          op: 'notFound',
          stage: 'search',
          k: 0,
          len: j,
          i,
          j,
          alignment: i - j,
          comparedPatternIndices: [],
          message: `The scan ends at i = ${i} and j = ${j}; the pattern never occurs in the text.`,
        });
      } else if (expected !== null) {
        push({
          op: 'missed',
          stage: 'search',
          k: 0,
          len: j,
          i,
          j,
          alignment: i - j,
          comparedPatternIndices: [],
          claimedMatchRange: null,
          expectedMatchIndex: expected,
          message: `The buggy advance stops at i = ${i} with j = ${j} and reports no match, but the pattern really starts at text index ${expected} (text[${expected}..${expected + m - 1}] = ${quote(text.slice(expected, expected + m))}).`,
        });
      } else {
        push({
          op: 'notFound',
          stage: 'search',
          k: 0,
          len: j,
          i,
          j,
          alignment: i - j,
          comparedPatternIndices: [],
          message: `The buggy advance stops at i = ${i} with j = ${j}; the pattern never occurs in the text either.`,
        });
      }
    }
  }

  const durations = steps.map((step) => stepFrames(step.op));
  const totalFrames = durations.reduce((sum, frames) => sum + frames, 0);

  return { config: { text, pattern, mode }, steps, durations, totalFrames };
}

export function locateFrame(timeline, frame) {
  const steps = timeline.steps;
  const durations = timeline.durations;
  if (steps.length === 0) {
    return { stepIndex: 0, step: null, stepFrame: 0, stepDuration: 0, startFrame: 0 };
  }
  const raw = Number.isFinite(frame) ? Math.floor(frame) : 0;
  const lastFrame = Math.max(0, timeline.totalFrames - 1);
  const clamped = Math.min(Math.max(0, raw), lastFrame);

  let startFrame = 0;
  for (let index = 0; index < steps.length; index += 1) {
    const duration = durations[index];
    if (clamped < startFrame + duration) {
      return {
        stepIndex: index,
        step: steps[index],
        stepFrame: clamped - startFrame,
        stepDuration: duration,
        startFrame,
      };
    }
    startFrame += duration;
  }

  const index = steps.length - 1;
  const duration = durations[index];
  return {
    stepIndex: index,
    step: steps[index],
    stepFrame: duration - 1,
    stepDuration: duration,
    startFrame: timeline.totalFrames - duration,
  };
}

export function getStepBoundary(timeline, index) {
  const durations = timeline.durations;
  if (!durations || durations.length === 0) return 0;
  const target = Math.min(Math.max(0, Number.isFinite(index) ? Math.floor(index) : 0), durations.length - 1);
  let startFrame = 0;
  for (let step = 0; step < target; step += 1) startFrame += durations[step];
  return startFrame + durations[target] - 1;
}
