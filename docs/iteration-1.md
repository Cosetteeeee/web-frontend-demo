# 迭代进展报告（含 AI 对比分析）

> **使用说明（提交时请保留本框）**
> - 本模板**三个迭代通用**：迭代①（难点 1 完成＋难点 2、3 骨架）、迭代②（3 个难点网页完成）、迭代③（网站整体完成）。每次迭代复制一份填写，存为仓库 `docs/iteration-1.md`、`docs/iteration-2.md`、`docs/iteration-3.md`、。
> - 提交时限：见第11周，章节栏目“课程报告交流安排”。
> - **第 4 节「AI 辅助记录与对比分析」为固定必填章节**，单独计分（占总评 10%，贯穿三次报告）。
> - Git 提交记录是过程性证据：报告中引用的提交号须能在仓库提交历史中查到。
> - 演示与互检一律从克隆副本运行，代码中不得出现本地绝对路径；数据文件用相对路径引用。

## 0. 基本信息

| 项 | 内容 |
|---|---|
| 姓名 / 班内编号 | 谢晓萌 / 37 |
| 班级 | 25计科1 |
| 选题名称 | KMP 字符串匹配交互演示 |
| 迭代编号 | ☑ 迭代①（难点 1 完成＋难点 2、3 骨架）　□ 迭代②（3 个难点网页完成）　□ 迭代③（网站整体完成） |
| 仓库链接 | https://gitee.com/cosetteeeee/web-frontend-demo （GitHub 镜像：https://github.com/Cosetteeeee/web-frontend-demo） |
| 在线演示链接 | 迭代③填写；本迭代提供仓库根目录的单文件演示 `d1.html`（双击即可打开，无需构建） |
| 本报告对应提交区间 | 从 `ccf3338` 到 `97e554f` |
| 提交日期 | 2026-11-28 |

## 1. 本迭代目标与完成情况

对照开题报告中「难点分析与演示策略」的三个难点逐项说明，不许只写一句"已完成"。

| 计划项（摘自开题报告） | 完成状态 | 说明 / 未完成原因 |
|---|---|---|
| 难点 1：`next` 数组递推与连续回退（LPS 构造，步进推演型） | ☑完成　□部分　□未做 | 单屏工作台完整可演示：默认 `ABABABACA` / `ABABACA` 生成 34 步、1080 帧；支持播放/暂停、前后单步、`[` `]` 跳阶段、0.25–2 倍速、拖进度条，代码行高亮与日志同步；`AAAA…` 预设可以看到 `k = next[k]` 连续回退，另带错误变体 `advance i (bug)` 与六道四选一测验。 |
| 难点 2：最长相等真前后缀对齐实验（构建拼装型） | □完成　☑部分　□未做 | 独立「对齐实验」视图已能跑通主流程：两条字符带拖动吸附（STEP 88 / CELL 80，长串不缩放、横向滚动）、先猜后验、候选记录与「选最长」、`next[j]` 结果联动、三组预设与自定义 2–8 字符串。未完成：四步引导只落地了任务 1（认位置），任务 2–4 未做；`next` 与 `lps` 的表述口径未统一；完成状态未持久化。该页曾按 2026-11-24 演示需要临时下线，2026-11-28 重新接入站点（`893bc2b`）。 |
| 难点 3：KMP 与朴素匹配的失配过程对照（对照比较型） | □完成　☑部分　□未做 | 已搭出独立页面：朴素/KMP 左右双栏、按「第 k 次比较」同步单步、失配红框与复用绿框、`next` 表当前值高亮、主串指针轨迹（朴素 `4 → 1`、KMP `4 → 4`）与两侧比较次数（默认算例朴素 17 次 / KMP 11 次）、上一步/下一步/播放/重置/推进到下次失配。未做：自定义主串与模式串、步骤过滤「只看失配」独立时间轴、点击 `next` 值查看解释、完成度持久化。 |

**本迭代范围自查**（按本迭代勾选）：

- 迭代①：难点 1 完成（页面与交互可完整演示）☑；难点 2、难点 3 已搭出页面骨架（结构与占位交互）☑
- 迭代②：难点 1、难点 2、难点 3 三个难点网页全部完成（各自交互可跑通）☐
- 迭代③：网站整体完成（导航串联全部页面、整体打磨、可在线访问）☐

## 2. 功能与交互变化清单

相对上一迭代的增量（迭代①填「相对开题原型」的变化）。

