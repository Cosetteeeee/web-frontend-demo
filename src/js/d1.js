import { clamp, formatText, loadJson } from "./common.js";

const dom = {
  pageEyebrow: document.querySelector("#page-eyebrow"),
  pageTitle: document.querySelector("#page-title"),
  pageSubtitle: document.querySelector("#page-subtitle"),
  typeBadge: document.querySelector("#type-badge"),
  sidebarGoal: document.querySelector("#sidebar-goal"),
  dataError: document.querySelector("#data-error"),
  viewSwitch: document.querySelector("#view-switch"),
  visualView: document.querySelector("#visual-view"),
  explainView: document.querySelector("#explain-view"),
  explainDefinition: document.querySelector("#explain-definition"),
  explainRules: document.querySelector("#explain-rules"),
  sidebarToggle: document.querySelector("#sidebar-toggle"),
  lessonSearch: document.querySelector("#lesson-search"),
  inspectorToggle: document.querySelector("#inspector-toggle"),
  inspector: document.querySelector("#inspector"),
  presetList: document.querySelector("#preset-list"),
  presetDescription: document.querySelector("#preset-description"),
  alignmentPill: document.querySelector("#alignment-pill"),
  overlapBracket: document.querySelector("#overlap-bracket"),
  currentSequence: document.querySelector("#current-sequence"),
  candidateMeta: document.querySelector("#candidate-meta"),
  stageLabel: document.querySelector("#stage-label"),
  alignmentCanvas: document.querySelector("#alignment-canvas"),
  fixedRow: document.querySelector("#fixed-row"),
  draggableRow: document.querySelector("#draggable-row"),
  lengthSlider: document.querySelector("#length-slider"),
  lengthOutput: document.querySelector("#length-output"),
  canvasCallout: document.querySelector("#canvas-callout"),
  stepLabel: document.querySelector("#step-label"),
  stepText: document.querySelector("#step-text"),
  candidateLength: document.querySelector("#candidate-length"),
  prefixOutput: document.querySelector("#prefix-output"),
  suffixOutput: document.querySelector("#suffix-output"),
  properStatus: document.querySelector("#proper-status"),
  equalStatus: document.querySelector("#equal-status"),
  candidateVerdict: document.querySelector("#candidate-verdict"),
  checkAlignment: document.querySelector("#check-alignment"),
  recordCandidate: document.querySelector("#record-candidate"),
  ruleList: document.querySelector("#rule-list"),
  definitionNote: document.querySelector("#definition-note"),
  resultCard: document.querySelector("#result-card"),
  nextIndex: document.querySelector("#next-index"),
  nextCharRow: document.querySelector("#next-char-row"),
  nextValueRow: document.querySelector("#next-value-row"),
  nextValue: document.querySelector("#next-value"),
  resultStatus: document.querySelector("#result-status"),
  playbackDock: document.querySelector("#playback-dock"),
  timeline: document.querySelector("#timeline"),
  stepCount: document.querySelector("#step-count"),
  resetButton: document.querySelector("#reset-button"),
  previousButton: document.querySelector("#previous-button"),
  playButton: document.querySelector("#play-button"),
  playIcon: document.querySelector("#play-icon"),
  playLabel: document.querySelector("#play-label"),
  nextButton: document.querySelector("#next-button"),
  speedSelect: document.querySelector("#speed-select"),
  recordedCount: document.querySelector("#recorded-count"),
  candidatesPane: document.querySelector("#candidates-pane"),
  logPane: document.querySelector("#log-pane"),
  candidateTableWrap: document.querySelector("#candidate-table-wrap"),
  candidateTableBody: document.querySelector("#candidate-table-body"),
  candidateEmpty: document.querySelector("#candidate-empty"),
  activityLog: document.querySelector("#activity-log"),
  announcer: document.querySelector("#announcer")
};