| 类型 | 功能 / 交互点 | 说明 | 相关提交 |
|---|---|---|---|
| 新增 | KMP 可视化工作台（LPS 构造 + 搜索两阶段） | Remotion 帧时间轴 + Canvas 2D 整帧重绘；字符格、指针、比较连线、LPS 表、回退位移与匹配区间由 `engine.js` 的状态快照驱动 | `08aa493` |
| 新增 | 动画层缓动与指针标签插值 | 失配回退时模式串、连线、匹配区间连续滑动；指针标签显示 `i 4 → 5` 过渡，不再中途跳数 | `9199d65` |
| 新增 | 正确 / 错误双变体 | `advance i (bug)` 在 `j = next[j-1]` 后再 `i += 1`，默认输入下真实起点 2 被漏配成 -1 | `08aa493` |
| 新增 | 输入面板与预设、随机重叠用例、六道四选一测验 | 文本 0–16、模式串 1–10 个大写字母；测验带解释与回看步骤 | `08aa493`、`2a593f1` |
| 新增 | 讲解视图 | 7 个小节 + 复杂度表 + 逐步演示，支持从侧栏概念跳锚点 | `3052361`、`2a593f1` |
| 新增 | 本课侧栏（学习路径 + 概念笔记） | 阶段按钮跳转动画阶段并随当前步骤高亮，概念按钮打开对应讲解 | `3052361` |
| 新增 | 手绘墨线卡片与选中态方框 | 单道描边圆角矩形 + 尺寸变化重绘，替换原先浅色直线分割 | `622cf1f`、`a7078fa` |
| 新增 | 右栏宽度与三块卡片高度可拖拽 | 宽度按视口比例保存（上限 38%，下限 300px，窗口缩放时整体跟随），三块高度按比例 | `6d7f6d9` |
| 新增 | 播放条居中收缩、输入面板参考图排版 | 控制行按实际宽度逐级省略，不出现竖排文字 | `851f2a3` |
| 新增 | 对齐实验页（难点二） | DOM 字符带拖动吸附、合法性与真前后缀判定、候选记录、最长选择、`next[j]` 联动、四步引导 | `893bc2b`（入口）、`2a593f1`（文件） |
| 新增 | 匹配与回退对照页（难点三骨架） | 双栏同步单步与失配处理、`next` 高亮、指针轨迹、比较次数、三组预设、中英文案 | `893bc2b`、`97e554f` |
| 新增 | 设置页、中英切换、单文件演示入口 | 语言（中/英）、背景（白/网格/点阵）、日志面板开关；根目录 `d1.html` 内联 JS/CSS/数据/字体（约 1.7 MB），双击可看 | `2a593f1` |
| 修改 | 动画高亮方式与配色 | 去掉彩色套框，高亮直接改字符格自身圆角描边/底色/文字色；匹配线移到框外，复用括号端点对齐字符格边缘 | `9199d65`、`2a593f1` |
| 修改 | 侧栏从「全课程知识树」改为本课导航 | 去掉无关知识点与课程搜索，改为学习路径 + 概念笔记 + 复杂度摘要 | `3052361` |
| 修改 | 开题报告难点编号互换 | 难点一改为 `next` 递推（LPS 工作台，演示主打），难点二改为对齐实验；三难点定义同步 | `2a593f1` |
| 修改 | 左栏「学习路径」03 指向 | 由可视化内的 `search` 阶段跳转改为难点三 `compare` 视图入口，01/02/03 与三个页面一一对应 | `97e554f` |
| 修改 | 字体与字号基底 | 自托管 JetBrains Mono，中文回退 PingFang SC / Microsoft YaHei；修复 `<code>` 被 UA 样式覆盖成 monospace 的问题 | `538e173` |
| 修改 | README 改为项目自述 | 按原创定位重写开头，写清页面与模块分工 | `7d2f9a8` |
| 删除 | 可视化内 `search` 阶段的侧栏入口 | 该阶段改由难点三对照页承担，工作台仍可用播放条到达搜索阶段 | `97e554f` |
| 删除 | 对齐实验的站点入口（临时） | 2026-11-24 展示前为聚焦难点一动画，`SHOW_ALIGN_LAB` 置 false；2026-11-28 恢复为 true | `893bc2b` |

## 3. 关键技术问题与解决过程

至少 1 条，按「问题 → 排查 → 解决 → 验证」四步写；可附关键代码片段（每段不超过 20 行）。

### 问题 1：手绘墨线外框在拉伸与快速拖动时变形