const app = {
  data: null,
  presetId: "",
  text: "",
  history: [],
  cursor: 0,
  current: null,
  characterUnit: 64,
  drag: null,
  playing: false,
  timer: null,
  speed: 1,
  tableSignature: "",
  logSignature: ""
};

function cloneState(state) {
  return {
    ...state,
    recorded: [...state.recorded]
  };
}

function getCandidate(text, length) {
  const prefix = text.slice(0, length);
  const suffix = text.slice(text.length - length);
  const proper = length < text.length;
  const equal = prefix === suffix;
  let firstMismatch = -1;

  for (let index = 0; index < length; index += 1) {
    if (prefix[index] !== suffix[index]) {
      firstMismatch = index;
      break;
    }
  }

  return {
    length,
    prefix,
    suffix,
    proper,
    equal,
    valid: proper && equal,
    firstMismatch,
    shift: text.length - length
  };
}

function getStepId(candidate) {
  if (!candidate.proper) {
    return "not_proper";
  }

  if (!candidate.equal) {
    return "mismatch";
  }

  return "valid";
}

function findLongestLengthFor(text) {
  for (let length = text.length - 1; length >= 1; length -= 1) {
    if (getCandidate(text, length).valid) {
      return length;
    }
  }

  return 0;
}

function findLongestLength() {
  return findLongestLengthFor(app.text);
}

function getPreset() {
  return app.data.presets.find((preset) => preset.id === app.presetId);
}

function getStep(stepId) {
  return app.data.steps.find((item) => item.id === stepId) || app.data.steps[0];
}

function buildAutoHistory() {
  const history = [
    {
      length: app.text.length,
      checked: false,
      recorded: [],
      selectedLength: null,
      stepId: "select"
    }
  ];
  const recorded = [];

  for (let length = app.text.length; length >= 1; length -= 1) {
    const candidate = getCandidate(app.text, length);

    if (candidate.valid) {
      recorded.push(length);
    }

    history.push({
      length,
      checked: true,
      recorded: [...recorded],
      selectedLength: null,
      stepId: getStepId(candidate)
    });
  }

  app.history = history;
  app.cursor = 0;
  app.current = cloneState(history[0]);
}

function createCharacterCell(character, index) {
  const cell = document.createElement("span");
  cell.className = "char-cell";

  const value = document.createElement("span");
  value.className = "char-value";
  value.textContent = character;

  const position = document.createElement("span");
  position.className = "char-index";
  position.textContent = String(index);

  cell.append(value, position);
  return cell;
}

function buildNextTable() {
  const characters = document.createDocumentFragment();
  const values = document.createDocumentFragment();

  for (let index = 0; index < app.text.length; index += 1) {
    const character = document.createElement("span");
    character.className = "next-char";

    const position = document.createElement("small");
    position.textContent = `[${index}]`;
    character.append(position, document.createTextNode(app.text[index]));
    characters.append(character);

    const value = document.createElement("span");
    value.className = "next-value";

    if (index === app.text.length - 1) {
      value.id = "next-value";
      value.textContent = "?";
      dom.nextValue = value;
    } else {
      value.textContent = String(findLongestLengthFor(app.text.slice(0, index + 1)));
    }

    values.append(value);
  }

  dom.nextCharRow.replaceChildren(characters);
  dom.nextValueRow.replaceChildren(values);
}

function buildCharacterRows() {
  const fixedFragment = document.createDocumentFragment();
  const draggableFragment = document.createDocumentFragment();

  dom.alignmentCanvas.style.setProperty("--count", String(app.text.length));
  dom.draggableRow.setAttribute("aria-valuemax", String(app.text.length));
  dom.lengthSlider.max = String(app.text.length);

  for (let index = 0; index < app.text.length; index += 1) {
    fixedFragment.append(createCharacterCell(app.text[index], index));
    draggableFragment.append(createCharacterCell(app.text[index], index));
  }

  dom.fixedRow.replaceChildren(fixedFragment);
  dom.draggableRow.replaceChildren(draggableFragment);
  buildNextTable();

  requestAnimationFrame(() => {
    measureCharacterUnit();
    render();
  });
}