1. **问题**：手绘墨线外框在拖拽右栏、收起侧栏时会出现边框变粗、转角断线、快速拖动时重影。
2. **排查过程**：截图放大后逐层检查边框实现，发现三层叠加：`border` 1px + `feDisplacementMap` 位移层 + rough.js 默认的 multi-stroke（同一路径描两遍）；再快速拖宽时盒子被拉伸，SVG 路径随之缩放，线宽也跟着变。
3. **解决方案**：改为 rough.js 单道闭合圆角路径（`disableMultiStroke` + `preserveVertices`，roughness 0.22 / bowing 0.12），第二道极淡重描单独控制；给路径加 `vector-effect: non-scaling-stroke`，并用 `ResizeObserver` 在尺寸变化时按新宽高重绘。
4. **如何验证已解决**：把右栏从最小拖到最大、快速来回拖动并逐帧截图，线宽恒定、四角闭合、无重影；收起侧栏动画过程中边框与右侧日志左边界位置不变。
5. **相关提交**：`622cf1f`、`a7078fa`、`b63522a`

```js
const path = rc.path(roundedRectPath(w, h, radius), {
  stroke: INK,
  strokeWidth,
  fill: 'none',
  roughness,
  bowing,
  seed,
  disableMultiStroke: true,
  preserveVertices: true,
});
/* 盒子被拉伸时线宽不跟着缩放：否则快速拖宽左/右边框会变粗、拖窄会变细 */
path.setAttribute('vector-effect', 'non-scaling-stroke');
```

### 问题 2：切换视图后播放按钮与播放器状态失步

1. **问题**：点播放后切到「对齐实验」或「讲解」再切回，按钮显示「暂停」但点了没有反应，动画无法暂停。
2. **排查过程**：`Player` 只在 `view === 'visual'` 时挂载，切换视图会卸载实例，但 React 里的 `isPlaying` 状态没有跟着复位；`togglePlay` 只看 state，于是走「暂停」分支去调用已被卸载的实例。
3. **解决方案**：切换视图时主动 `player.pause()` 并复位 `isPlaying`；`togglePlay` 与按钮状态都先读播放器实例的真实状态 `player.isPlaying()`，state 只作兜底。
4. **如何验证已解决**：按「播放 → 切视图 → 切回 → 点暂停 → 点播放」的路径实际点击，动画可暂停/恢复，控制台无报错；`npm run build` 通过。
5. **相关提交**：`2a593f1`（`src/App.jsx`）

```js
/* 离开可视化视图就暂停：Player 会被卸载，否则状态会停在「正在播放」 */
useEffect(() => {
  if (view === 'visual') return;
  playerRef.current?.pause();
  setIsPlaying(false);
}, [view]);

const togglePlay = useCallback(() => {
  const player = playerRef.current;
  if (!player) return;
  // 以播放器实例的真实状态为准：切换视图后 Player 会重新挂载，
  // 只依赖 React state 会出现「按钮显示暂停但点了没反应」
  if (player.isPlaying() || isPlaying) { pause(); return; }
  player.play();
}, [isPlaying, pause]);
```

### 问题 3：难点三双算法轨迹长度不同，无法同步单步

1. **问题**：难点三要求两侧「同步一步」，但朴素匹配与 KMP 的比较次数、失配位置和结束时间都不同，直接按各自步骤播放会让两栏错位。
2. **排查过程**：分别统计两侧轨迹——默认算例 `ABABABABC` / `ABABC`，朴素 17 次比较、KMP 11 次；朴素在失配后 `start += 1`，下一次比较的 `i` 会回退，KMP 只让 `j = next[j-1]`。两侧没有共同的时间刻度。
3. **解决方案**：把「一次字符比较」定义为统一步骤单位，两侧各自生成步骤序列后按序号对齐成帧；一侧先结束时保持其终态快照（`done: true`），另一侧继续推进，保证比较过程真实。
4. **如何验证已解决**：默认算例逐帧核对：第 5 帧两侧都停在 `text[4] = A` 与 `pattern[4] = C`；第 6 帧朴素指针 `4 → 1`（回退 3 格）、KMP `4 → 4`（`j = next[3] = 2`，复用 2 个字符）；末帧朴素 17 次比较找到起点 text[4]，KMP 11 次比较同样得到起点 text[4]。
5. **相关提交**：`893bc2b`、`97e554f`

```js
const total = Math.max(naive.steps.length, kmp.steps.length, 1);
const frames = [];
for (let index = 0; index < total; index += 1) {
  frames.push({ index, naive: stateAt(naive, index), kmp: stateAt(kmp, index) });
}

function stateAt(trace, index) {
  const step = trace.steps[index];
  if (step) return { ...step, done: false };
  return { ...trace.final };   // 一侧先结束：保持终态
}
```

### 问题 4：离线双击 HTML 打开是空白页