function measureCharacterUnit() {
  const cells = dom.fixedRow.children;

  if (cells.length > 1) {
    app.characterUnit = cells[1].getBoundingClientRect().left - cells[0].getBoundingClientRect().left;
  } else if (cells.length === 1) {
    app.characterUnit = cells[0].getBoundingClientRect().width;
  }
}

function renderStaticContent() {
  dom.pageEyebrow.textContent = app.data.eyebrow;
  dom.pageTitle.textContent = app.data.title;
  dom.pageSubtitle.textContent = app.data.subtitle;
  dom.typeBadge.textContent = app.data.type_label;
  dom.sidebarGoal.textContent = app.data.goal;
  dom.definitionNote.textContent = app.data.definition;
  dom.explainDefinition.textContent = app.data.definition;
  document.title = `${app.data.title} · KMP 可视化`;

  const presetFragment = document.createDocumentFragment();
  app.data.presets.forEach((preset) => {
    const button = document.createElement("button");
    button.className = "preset-button";
    button.type = "button";
    button.dataset.preset = preset.id;
    button.textContent = preset.value;
    presetFragment.append(button);
  });
  dom.presetList.replaceChildren(presetFragment);

  const ruleFragment = document.createDocumentFragment();
  const explainFragment = document.createDocumentFragment();
  app.data.rules.forEach((rule) => {
    const item = document.createElement("li");
    item.dataset.rule = rule.id;
    item.title = rule.text;

    const code = document.createElement("code");
    code.textContent = rule.code || rule.text;
    item.append(code);
    ruleFragment.append(item);

    const explainItem = document.createElement("li");
    explainItem.textContent = rule.text;
    explainFragment.append(explainItem);
  });
  dom.ruleList.replaceChildren(ruleFragment);
  dom.explainRules.replaceChildren(explainFragment);
}

function selectPreset(presetId) {
  const preset = app.data.presets.find((item) => item.id === presetId);

  if (!preset) {
    return;
  }

  stopPlayback();
  app.presetId = preset.id;
  app.text = preset.value;
  app.tableSignature = "";
  app.logSignature = "";
  buildAutoHistory();
  buildCharacterRows();
  render();
  announceCurrentState();
}

function paintCell(cell, options) {
  cell.className = "char-cell";

  if (!options.active) {
    cell.classList.add("is-dimmed");
    return;
  }

  cell.classList.add(options.type === "prefix" ? "is-prefix" : "is-suffix");

  if (options.mismatch) {
    cell.classList.add("is-mismatch");
  } else if (options.match) {
    cell.classList.add("is-match");
  }
}

function renderCharacters(candidate, dragPosition) {
  const upperCells = dom.fixedRow.children;
  const lowerCells = dom.draggableRow.children;

  for (let index = 0; index < upperCells.length; index += 1) {
    const active = index >= candidate.shift;
    const pairIndex = index - candidate.shift;

    paintCell(upperCells[index], {
      active,
      type: "suffix",
      match: active && candidate.proper && app.text[index] === app.text[pairIndex],
      mismatch: active && pairIndex === candidate.firstMismatch
    });
  }

  for (let index = 0; index < lowerCells.length; index += 1) {
    const active = index < candidate.length;
    const upperIndex = index + candidate.shift;

    paintCell(lowerCells[index], {
      active,
      type: "prefix",
      match: active && candidate.proper && app.text[index] === app.text[upperIndex],
      mismatch: active && index === candidate.firstMismatch
    });
  }

  const position = dragPosition === null ? candidate.shift * app.characterUnit : dragPosition;
  const bracketWidth = Math.max(20, candidate.length * app.characterUnit - 10);
  dom.draggableRow.style.transform = `translate3d(${position}px, 0, 0)`;
  dom.overlapBracket.style.width = `${bracketWidth}px`;
  dom.overlapBracket.style.transform = `translate3d(${position}px, 0, 0)`;
  dom.overlapBracket.classList.toggle("is-invalid", !candidate.valid);
}

function getNarration() {
  const candidate = getCandidate(app.text, app.current.length);
  const step = getStep(app.current.stepId);
  const values = {
    ...candidate,
    compare_index: candidate.firstMismatch + 1,
    index: app.text.length,
    answer: findLongestLength()
  };

  return {
    label: step.label,
    text: formatText(step.text, values)
  };
}

function getActiveRuleId() {
  if (["record", "correct", "retry"].includes(app.current.stepId)) {
    return "longest";
  }

  if (app.current.stepId === "not_proper") {
    return "proper";
  }

  if (["mismatch", "valid"].includes(app.current.stepId)) {
    return "compare";
  }

  return "extract";
}

function getStageLabel() {
  const labels = {
    extract: "1 · 构造候选",
    proper: "2 · 检查真前后缀",
    compare: "3 · 逐字符比较",
    longest: "4 · 选择最长"
  };
  return labels[getActiveRuleId()];
}

function renderCandidateTable() {
  const recorded = app.current.recorded;
  const answer = findLongestLength();
  const signature = `${app.presetId}|${recorded.join(",")}|${app.current.selectedLength}`;

  dom.recordedCount.textContent = `${recorded.length} 项`;
  dom.candidateTableWrap.hidden = recorded.length === 0;
  dom.candidateEmpty.hidden = recorded.length > 0;

  if (signature === app.tableSignature) {
    return;
  }
  app.tableSignature = signature;

  const fragment = document.createDocumentFragment();
  recorded.forEach((length) => {
    const candidate = getCandidate(app.text, length);
    const row = document.createElement("tr");

    const lengthCell = document.createElement("td");
    lengthCell.textContent = String(length);

    const pairCell = document.createElement("td");
    const pairCode = document.createElement("code");
    pairCode.textContent = `${candidate.prefix} = ${candidate.suffix}`;
    pairCell.append(pairCode);

    const actionCell = document.createElement("td");
    const button = document.createElement("button");
    button.className = "answer-button";
    button.type = "button";
    button.dataset.length = String(length);

    if (app.current.selectedLength === length) {
      button.classList.add("is-selected");
      button.textContent = length === answer ? "答案正确" : "当前选择";
    } else {
      button.textContent = "选为最长";
    }

    button.setAttribute("aria-label", `选择长度 ${length} 的 ${candidate.prefix} 作为最长候选`);
    actionCell.append(button);
    row.append(lengthCell, pairCell, actionCell);
    fragment.append(row);
  });

  dom.candidateTableBody.replaceChildren(fragment);
}

function renderActivityLog() {
  const signature = `${app.presetId}|${app.cursor}|${app.history.length}`;
  if (signature === app.logSignature) {
    return;
  }
  app.logSignature = signature;

  const fragment = document.createDocumentFragment();
  const initial = document.createElement("li");
  const initialIndex = document.createElement("span");
  initialIndex.textContent = "00";
  const initialCopy = document.createElement("div");
  const initialTitle = document.createElement("strong");
  initialTitle.textContent = `载入字符串 ${app.text}`;
  const initialDetail = document.createElement("small");
  initialDetail.textContent = "从完整重叠开始，准备构造真前后缀候选。";
  initialCopy.append(initialTitle, initialDetail);
  initial.append(initialIndex, initialCopy);
  fragment.append(initial);

  app.history.slice(1, app.cursor + 1).forEach((state, index) => {
    const candidate = getCandidate(app.text, state.length);
    const step = getStep(state.stepId);
    const item = document.createElement("li");
    const number = document.createElement("span");
    number.textContent = String(index + 1).padStart(2, "0");

    const copy = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = `${step.label} · L = ${state.length}`;
    const detail = document.createElement("small");
    detail.textContent = state.selectedLength === null
      ? `前缀 ${candidate.prefix} / 后缀 ${candidate.suffix}`
      : `选择长度 ${state.selectedLength} 作为最长候选`;
    copy.append(title, detail);
    item.append(number, copy);
    fragment.append(item);
  });

  dom.activityLog.replaceChildren(fragment);
  dom.logPane.scrollTop = dom.logPane.scrollHeight;
}