1. **问题**：别人直接双击或静态打开 `d1.html` 时是空白页，只有 `npm run dev` 才能看到内容。
2. **排查过程**：`index.html` 挂的是 `/src/main.jsx`，JSX 与课程数据都需要 Vite 编译/请求，`src/index.html` 还是 0 字节，直接打开必然白屏。
3. **解决方案**：用 `vite-plugin-singlefile` 把 JS、CSS、`data/*.json` 与字体全部内联，生成约 1.7 MB 的根目录 `d1.html`；`src/d1.html` 改为静态跳转到它。
4. **如何验证已解决**：用 `file://` 直接打开 `d1.html` 实测：播放、步进、变体切换、测验、设置页、中英切换均可用；另实际下载 Gitee 仓库 ZIP 解压后双击复测。
5. **相关提交**：`2a593f1`

```js
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  build: {
    outDir: 'single',
    assetsInlineLimit: 100000000,  // 字体与图片一并内联
    cssCodeSplit: false,
    rollupOptions: {
      input: { main: resolve(process.cwd(), 'index.html') },
      output: { inlineDynamicImports: true },
    },
  },
});
// postbuild：single/index.html → 仓库根目录 d1.html
copyFileSync('single/index.html', 'd1.html');
```

## 4. AI 辅助记录与对比分析（固定必填，单独计分）

### 4.1 AI 使用清单

列出本迭代所有由 AI 参与（生成 / 解释 / 调试 / 重构）的代码段，不许笼统写"部分代码使用了 AI"。

| # | 功能点 | AI 工具 | 提示词要点 | AI 给出的内容 | 采用情况 |
|---|---|---|---|---|---|
| 1 | 同类作品调研与迭代①范围拆分 | omp 编码智能体（终端 AI 助手） | 「读取课程要求和开题说明，分析迭代一如何实现；上网找 UI 成熟、互动流畅的算法演示网页」 | VizLearn / Hudson / Red Blob / lobb.nz 等公开作品的功能清单与设计可借鉴点，迭代①边界（难点 1 完整、2/3 骨架） | ☑直接采用　□小改　□大改　□弃用 |
| 2 | 难点一工作台骨架（DOM 版） | omp | 「按单屏算法工作台的风格搭建迭代一难点一的框架，数据与文案放进 d1.json」 | `data/d1.json`、`src/js/d1.js` 状态机、候选判定与时间轴 | □直接采用　□小改　☑大改　□弃用 |
| 3 | 公开页面的 DOM/动画机制分析 | omp | 「能不能读取这个网页的源代码，继续分析交互和动画」 | 定位到「算法预生成步骤快照 → Remotion 帧时间轴 → Canvas 2D 整帧重绘」，并给出错误变体真实步骤的做法 | ☑直接采用　□小改　□大改　□弃用 |
| 4 | 难点一重写（React + Remotion + Canvas） | omp | 「用你分析出的这套机制重新写一版难点一」 | `engine.js` 快照与帧映射、`draw.js` 场景、`code.js` 双语言行映射、`quiz.js` | □直接采用　☑小改　□大改　□弃用 |
| 5 | 手绘墨线卡片 / 选中态方框 | omp | 截图 +「右边和下面圆角黑边框、手绘风格怎么实现」「外框有点粗、转角有锯齿，再改一版」 | CSS 变体对照页 → rough.js 单描边闭合路径组件 `InkCard/InkRule/InkOutline` | □直接采用　☑小改　□大改　□弃用 |
| 6 | 右栏与三块卡片拖拽伸缩、播放条收缩 | omp | 「加上伸缩功能，最大值大概是这么大」「永远保持一个相对最大值」「没缩到特别短不要隐藏」 | `Inspector/Splitter` + 比例存储、按实际宽度逐级省略控件 | □直接采用　☑小改　□大改　□弃用 |
| 7 | 侧栏重设计、讲解页改版 | omp | 「侧边栏知识点有点多余，重新设计」「讲解按示例把 md 格式改丰富」 | 学习路径 + 概念笔记结构、7 节讲解与锚点定位 | ☑直接采用　□小改　□大改　□弃用 |
| 8 | 对齐实验页（难点二） | omp | 「现在只需要写难点一（对齐实验），把七步都写出来」「长字符和短字符框一样大」 | `AlignmentLab.jsx`、`align.js` 判定与 `next` 联动、候选与引导 | □直接采用　□小改　☑大改　□弃用 |
| 9 | 设置页与中英切换 | omp | 「左下角键盘图标换成设置，点进去这样，语言只保留中英」+ 5 张参考截图 | 设置页三块卡片、`prefs.js`、`i18n.js` 英文表、视图与快捷键整理 | □直接采用　☑小改　□大改　□弃用 |
| 10 | 单文件离线演示 | omp | 「如果别人直接预览 d1.html 怎么办」「对方没有环境还能打开吗」 | `vite.single.config.js` + `vite-plugin-singlefile` + postbuild 复制脚本 | ☑直接采用　□小改　□大改　□弃用 |
| 11 | 难点三对照页骨架 | omp | 「难点三先做个骨架出来，难点二的接口也可以打开」 | `compare/engine.js` 双轨迹与帧对齐、`CompareLab.jsx`、`data/d3.json`、侧栏与顶栏入口 | □直接采用　☑小改　□大改　□弃用 |
| 12 | 测验四选一与 bug 变体 | omp | 「测验里最好一道题四个选项」 | 六道四选一题目、干扰项与中英两套字段 | ☑直接采用　□小改　□大改　□弃用 |