function canAdvance() {
  if (!app.current || app.current.stepId === "correct") {
    return false;
  }

  return app.cursor < app.history.length - 1 || !app.current.checked || app.current.length > 1;
}

function renderPlayback() {
  dom.previousButton.disabled = app.cursor === 0;
  dom.nextButton.disabled = !canAdvance();
  dom.playButton.disabled = !app.playing && !canAdvance();
  dom.playIcon.textContent = app.playing ? "Ⅱ" : "▶";
  dom.playLabel.textContent = app.playing ? "暂停" : "播放";
  dom.playButton.setAttribute("aria-label", app.playing ? "暂停自动演示" : "播放自动演示");

  dom.timeline.max = String(Math.max(0, app.history.length - 1));
  dom.timeline.value = String(app.cursor);
  dom.timeline.disabled = app.history.length < 2;
  dom.stepCount.textContent = `${app.cursor + 1} / ${app.history.length}`;
}

function render(dragPosition = null) {
  if (!app.current) {
    return;
  }

  const candidate = getCandidate(app.text, app.current.length);
  const preset = getPreset();
  const narration = getNarration();
  const answer = findLongestLength();
  const solved = app.current.selectedLength !== null && app.current.selectedLength === answer;

  dom.presetList.querySelectorAll("button").forEach((button) => {
    const active = button.dataset.preset === app.presetId;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  dom.presetDescription.textContent = preset.description;
  dom.alignmentPill.textContent = `overlap = ${candidate.length}`;
  dom.currentSequence.textContent = `s = "${app.text}"`;
  dom.candidateMeta.textContent = `candidate length = ${candidate.length}`;
  dom.stageLabel.textContent = getStageLabel();
  dom.lengthSlider.value = String(candidate.length);
  dom.lengthOutput.textContent = `L = ${candidate.length}`;
  dom.candidateLength.textContent = `L = ${candidate.length}`;
  dom.prefixOutput.textContent = candidate.prefix;
  dom.suffixOutput.textContent = candidate.suffix;
  dom.draggableRow.setAttribute("aria-valuenow", String(candidate.length));
  dom.draggableRow.setAttribute("aria-valuetext", `候选长度 ${candidate.length}`);

  renderCharacters(candidate, dragPosition);

  dom.properStatus.textContent = candidate.proper ? "是，未覆盖整串" : "否，覆盖整个字符串";
  dom.properStatus.className = candidate.proper ? "is-pass" : "is-fail";
  dom.equalStatus.textContent = candidate.equal ? "是，逐字符相同" : `否，第 ${candidate.firstMismatch + 1} 位不同`;
  dom.equalStatus.className = candidate.equal ? "is-pass" : "is-fail";

  dom.candidateVerdict.className = "candidate-verdict";
  if (candidate.valid) {
    dom.candidateVerdict.textContent = "这是合法候选，可以记录。";
    dom.candidateVerdict.classList.add("is-valid");
  } else if (!candidate.proper) {
    dom.candidateVerdict.textContent = "相等但不是真前后缀，不能记录。";
    dom.candidateVerdict.classList.add("is-invalid");
  } else {
    dom.candidateVerdict.textContent = "对应字符不完全相等，不能记录。";
    dom.candidateVerdict.classList.add("is-invalid");
  }

  dom.checkAlignment.disabled = app.current.checked;
  dom.checkAlignment.textContent = app.current.checked ? "已检查" : "检查此对齐";
  dom.recordCandidate.disabled = !app.current.checked || !candidate.valid || app.current.recorded.includes(candidate.length);

  dom.stepLabel.textContent = narration.label;
  dom.stepText.textContent = narration.text;
  dom.canvasCallout.className = "canvas-callout";
  if (solved) {
    dom.canvasCallout.classList.add("is-solved", "is-valid");
  } else if (app.current.checked) {
    dom.canvasCallout.classList.add(candidate.valid ? "is-valid" : "is-invalid");
  }

  const activeRuleId = getActiveRuleId();
  dom.ruleList.querySelectorAll("li").forEach((item) => {
    item.classList.toggle("is-active", item.dataset.rule === activeRuleId);
  });

  dom.nextIndex.textContent = `next[${app.text.length}]`;
  dom.nextValue.textContent = solved ? String(answer) : "?";
  dom.nextValue.className = `next-value ${solved ? "is-solved" : "is-pending"}`;
  dom.resultCard.classList.toggle("is-solved", solved);
  dom.resultStatus.textContent = solved
    ? `已确认最长相等真前后缀：${getCandidate(app.text, answer).prefix}`
    : app.current.selectedLength === null
      ? "等待确认最长候选"
      : "当前候选不是最长结果";

  renderCandidateTable();
  renderActivityLog();
  renderPlayback();
}

function announceCurrentState() {
  const narration = getNarration();
  dom.announcer.textContent = `${narration.label}。${narration.text}`;
}

function commitState(state, shouldAnnounce = true) {
  const snapshot = cloneState(state);
  app.history = app.history.slice(0, app.cursor + 1);
  app.history.push(snapshot);
  app.cursor = app.history.length - 1;
  app.current = cloneState(snapshot);
  render();

  if (shouldAnnounce) {
    announceCurrentState();
  }
}

function commitPreview() {
  const base = app.history[app.cursor];
  const current = app.current;
  const unchanged = base.length === current.length
    && base.checked === current.checked
    && base.selectedLength === current.selectedLength
    && base.stepId === current.stepId;

  if (unchanged) {
    render();
    return;
  }

  commitState(current);
}

function previewLength(length, dragPosition = null) {
  const next = cloneState(app.current);
  next.length = clamp(length, 1, app.text.length);
  next.checked = false;
  next.selectedLength = null;
  next.stepId = "select";
  app.current = next;
  render(dragPosition);
}

function goToCursor(cursor, shouldAnnounce = true) {
  app.cursor = clamp(cursor, 0, app.history.length - 1);
  app.current = cloneState(app.history[app.cursor]);
  render();

  if (shouldAnnounce) {
    announceCurrentState();
  }
}

function advance() {
  if (app.current.stepId === "correct") {
    stopPlayback();
    render();
    return;
  }

  if (app.cursor < app.history.length - 1) {
    goToCursor(app.cursor + 1);
    return;
  }

  if (!app.current.checked) {
    const candidate = getCandidate(app.text, app.current.length);
    commitState({
      ...app.current,
      checked: true,
      stepId: getStepId(candidate)
    });
    return;
  }

  if (app.current.length > 1) {
    const length = app.current.length - 1;
    const candidate = getCandidate(app.text, length);
    const recorded = [...app.current.recorded];

    if (candidate.valid && !recorded.includes(length)) {
      recorded.push(length);
      recorded.sort((a, b) => b - a);
    }

    commitState({
      ...app.current,
      length,
      checked: true,
      recorded,
      selectedLength: null,
      stepId: getStepId(candidate)
    });
    return;
  }

  stopPlayback();
  render();
}

function scheduleNext() {
  if (!app.playing) {
    return;
  }

  app.timer = window.setTimeout(() => {
    if (!app.playing) {
      return;
    }

    if (canAdvance()) {
      advance();
      scheduleNext();
    } else {
      stopPlayback();
      render();
    }
  }, 1050 / app.speed);
}

function stopPlayback() {
  app.playing = false;

  if (app.timer !== null) {
    window.clearTimeout(app.timer);
    app.timer = null;
  }
}

function checkCurrentAlignment() {
  if (app.current.checked) {
    return;
  }

  stopPlayback();
  const candidate = getCandidate(app.text, app.current.length);
  commitState({
    ...app.current,
    checked: true,
    stepId: getStepId(candidate)
  });
}

function recordCurrentCandidate() {
  const candidate = getCandidate(app.text, app.current.length);

  if (!app.current.checked || !candidate.valid) {
    return;
  }

  stopPlayback();

  if (app.current.recorded.includes(candidate.length)) {
    commitState({
      ...app.current,
      stepId: "duplicate"
    });
    return;
  }

  const recorded = [...app.current.recorded, candidate.length].sort((a, b) => b - a);
  commitState({
    ...app.current,
    recorded,
    stepId: "record"
  });
}

function selectAnswer(length) {
  if (!app.current.recorded.includes(length)) {
    return;
  }

  stopPlayback();
  const answer = findLongestLength();
  commitState({
    ...app.current,
    length,
    checked: true,
    selectedLength: length,
    stepId: length === answer ? "correct" : "retry"
  });
}

function handlePointerDown(event) {
  if (event.button !== 0 || !app.data) {
    return;
  }

  stopPlayback();
  const candidate = getCandidate(app.text, app.current.length);
  app.drag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    originX: candidate.shift * app.characterUnit,
    moved: false
  };

  dom.draggableRow.classList.add("is-dragging");
  dom.draggableRow.setPointerCapture(event.pointerId);
  event.preventDefault();
}

function handlePointerMove(event) {
  if (!app.drag || app.drag.pointerId !== event.pointerId) {
    return;
  }

  const maximum = (app.text.length - 1) * app.characterUnit;
  const position = clamp(app.drag.originX + event.clientX - app.drag.startX, 0, maximum);
  const length = app.text.length - Math.round(position / app.characterUnit);

  if (Math.abs(event.clientX - app.drag.startX) > 1) {
    app.drag.moved = true;
  }

  previewLength(length, position);
}

function handlePointerEnd(event) {
  if (!app.drag || app.drag.pointerId !== event.pointerId) {
    return;
  }

  const moved = app.drag.moved;
  app.drag = null;
  dom.draggableRow.classList.remove("is-dragging");

  if (dom.draggableRow.hasPointerCapture(event.pointerId)) {
    dom.draggableRow.releasePointerCapture(event.pointerId);
  }

  if (moved) {
    commitPreview();
  } else {
    render();
  }
}

function handleRowKeydown(event) {
  let length = app.current.length;

  if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    length += 1;
  } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    length -= 1;
  } else if (event.key === "Home") {
    length = app.text.length;
  } else if (event.key === "End") {
    length = 1;
  } else {
    return;
  }

  event.preventDefault();
  stopPlayback();
  previewLength(length);
  commitPreview();
}

function setView(view) {
  const visual = view === "visual";
  if (!visual) {
    stopPlayback();
  }

  dom.visualView.hidden = !visual;
  dom.explainView.hidden = visual;
  dom.playbackDock.hidden = !visual;
  dom.viewSwitch.querySelectorAll("button[data-view]").forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function setRecordTab(tab) {
  const candidates = tab === "candidates";
  dom.candidatesPane.hidden = !candidates;
  dom.logPane.hidden = candidates;
  document.querySelectorAll("[data-inspector-tab]").forEach((button) => {
    const active = button.dataset.inspectorTab === tab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function toggleSidebar() {
  if (window.matchMedia("(max-width: 1180px)").matches) {
    const open = document.body.classList.toggle("sidebar-open");
    dom.sidebarToggle.setAttribute("aria-expanded", String(open));
    return;
  }

  const collapsed = document.body.classList.toggle("sidebar-collapsed");
  dom.sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
}

function bindEvents() {
  dom.presetList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-preset]");

    if (button) {
      selectPreset(button.dataset.preset);
    }
  });

  dom.checkAlignment.addEventListener("click", checkCurrentAlignment);
  dom.recordCandidate.addEventListener("click", recordCurrentCandidate);

  dom.candidateTableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-length]");

    if (button) {
      selectAnswer(Number(button.dataset.length));
    }
  });

  dom.lengthSlider.addEventListener("input", () => {
    stopPlayback();
    previewLength(Number(dom.lengthSlider.value));
  });
  dom.lengthSlider.addEventListener("change", commitPreview);

  dom.draggableRow.addEventListener("pointerdown", handlePointerDown);
  dom.draggableRow.addEventListener("pointermove", handlePointerMove);
  dom.draggableRow.addEventListener("pointerup", handlePointerEnd);
  dom.draggableRow.addEventListener("pointercancel", handlePointerEnd);
  dom.draggableRow.addEventListener("keydown", handleRowKeydown);

  dom.previousButton.addEventListener("click", () => {
    stopPlayback();
    goToCursor(app.cursor - 1);
  });

  dom.nextButton.addEventListener("click", () => {
    stopPlayback();
    advance();
  });

  dom.playButton.addEventListener("click", () => {
    if (app.playing) {
      stopPlayback();
      render();
      return;
    }

    if (!canAdvance()) {
      return;
    }

    app.playing = true;
    render();
    scheduleNext();
  });

  dom.resetButton.addEventListener("click", () => {
    selectPreset(app.presetId);
  });

  dom.speedSelect.addEventListener("change", () => {
    app.speed = Number(dom.speedSelect.value);

    if (app.playing) {
      window.clearTimeout(app.timer);
      scheduleNext();
    }
  });

  dom.timeline.addEventListener("input", () => {
    stopPlayback();
    goToCursor(Number(dom.timeline.value), false);
  });
  dom.timeline.addEventListener("change", announceCurrentState);

  dom.viewSwitch.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (button) {
      setView(button.dataset.view);
    }
  });

  document.querySelector(".panel-tabs").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-inspector-tab]");
    if (button) {
      setRecordTab(button.dataset.inspectorTab);
    }
  });

  dom.sidebarToggle.addEventListener("click", toggleSidebar);
  dom.lessonSearch.addEventListener("input", () => {
    const query = dom.lessonSearch.value.trim().toLowerCase();
    document.querySelectorAll("[data-lesson]").forEach((item) => {
      item.hidden = query !== "" && !item.textContent.toLowerCase().includes(query);
    });
  });
  dom.inspectorToggle.addEventListener("click", () => {
    const open = document.body.classList.toggle("inspector-open");
    dom.inspectorToggle.setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      document.body.classList.remove("sidebar-open", "inspector-open");
      dom.sidebarToggle.setAttribute("aria-expanded", String(!window.matchMedia("(max-width: 1180px)").matches));
      dom.inspectorToggle.setAttribute("aria-expanded", "false");
    }
  });

  window.addEventListener("resize", () => {
    if (app.data && !app.drag) {
      measureCharacterUnit();
      render();
    }
  });
}

async function init() {
  bindEvents();
  if (window.matchMedia("(max-width: 1180px)").matches) {
    dom.sidebarToggle.setAttribute("aria-expanded", "false");
  }

  try {
    app.data = await loadJson("../data/d1.json");
    renderStaticContent();
    selectPreset(app.data.presets[0].id);

    dom.lengthSlider.disabled = false;
    dom.resetButton.disabled = false;
    dom.speedSelect.disabled = false;
    document.body.classList.remove("is-loading");
  } catch (error) {
    console.error("难点 1 初始化失败", error);
    dom.pageTitle.textContent = "实验数据读取失败";
    dom.pageSubtitle.textContent = "请确认通过 HTTP 服务打开页面，并检查 data/d1.json 是否存在。";
    dom.stepLabel.textContent = "无法开始实验";
    dom.stepText.textContent = "不要直接双击 HTML 文件；请使用 Live Server 或其他 Web Server。";
    dom.dataError.hidden = false;
    dom.dataError.textContent = `${error.message}。数据路径应为 ../data/d1.json。`;
  }
}

init();