### 4.2 对比分析（至少 1 组）

选**一处**「AI 生成版 vs 自己手写版」的同功能对比，贴出两版关键代码（各不超过 20 行），从可读性、可维护性、正确性三个维度评价。

#### 对比 1：`next` 数组的生成

（AI 版代码）

```js
export function borderLength(text) {
  const n = text.length;
  for (let L = n - 1; L > 0; L -= 1) {
    if (text.slice(0, L) === text.slice(n - L)) return L;
  }
  return 0;
}
export function nextArray(text) {
  const out = [0];
  for (let j = 1; j <= text.length; j += 1) out.push(borderLength(text.slice(0, j)));
  return out;
}
```

（自己手写版代码）

```js
function nextArray(p) {
  var next = [0, 0];
  var k = 0;
  for (var i = 1; i < p.length; i = i + 1) {
    while (k > 0 && p.charAt(i) !== p.charAt(k)) k = next[k];
    if (p.charAt(i) === p.charAt(k)) k = k + 1;
    next[i + 1] = k;
  }
  return next;
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 先解释「border 是最长相等真前后缀」再逐前缀调用，定义直观 | 递推式写法要把 `next[k]` 回退和 `k = k + 1` 连起来读，初看更绕 | AI 版对没学过 KMP 的人更友好 |
| 可维护性 | 两个小函数各做一件事，改判定规则只需动 `borderLength` | 单函数一次遍历，改动集中在 8 行内 | 手写版更紧凑，AI 版更好拆分 |
| 正确性 / bug | 与开题定义一致，`ABAB → [0,0,0,1,2]`；但每个前缀都重新切片比较，复杂度 `O(n²)` | 同样是 `ABAB → [0,0,0,1,2]`，`ABABC → [0,0,0,1,2,0]`，一次遍历 `O(n)` | 结果一致；长串时 AI 版会慢，手写版是 KMP 本来的写法 |

#### 对比 2：对齐实验的合法性判定

（AI 版代码）

```js
export function judgeAlignment(text, L) {
  const n = text.length;
  const length = Math.max(0, Math.min(n, Math.round(Number(L) || 0)));
  if (length <= 0) return null;
  const prefix = text.slice(0, length);
  const suffix = text.slice(n - length);
  const compared = [...prefix].map((ch, i) => ({ a: ch, b: suffix[i], equal: ch === suffix[i] }));
  const firstDiff = compared.findIndex((item) => !item.equal);
  const equal = firstDiff < 0;
  return { L: length, prefix, suffix, compared, equal, proper: length < n, valid: equal && length < n, firstDiff: equal ? null : firstDiff };
}
```

（自己手写版代码）

```js
function judge(text, L) {
  var n = text.length;
  if (L > n) L = n;
  var prefix = text.substr(0, L);
  var suffix = text.substr(n - L, L);
  return {
    L: L,
    prefix: prefix,
    suffix: suffix,
    equal: prefix === suffix,
    valid: prefix === suffix && L < n
  };
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 一次给出前缀、后缀、逐字符比较表、首个不同位置，字段多但都写明了 | 只有判定结果，读者要自己判断「为什么非法」 | AI 版能直接支撑「不合法」面板的文案 |
| 可维护性 | 输入先做取整与越界钳制，外部传什么都不会抛错 | 只处理了越界，没防负数和非法值 | AI 版更稳，手写版依赖调用方保证参数 |
| 正确性 / bug | `valid = equal && proper`，`ABAB` 的 L = 4 判为非法（不是真前后缀），逻辑正确 | 同一判定结果；但少了逐字符明细，UI 无法指出第几个字符不同 | 判定一致，AI 版信息更全 |

#### 对比 3：右栏宽度的伸缩钳制

（AI 版代码）

```js
function clampInspectorRatio(ratio, viewportWidth) {
  const low = Math.min(INSPECTOR_MIN_PX / viewportWidth, INSPECTOR_MAX_RATIO);
  return Math.min(Math.max(ratio, low), INSPECTOR_MAX_RATIO);
}
function inspectorWidthOf(ratio, viewportWidth) {
  const max = Math.max(INSPECTOR_MIN_PX, Math.round(viewportWidth * INSPECTOR_MAX_RATIO));
  return Math.round(Math.min(Math.max(clampInspectorRatio(ratio, viewportWidth) * viewportWidth, INSPECTOR_MIN_PX), max));
}
```

（自己手写版代码）

```js
function clampWidth(width, viewportWidth) {
  var low = 300;
  var high = viewportWidth * 0.38;
  if (high < low) high = low;
  if (width < low) width = low;
  if (width > high) width = high;
  return Math.round(width);
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 存比例、渲染时再算像素，多一层换算，但注释写明了为什么用比例 | 直接算像素，一眼能看懂上下限 | 手写版更好读 |
| 可维护性 | 窗口缩放时右栏按比例跟随；改上下限只动两个常量 | 只保存像素值，窗口变大后右栏占比变小，要重新拖 | AI 版更符合「相对最大值」的需求 |
| 正确性 / bug | 小窗口下 `low` 会被压到 `INSPECTOR_MAX_RATIO` 以内，不会出现下限大于上限 | `high = max(low, 38%)` 处理了同样的情况，结果等价 | 结果一致；持久化行为不同 |

#### 对比 4：难点三的双栏帧对齐

（AI 版代码）

```js
const total = Math.max(naive.steps.length, kmp.steps.length, 1);
const frames = [];
for (let index = 0; index < total; index += 1) {
  frames.push({ index, naive: stateAt(naive, index), kmp: stateAt(kmp, index) });
}
function stateAt(trace, index) {
  const step = trace.steps[index];
  if (step) return { ...step, done: false };
  return { ...trace.final };
}
```

（自己手写版代码）

```js
function zip(left, right) {
  var n = Math.max(left.length, right.length);
  var out = [];
  for (var k = 0; k < n; k = k + 1) {
    out.push({
      left: left[k] || left[left.length - 1],
      right: right[k] || right[right.length - 1]
    });
  }
  return out;
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | `stateAt` 单独一个函数，`done` 语义显式 | 一行三元取值，短但不说明「为什么最后一个会重复」 | AI 版更好读 |
| 可维护性 | 帧里带序号与两侧完整快照，加「只看失配」时可在同一层扩展 | 只有左右两个字段，扩展要改结构 | AI 版更便于迭代② |
| 正确性 / bug | 一侧先结束时返回终态副本，两栏不会错位；默认算例 17 / 11 次比较符合预期 | 结果一致；但共享同一个终态对象，若后续原地修改会互相影响 | 行为一致，AI 版更安全 |

#### 对比 5：失配时的状态文案

（AI 版代码，`statusOf` 的失配分支）

```js
const nextI = state.start + 1;
const retreat = nextI < state.i ? `（i 回退 ${state.i - nextI} 格）` : '';
return en
  ? `text[${state.i}] ≠ pattern[${state.j}] → mismatch: start ${state.start} → ${nextI}, next comparison from i = ${nextI}${nextI < state.i ? ` (i moves back ${state.i - nextI})` : ''}.`
  : `text[${state.i}] ≠ pattern[${state.j}] 失配：起点 ${state.start} → ${nextI}，下一次比较从 i = ${nextI} 重新开始${retreat}。`;
```

（自己手写版代码）

```js
function mismatchText(s) {
  var nextI = s.start + 1;
  return 'text[' + s.i + '] ≠ pattern[' + s.j + '] 失配：起点 ' + s.start + ' → ' + nextI + '。';
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 中英文案写在同一行三元里，单行很长，但分支集中在一处 | 一个函数一句话，拼接清楚 | 手写版更好读 |
| 可维护性 | 中英两套文案同步维护，改一处必须改两处；`nextI`、`retreat` 复用于两条文案 | 只维护中文，要加英文得再写一份 | 加英文时 AI 版省事，单语时手写版更轻 |
| 正确性 / bug | 判断与文案一致，额外给出「i 回退 N 格」的数量 | 判断一致，但少了回退格数，学生看不出回退了多少 | AI 版信息更全，手写版不算错 |

#### 对比 6：本地配置的读取与校验

（AI 版代码，`src/App.jsx`）

```js
function storedConfig(fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE.config));
    if (/^[A-Z]{0,16}$/.test(value?.text) && /^[A-Z]{1,10}$/.test(value?.pattern) && ['correct', 'advanceI'].includes(value?.mode)) return value;
  } catch { /* Ignore invalid or unavailable local state. */ }
  return { ...fallback };
}
```

（自己手写版代码）

```js
function loadConfig(def) {
  var raw = localStorage.getItem('kmp:config');
  if (!raw) return def;
  var v = null;
  try { v = JSON.parse(raw); } catch (e) { return def; }
  if (!v || !v.text || !v.pattern) return def;
  return { text: v.text, pattern: v.pattern, mode: v.mode || 'correct' };
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 一行正则同时完成字符集、长度与变体白名单校验，条件密 | 先取原始值、再解析、再判空，步骤清楚 | 手写版分步更好读 |
| 可维护性 | 长度与字符集写在正则里，改规则要重新读正则；`fallback` 用展开复制，不会污染默认配置 | 规则散在 `if` 里，加校验要插新分支；返回对象直接复用了 `def` 的引用风险低但没防 | AI 版校验集中，手写版结构松 |
| 正确性 / bug | 非法长度、非法字符、未知 `mode` 都会回退到默认配置 | 只判非空：本地存了 `text: "abc"`（小写）也会加载，画布可能画不出预期字符；`mode` 传错值同样放行 | AI 版更稳，手写版存在脏数据入口 |

### 4.3 验证方式

说明如何验证 AI 生成的代码：浏览器实测了哪些边界情况？是否逐行核读、理解每一行？是否发现并修掉了 AI 版的问题？（如：空数据、极端参数、刷新后状态恢复等）

- 逐行核对理解的做法：按数据流顺序读——`engine.js` 生成步骤快照 → `buildTimeline` 映射帧 → `draw.js` 按帧绘制，`align.js` 与 `compare/engine.js` 同理；扫一遍不算读过。每行都要能说出它的输入、输出和存在的理由；拿不准的行用最小输入手推一遍（如 `ABAB` 的 `next` 应为 `[0,0,0,1,2]`），或在浏览器里打日志/断点核对实际值；讲不清的行就按同一功能重写一版对照，输出一致才算理解（4.2 的手写版就是这样来的）。
- 每个功能都用真实鼠标/键盘在浏览器里走一遍，不只停在读代码：真实拖拽字符带（从整串重叠向右拖两格吸附为 `L = 2`）、三组预设、错误答案分支、播放→暂停→单步→重置、历史回退到中间状态。
- 逐帧截图核对动画：同场景的录像与自己的画布在同一帧比较圆角、填色、指针与匹配线位置，发现并修掉了复用括号右偏半格、上下标交叠、失配红框在滑动中提前变绿、绿色匹配线与方框交错等问题。
- 发现并修掉的典型问题（都先在浏览器里复现）：候选表已有记录时，空状态提示仍然显示——`hidden` 被 `.empty-state { display: grid }` 覆盖；侧栏收起时宽栏文字挤压换行、播放条右边框抖动——改为固定像素位移、按容器实际宽度省略控件；代码区英文仍是浏览器默认等宽字体——`<code>` 的 UA 样式压过了继承；目录搜索一开始只是外观、没有过滤功能，改成了真实文本过滤。
- 边界情况：空文本、模式串比文本长、`AAAA…` 长边界、390px 窄屏（无页面级横向溢出，字符区内部滚动）、刷新后输入与偏好恢复、中英切换后文案完整。
- 构建与交付：`npm run build`（含单文件版）通过；用 `file://` 双击 `d1.html`、下载仓库 ZIP 解压后双击，两种离线路径都实测可用。
- 早期「看起来能用但没实现」的控件也一并处理了：快捷键表按实际按键重排；仍待做的是「首页」按钮只有高亮、没有页面（计划迭代②补首页导航）。

### 4.4 本迭代 AI 使用反思

- AI 帮助最大的环节：在我已经确定的主题方向下，提供把想法变成可运行网页的技术支持——先给出可选的技术路线（React + Remotion 帧时间轴、Canvas 2D 整帧重绘、rough.js 手绘描边、Shiki 代码高亮），并说明每层负责什么；再把口头的交互要求落成具体的状态机与数据结构（步骤快照、帧映射、候选列表、双栏帧对齐）；遇到「边框变粗」「标签交叠」这类几何问题，能一次给出多套可对比的实现（边框变体页、配色方案、排版版本），我再截图逐帧验收收敛到最终版。效果是把「能不能做出来」这一步压缩到两三天，我的精力主要放在需求判断、参数取舍和验收上。
- 踩过的坑（如：生成的代码用了课内未讲的特性、命名风格与项目不一致）：
  - 第一版只借用了同类演示的配色和卡片，做成了「课程详情页」，与目标「单屏算法实验室」的差距很大，必须用截图纠正后才重写。
  - 引入 React + Remotion + rough.js + Shiki 一整套工具链，超出课内讲授范围，需要自己补文档并能在答辩时解释每一层的职责。
  - 视觉参数（线宽、圆角、间距、日志配色）AI 首版普遍偏粗偏艳，都要按参考图实测色值返工。
  - `next` 的开题定义（`next[j]` 取 `p[0..j-1]` 的最长真前后缀）与实现对 `lps` 的使用存在一位差异，属于开题符合性隐患，需要在迭代②统一口径。
  - AI 生成的 `nextArray` 用逐前缀暴力比较（`O(n²)`），字符串一长就明显变慢；4.2 的手写递推版才是 `O(n)`，这类「结果对但代价高」的代码不核读很难发现。
- 下一迭代的调整策略：先定数据模型与验收用例（字符串、期望步数、期望比较次数）再让 AI 写；每次改动限定一个区域、一次只验一个交互；对 AI 生成的几何/动画代码坚持逐帧截图核对，文字说明不作依据。

## 5. 迭代证据

### 5.1 Git 提交记录摘录

| 提交号 | 日期 | 说明 | 类型 |
|---|---|---|---|
| `ccf3338` | 2026-11-08 | 提交开题说明 | 文档 |
| `d491142` | 2026-11-15 | 第一版demo | 功能 |
| `08aa493` | 2026-11-15 | feat(scene): KMP 可视化工作台与逐步动画 | 功能 |
| `9199d65` | 2026-11-19 | feat(anim): 动画层改为缓动混色与指针标签插值 | 功能 |
| `3052361` | 2026-11-19 | feat(data): 侧栏数据改为阶段/概念结构，讲解页支持锚点定位 | 功能 |
| `538e173` | 2026-11-19 | chore(font): 自托管 JetBrains Mono 并统一字号基底 | 重构 |
| `622cf1f` | 2026-11-19 | feat(ui): 手绘墨线卡片外框与选中态方框 | 功能 |
| `6d7f6d9` | 2026-11-19 | feat(layout): 右栏宽度与三块卡片高度可拖拽伸缩 | 功能 |
| `851f2a3` | 2026-11-19 | feat(side-panels): 播放条居中收缩与输入面板参考图排版 | 功能 |
| `a7078fa` | 2026-11-19 | style(theme): 手绘面板样式、日志与代码配色、白底画布 | 重构 |
| `b63522a` | 2026-11-19 | fix(splitter): 拖拽期间禁用文本选中，松开后恢复 | 修复 |
| `7d2f9a8` | 2026-11-19 | docs: README 开头改为项目自述 | 文档 |
| `2a593f1` | 2026-11-25 | feat: 设置页与中英切换、讲解改版、单文件演示入口 | 功能 |
| `893bc2b` | 2026-11-28 | feat(compare): 难点三对照页骨架，打开难点二对齐实验入口 | 功能 |
| `97e554f` | 2026-11-28 | feat(nav): 侧栏 03 指向对照页，补中英标签与页面样式 | 功能 |

### 5.2 工作量与 AI 占比自估

| 项 | 自估 |
|---|---|
| 本迭代总投入（小时） | 约 24 h |
| AI 参与的代码占总代码量比例 | 约 90% |
| 完全手写的代码比例 | 约 10%（需求拆分、验收用例、文案与参数规则 ；站点源码行基本由 AI 落笔） |

## 6. 下迭代计划

- 下一迭代最重要的 1—3 件事：
  1. 难点三补完整：自定义主串/模式串、步骤过滤「只看失配」独立时间轴、点击 `next` 值解释、完成度持久化。
  2. 首页导航：三个难点入口、学习顺序与完成状态，串联顶栏/左栏现有入口。
  3. 修复难点一的矛盾点：开题把 `next[j]` 定义成 `p[0..j-1]` 的最长真前后缀，画布却按 `lps[i]` 取值，两处错一位；迭代②先统一表述，再把「复用」标注改取 `lps[j - 1]`，让代码、画布和讲解对得上。难点二同步收尾：四步引导任务全部落地。

---

**评分提示**：本报告按「完成度与真实性、AI 对比分析质量、过程证据充分性」三方面综合评定；其中 AI 对比分析质量占总评 10%，贯穿三次报告单独计分。抽查 Git 历史核对提交区间，报告内容与提交记录对不上的按真实性扣分。
