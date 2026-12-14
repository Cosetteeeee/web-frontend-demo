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
| 迭代编号 | □ 迭代①（难点 1 完成＋难点 2、3 骨架）　☑ 迭代②（3 个难点网页完成）　□ 迭代③（网站整体完成） |
| 仓库链接 | https://gitee.com/cosetteeeee/web-frontend-demo （GitHub 镜像：https://github.com/Cosetteeeee/web-frontend-demo） |
| 在线演示链接 | 迭代③填写；本迭代四个页面已拆成真实入口 `index.html`、`d1.html`、`d2.html`、`d3.html`，`npm run build` 后用 `npm run preview` 即可打开 |
| 本报告对应提交区间 | 从 `c0e7c87` 到 `a546a8f` |
| 提交日期 | 2026-12-14 |

## 1. 本迭代目标与完成情况

对照开题报告中「难点分析与演示策略」的三个难点逐项说明，不许只写一句"已完成"。

| 计划项（摘自开题报告） | 完成状态 | 说明 / 未完成原因 |
|---|---|---|
| 难点 1：`next` 数组递推与连续回退（LPS 构造，步进推演型） | ☑完成　□部分　□未做 | 拆成独立页面后工作台仍可完整演示：默认 `ABABABACA` / `ABABACA` 生成 34 步、1080 帧，播放/暂停、前后单步、跳阶段、0.25–2 倍速、进度条、代码行高亮与日志全部可用。本迭代修掉两处口径问题：`lpsKLabel` 误取了 `i` 的值，蓝/黄两条指针标签会串位；测验「返回结果」一题的干扰项与正确答案重样。多页改造时右栏宽度拖拽丢失，已接回（300px ~ 38% 视口，比例存 `kmp:inspector-ratio`）。 |
| 难点 2：最长相等真前后缀对齐实验（构建拼装型） | ☑完成　□部分　□未做 | 四步引导全部落地（认位置 → 找合法重叠 → 排除整串 → 选最长），首访用一次性弹窗询问是否看引导，完成后写 `align:guide=done`，标题旁常驻「重看引导」。预选字符串改成单行输入 + 随机 + 应用（2–8 个大写字母，随机串必然带相等前后缀）；「选中最长」会校验是否漏了更长的合法候选。右栏四张卡高度可拖拽，整列宽度也能拖（极限与难点一一致：300px ~ 38% 视口），默认宽度沿用原来的 338px；播放条的重置键移到「上一候选」旁，与难点一同一顺序。候选与选择都写 localStorage，换页往返不丢。整页中英双语（页头、引导四步、判定卡、候选表、next 注释、aria 文案），英文模式下全页中文词组数 0。 |
| 难点 3：KMP 与朴素匹配的失配过程对照（对照比较型） | ☑完成　□部分　□未做 | 自定义串常驻输入行：文本 ≤16、模式串 ≤10 两个定宽输入框，配随机与应用；两栏之间加竖分隔条（左右各最多偏离中线 15%，每栏不窄于 340px）。新增「KMP 由你控制」接管模式：自动比较到失配停下，由用户在模式串上点一格决定回退点；选不对直接拒绝并给出两段字符，选短了给「可能跳过匹配起点」的警告，整轮结束时用最优 KMP 的结论比对，漏匹配时定位到那次回退并可重选，最佳比较次数记 `compare:drive-best`。动画补上最后一帧，两侧都能落到 final（默认算例朴素 17 次 / KMP 11 次、起点 `text[4]`）。接管时悬停预览改过一版：只给「要复用的那一段」加中性内描边，能不能选只标在悬停的那一格，已匹配的绿不再被整片染红。迭代①报告里列的三项增强（只看失配的独立时间轴、点击 `next` 值看解释、完成度持久化）本迭代未做，留到迭代③。 |

**本迭代范围自查**（按本迭代勾选）：

- 迭代①：难点 1 完成（页面与交互可完整演示）□；难点 2、难点 3 已搭出页面骨架（结构与占位交互）□
- 迭代②：难点 1、难点 2、难点 3 三个难点网页全部完成（各自交互可跑通）☑
- 迭代③：网站整体完成（导航串联全部页面、整体打磨、可在线访问）□

## 2. 功能与交互变化清单

相对上一迭代的增量（迭代①填「相对开题原型」的变化）。

| 类型 | 功能 / 交互点 | 说明 | 相关提交 |
|---|---|---|---|
| 新增 | 四个独立 HTML 入口与共用壳层 | `index`/`d1`/`d2`/`d3` 四个入口 + `src/entry` 挂载器；`AppShell` 承担顶栏页签、左侧栏、讲解与设置浮层，页面状态互不干扰；侧栏条目改成真实链接，按页高亮 | `f8a9dfe` |
| 新增 | 对齐实验四步引导与首访询问 | 欢迎卡 + 四步任务（认位置 / 找合法重叠 / 排除整串 / 选最长），完成写 `align:guide=done`；首次进入用 sessionStorage 问一次，关掉后高亮「重看引导」 | `3c7f622` |
| 新增 | 预选字符串表单 | 单行输入 + 随机 + 应用 + 情景预选；只收 2–8 个大写字母，随机串必然带相等前后缀；预设切换只清选中态、不清输入 | `3c7f622` |
| 新增 | 引导卡占右栏第一格 | 引导进行时任务卡占据「预选字符串」那一格，判定/候选/next 三格不变；四卡高度按卡片组合分别存比例 | `3c7f622` |
| 新增 | 匹配对照的接管驾驶 | 决策槽入口「我来接管 KMP」，从当前帧接续；失配后自己选回退点，选对继续播放、选短给警告、漏匹配给重选入口；最佳比较次数按情景记录 | `f295a1e` |
| 新增 | 对照页自定义串常驻输入行 | 情景下方一行：`输入` + 文本 133px + 模式串 94px + 随机 + 应用，两个框定宽，整组与情景组同宽 | `f295a1e` |
| 新增 | 对照页两栏竖分隔条 | 左栏宽度可拖，12px 分隔条即原来那道间隙；左右各最多偏离中线 15%，每栏不窄于 340px，比例存 `compare:split` | `f295a1e` |
| 新增 | 对齐实验右栏整列宽度拖拽 | 三列 grid（实验台 + 12px 分隔条 + 右栏），极限与难点一同一套常量；默认宽度按 `clamp(260px, 23.5vw, 338px)` 现算，拖过之后才按比例跟随 | `f295a1e` |
| 新增 | 列宽夹紧共用模块 | `src/components/sideWidth.js` 提供 `clampSideRatio` / `sideWidthOf` / `storedSideRatio`，难点一与难点二共用 | `f295a1e` |
| 新增 | 侧栏按页切换的概念笔记与底栏文案 | `notesByPage` / `footerByPage` 落到 `data/d1.json`，Sidebar 按当前页取，缺项回落到通用文案 | `f295a1e` |
| 修改 | 对照页表头并成一行 | 情景与输入共处一行，标题块高度决定表头高度，工作台顶部从 135px 上移到 117px；两行左右边缘都对齐 | `f295a1e` |
| 修改 | 对照动画补最后一帧 | `buildCompare` 的总帧数 +1，让两侧都落到 final：默认算例 17 帧变 18 帧 | `f295a1e` |
| 修改 | 对齐页播放条按钮顺序 | 重置键从左侧读数旁移进中间组，与难点一一致：重置 / 上一候选 / 播放 / 下一候选 | `f295a1e` |
| 修改 | 可视化右栏宽度拖拽接回 | 多页改造时丢了竖分隔条，右栏无法再拖；接回后播放条右边框不再紧贴代码卡 | `ac7e671` |
| 修改 | 站点数据按页拆分 | 原 `align.json` 拆成 `data/d1.json`、`d2.json`、`d3.json`，侧栏与各页数据分离 | `3b41cb1` |
| 修改 | LPS 指针标签与列头口径 | `lpsKLabel` 原本取 `i`，改成取 `k`；`retained` 不再回退到当前 `lps` 值；表格列头统一写 `lps[i]` | `3be3e43` |
| 修复 | 测验结果选项重样 | `expectedMatchIndex` 缺失时回退 0；返回 -1 一题的干扰项改为 `[0,1,2,3]` 里排除正确答案的前三个 | `4a06b60` |
| 修复 | 接管悬停把已匹配绿整片染红 | `is-preview-bad` 直接改背景色，悬停一格会波及前缀与文本后缀共十几格；改成中性内描边 + 只在悬停格标 `is-verdict-ok` / `is-verdict-bad`，悬停只改描边颜色 | `105c85c` |
| 新增 | 对齐实验整页英文化 | 接入 `usePrefs` + `translate`；`data/d2.json` 增 `titleEn` / `noteEn` / `rulesEn`，侧栏判定卡增 `valueEn`，补 3 条漏掉的 aria 文案 | `c7feb8b` |
| 修复 | 难点一变体按钮偶发换行 | 为变体按钮增加 `white-space: nowrap`，避免首次打开或右栏较窄时 `advance i (bug)` 分成两行；不改其他区域布局 | `a546a8f` |
| 删除 | 单页 `App.jsx` 与单文件演示配置 | 删除 `src/App.jsx`、`vite.single.config.js`、`scripts/postbuild.mjs`：四个真实入口已经取代「把所有东西打进一个 HTML」的演示方式 | `f8a9dfe` |

## 3. 关键技术问题与解决过程

至少 1 条，按「问题 → 排查 → 解决 → 验证」四步写；可附关键代码片段（每段不超过 20 行）。

### 问题 1：多页改造后可视化右栏的宽度拖拽失效

1. **问题**：拆分四个页面后，难点一的动画区与右栏之间不再有竖分隔条，右栏只能落在 CSS 的回退值 392px（`width: var(--inspector-width, 392px)`），播放条右边框直接贴住代码卡；而迭代一报告里这一项是可拖的。
2. **排查过程**：对比 `git show 97e554f:src/App.jsx` 与拆页后的 `src/pages/LpsPage.jsx`，发现宽度比例、`Splitter`、`--inspector-width` 都随旧的单页组件一起被删掉了，只留下布局样式；页面上没有任何可以产生 `onDrag` 的元素。
3. **解决方案**：把比例状态与分隔条接回 `LpsPage`，并明确「分隔条本身占 12px」——它既是拖拽把手，也是播放条与右栏之间那 12px 间隙，所以右侧 padding 不用再额外补。
4. **如何验证已解决**：浏览器里拖分隔条，`--inspector-width` 从 368px 变到 488px，刷新后由 `kmp:inspector-ratio` 恢复；播放条右边框与代码卡左边界量出 12px。
5. **相关提交**：`ac7e671`

```jsx
      <Splitter
        orientation="vertical"
        label={t('调整动画区与右栏的宽度')}
        onStart={() => { ratioStartRef.current = inspectorRatio; setResizing(true); }}
        onDrag={(delta) => {
          const startPx = sideWidthOf(ratioStartRef.current, viewportWidth);
          const next = clampSideRatio((startPx - delta) / viewportWidth, viewportWidth);
          ratioRef.current = next;
          setInspectorRatio(next);
        }}
        onEnd={() => {
          setResizing(false);
          try { localStorage.setItem(STORAGE.inspectorRatio, String(ratioRef.current)); } catch { /* 隐私模式下忽略 */ }
        }}
      />
```

### 问题 2：对照页表头两行把工作台顶下去，两行左边缘还错位

1. **问题**：情景胶囊一行、输入行一行，两行都右对齐；输入行比胶囊行宽，于是「输入」标签悬在「情景」左边约 130px，看起来是阶梯；同时表头被撑到两行高，标题下的小字与工作台之间空出一大段。
2. **排查过程**：用 `getBoundingClientRect` 把两层盒子量出来：网格第二列宽 489px，而胶囊组只占 360px，`情景` 落在 1196、`输入` 落在 1067；再查列宽来源，是输入框带默认 `size=20` 的固有宽度（约 210px）把 `auto` 列撑大了。
3. **解决方案**：输入框改成定宽（133px / 94px），整组宽度就等于胶囊组的 360px；表头由 grid 改 flex，情景与输入并进同一个 `.cmp-head-side`，一行放得下就一行、放不下才换行，换行后两行宽度仍相等。
4. **如何验证已解决**：1568 / 1280 / 1024 / 760 四档量坐标——一行时 `情景` 与 `输入` 同时落在同一 x（如 1568 下都是 1196），胶囊组与输入组右边缘同为 1556；1280 与 1024 自动换成两行，两行左边缘也都是 908 / 652；工作台顶部从两行布局的 135px 上移到 117px。
5. **相关提交**：`f295a1e`

```css
/* 情景与输入并成一行：表头只剩标题那一行高，工作台紧跟着上移 */
.cmp-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px 20px; }
.cmp-head-side { flex: 0 1 auto; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 6px 14px; }
.cmp-head-side > * { flex: 0 0 auto; min-width: 0; }
/* 两个框定死宽度，整组刚好和「情景」那组一样宽（360），一行排开时左右都齐 */
.cmp-custom-input--text { width: 133px; }
.cmp-custom-input--pattern { width: 94px; }
```

### 问题 3：两栏分隔条的拖动方向反了

1. **问题**：往左拖分隔条，边界却往右跑；极限值是对的，只有方向相反。
2. **排查过程**：把难点一的拖动算式抄过来时没换算语义——难点一调的是「右栏宽度」，往左拖（`delta` 为负）右栏变宽，用 `startPx - delta` 才对；难点三调的是「左栏宽度」，往左拖应当变窄，同一个式子就把符号用反了。
3. **解决方案**：算式改成 `(startPx + delta)`，让分隔条跟随光标；两侧夹紧、键盘步进（16px/次）、持久化逻辑不动。
4. **如何验证已解决**：向左拖 60px，分隔条中心 936 → 876、左栏 614 → 554；向右拖 120px，中心 996、左栏 674；继续拖分别停在 430/798 与 798/430 两个极限；方向键 ← 使中心 1120 → 1104、左栏 798 → 782。
5. **相关提交**：`f295a1e`

```jsx
        <Splitter
          orientation="vertical"
          label={en ? 'Resize the two columns' : '调整两栏的宽度'}
          onStart={() => { splitStartRef.current = clampSplit(splitRef.current, bodyWidth - SPLIT_HANDLE); }}
          onDrag={(delta) => {
            const track = bodyWidth - SPLIT_HANDLE;
            if (!track) return;
            const next = clampSplit((splitStartRef.current * track + delta) / track, track);
            splitRef.current = next;
            setSplitRatio(next);
          }}
```

### 问题 4：分隔条获得焦点后，方向键同时触发了动画单步

1. **问题**：点过分隔条之后按 ←/→，列宽会变，动画也跟着退一步/进一步；`r` 与空格同样会同时作用在两处。
2. **排查过程**：分隔条自己监听方向键做 16px 微调并 `preventDefault()`，但事件仍会冒泡到 `window`；对照页的全局快捷键只排除了输入框类元素，没排除 `role="separator"` 的 div。
3. **解决方案**：在全局快捷键入口先判断事件目标是否位于 `.splitter` 内，是就直接返回，把方向键完整让给分隔条。
4. **如何验证已解决**：聚焦分隔条按 ←，列宽 614 → 630，读数仍是「步骤 1 / 18」；把焦点移开后按 →，读数变「步骤 2 / 18」，列宽不动。
5. **相关提交**：`f295a1e`

```jsx
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && introOpen) { dismissIntro(); return; }
      const el = event.target;
      /* 焦点在分隔条上时方向键留给它调宽度，不跟着单步动画 */
      if (el && el.closest && el.closest('.splitter')) return;
      const tag = el && el.tagName ? el.tagName : '';
```

### 问题 5：接管模式下悬停一格，已匹配的绿被整片染红

1. **问题**：`KMP 由你控制` 接管后，鼠标停在模式串某一格，原本已匹配的绿格连同文本串对应的一段一起变粉，看起来像匹配结果被推翻；而真正要提示的「这一格能不能选」反而看不出来。
2. **排查过程**：悬停预览当初只有一个 `is-preview-bad` 类，直接改 `background` 与 `color`；悬停一格会同时命中前缀 k 格与文本后缀 k 格，默认算例下一屏十几格一起变色。且它与 `.cmp-cell.is-matched` 同为类选择器、在样式表里更靠后，绿色被覆盖。
3. **解决方案**：拆成两层——被复用的那一段只加中性内描边（`inset 0 0 0 2px rgb(120 113 105 / .38)`），不动底色；能不能选只标在悬停那一格（`is-verdict-ok` / `is-verdict-bad`）。悬停反馈本身只改 `border-color`，把 `box-shadow` 让给判定类。
4. **如何验证已解决**：接管后悬停 k=3（非法）该格边框 `rgb(200,96,101)`、内描边红色 0.6；悬停 k=2（合法）边框 `rgb(75,146,126)`、内描边绿色 0.6；前缀格与文本后缀格底色仍是 `rgb(237,246,242)`，只多一圈灰描边。
5. **相关提交**：`105c85c`

> 顺带记一个坑：`.cmp-cell.is-pickable:hover` 的特异度是 0,3,0，高于 `.cmp-cell.is-verdict-bad` 的 0,2,0，hover 规则里只要写 `box-shadow` 就会盖掉判定环；所以悬停规则里不写 `box-shadow`，或补 `.is-pickable:hover.is-verdict-bad` 抬到 0,4,0。

```css
/* 悬停回退格：要复用的那一段只加中性内描边（说明"这几格会被复用"），
   已匹配的绿色填充原样保留；能不能选只标在悬停的那一格里，红色不会铺满两行 */
.cmp-cell.is-preview { box-shadow: inset 0 0 0 2px rgb(120 113 105 / .38); }
.cmp-cell.is-preview:not(.is-matched) { background: #f4f3f1; }
.cmp-cell.is-verdict-ok { border-color: var(--accent); box-shadow: inset 0 0 0 2px rgb(75 146 126 / .6); }
.cmp-cell.is-verdict-bad { border-color: var(--danger); box-shadow: inset 0 0 0 2px rgb(200 96 101 / .6); }
/* 悬停反馈只改描边颜色，内描边留给 is-verdict-ok / is-verdict-bad */
.cmp-cell.is-pickable:hover { border-color: var(--accent); }
.cmp-cell.is-pickable:hover:not(.is-matched) { background: var(--accent-soft); color: var(--accent); }
.cmp-cell.is-pickable:hover.is-verdict-bad { border-color: var(--danger); }
```

### 问题 6：难点一变体按钮首次打开时偶发换行

1. **问题**：右侧输入卡中的 `advance i (bug)` 有时分成两行，文字超出固定高度的按钮。
2. **排查**：变体区采用两列 `1fr` 网格，按钮高度为 28px，原样式未禁止标签在空格处换行。
3. **解决**：仅在 `src/styles.css` 的 `.segmented button` 规则增加 `white-space: nowrap`，保留原有字号、按钮高度和其他区域样式。
4. **验证**：`npm run build` 通过；浏览器分别在 1568、1280、1024、700px 视口重新加载页面，变体区宽度分别为 328、261、260、285px，两按钮文字均为一行、完整落在按钮内，变体区无水平溢出；另截图核对输入卡显示。
5. **相关提交**：`a546a8f`。

```css
white-space: nowrap;
```

## 4. AI 辅助记录与对比分析（固定必填，单独计分）

### 4.1 AI 使用清单

列出本迭代所有由 AI 参与（生成 / 解释 / 调试 / 重构）的代码段，不许笼统写"部分代码使用了 AI"。

| # | 功能点 | AI 工具 | 提示词要点 | AI 给出的内容 | 采用情况 |
|---|---|---|---|---|---|
| 1 | 四页拆分与共用壳层 | omp 编码智能体（终端 AI 助手） | 「现在单文件的演示合并暂时不需要，我现在要 d1 和 d2 和 d3 分别对应三个难点的入口页面」 | `index/d1/d2/d3` 四个入口、`src/entry/mount.jsx`、`AppShell`、Sidebar 改成真实链接并按页高亮、vite 多入口配置 | □直接采用　☑小改　□大改　□弃用 |
| 2 | 三页侧栏收起状态一致 | omp | 「切换难点网页会有侧栏不一致的割裂感」「三个网页任意一个网页改变侧栏的状态后，去到其他网页后保持改变之后的侧栏状态」 | 侧栏常驻于壳层，收起状态写 `kmp:sidebar-open`，负外边距滑出而不改内容宽度 | □直接采用　☑小改　□大改　□弃用 |
| 3 | 对齐实验四步引导与首访询问 | omp | 「引导的问题只能正确显示一个，后面三个没法正确显示」「这几个问题应该预设一个固定的例子，不要让用户自定义」 | 四步任务的状态机、欢迎卡、`align:guide` 持久化、sessionStorage 只问一次 + 「重看引导」提示 | □直接采用　☑小改　□大改　□弃用 |
| 4 | 预选字符串改成输入 + 随机 | omp | 「预选字符串改成输入，参考一下可视化里的形式，只要自定义一行」 | 单行输入 + 骰子 + 应用、上限 8、随机串保证带相等前后缀 | ☑直接采用　□小改　□大改　□弃用 |
| 5 | 对齐实验右栏整列可拖 | omp | 「右边那几栏可以有一个拉伸缩放效果，同时设置最小压缩极限，这个极限相比于难点一可以适当缩小」「不要有那种侧边滑动鼠标的竖向的长条」 | 三列 grid + 竖向 `Splitter`、比例存储、≤900px 竖排时隐藏分隔条；另把侧栏滚动条整体隐藏 | □直接采用　☑小改　□大改　□弃用 |
| 6 | 引导卡占右栏第一格 | omp | 「引导我建议占用字符串格子，下面三个还是判定、候选表、数组不变」 | 右栏卡片按组合（是否引导）分别存高度比例，引导卡顶替「预选字符串」格 | ☑直接采用　□小改　□大改　□弃用 |
| 7 | 难点三接管驾驶 | omp | 「难点三很单薄…你能设计什么其他独特交互吗」→「那就方案一」→「进入接管应该是直接接管失配后回到哪一个的那一步」 | `compare/drive.js` 状态机（比较 / 等决策 / 回退 / 找到 / 漏匹配）、决策槽入口、按比例缩放的决策区、退出与进入都保持动画状态 | □直接采用　☑小改　□大改　□弃用 |
| 8 | 选错回退的反馈与重选 | omp | 「如果这样选错回退了有没有什么反馈机制重新选一次」「如果选择选对了就继续播放，直到下一个选择点」 | 前缀/文本后缀比对拒绝、短回退警告、`driveRewindToDecision` 定位到最早跳过的回退 | □直接采用　☑小改　□大改　□弃用 |
| 9 | 对照页动画时序 | omp | 「先移动到目标再具体给出绿还是红」「已经匹配的状态颜色应该常驻」 | 光标先滑到位、360ms 后再出结论色；已匹配绿色常驻，只在重新对齐时整体换色 | □直接采用　☑小改　□大改　□弃用 |
| 10 | 自定义串常驻输入行 | omp | 「常驻在情景下面新增一行“输入”…设置一个输入上限，然后框后面跟一个随机和应用按钮」「可以左边一个框右边一个框」 | 两个定宽输入框 + 随机 + 应用、随机串保证模式串出现在文本开头；表头并成一行 | □直接采用　□小改　☑大改　□弃用 |
| 11 | 两栏之间的左右伸缩 | omp | 「难点三这两个匹配栏之间也可以加一个左右伸缩栏，最大限制可以相较于难点一难点二小一点」 | 12px 竖向分隔条、±15% 中线偏移、每栏 ≥340px、`compare:split` 持久化 | ☑直接采用　□小改　□大改　□弃用 |
| 12 | 对齐页重置键位置、右栏共用夹紧 | omp | 「播放条的重置按键能不能和难点一一样放在上一步旁边」「拉伸的极限和难点一一样」 | 按钮移进中间组首位；`sideWidth.js` 抽出共用夹紧与「原公式默认宽」 | ☑直接采用　□小改　□大改　□弃用 |
| 13 | 难点一变体按钮单行显示 | omp | 「advance i（bug）有的时候会一打开就换行成两行」「其他部分不要动」 | 仅给变体按钮增加 `white-space: nowrap`，构建后实测四档视口首次加载的文字行数与溢出 | ☑直接采用　□小改　□大改　□弃用 |

### 4.2 对比分析（至少 1 组）

选**一处**「AI 生成版 vs 自己手写版」的同功能对比，贴出两版关键代码（各不超过 20 行），从可读性、可维护性、正确性三个维度评价。

#### 对比 1：接管模式下「回退点是否合法」的判定

（AI 版代码，`src/compare/drive.js`）

```js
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
```

（自己手写版代码）

```js
function checkFallback(text, pattern, i, j, k) {
  if (k !== Math.floor(k) || k < 0 || k >= j) return { ok: false, error: 'range' };
  var prefix = pattern.slice(0, k);
  var suffix = text.slice(i - k, i);
  if (prefix !== suffix) return { ok: false, error: 'mismatch' };
  var maximal = 0;
  var t = pattern.slice(0, j);
  for (var L = j - 1; L > 0; L -= 1) {
    if (t.slice(0, L) === t.slice(t.length - L)) { maximal = L; break; }
  }
  return { ok: true, j: k, short: k < maximal, maximal: maximal };
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 校验分三层，错误提示直接写成给用户看的中文句子 | 一个函数走完，分支短，但只有 `'range'` / `'mismatch'` 这类代号，提示还得在别处拼 | 平手：AI 版对用户更友好，手写版对读代码的人更短 |
| 可维护性 | 最长真前后缀直接取 `run.lps[j-1]`，与画布上的 `next` 同源，改算法只改一处 | 每次调用现算一遍最长真前后缀，和 `lps` 表并存两套口径，改规则要改两处 | AI 版更好 |
| 正确性 | 用 `Number.isInteger` 拦住小数与越界；`k = j` 也被拒（等于没回退） | 用 `Math.floor(k) !== k` 拦小数，效果相同；但现算是 O(m²)，`j` 大时接管会变卡 | AI 版更好 |

#### 对比 2：右栏宽度的极限钳制

（AI 版代码，`src/components/sideWidth.js`）

```js
export function clampSideRatio(ratio, viewportWidth) {
  const low = Math.min(SIDE_MIN_PX / viewportWidth, SIDE_MAX_RATIO);
  return Math.min(Math.max(ratio, low), SIDE_MAX_RATIO);
}

export function sideWidthOf(ratio, viewportWidth) {
  const max = Math.max(SIDE_MIN_PX, Math.round(viewportWidth * SIDE_MAX_RATIO));
  return Math.round(Math.min(Math.max(clampSideRatio(ratio, viewportWidth) * viewportWidth, SIDE_MIN_PX), max));
}
```

（自己手写版代码）

```js
function sideWidth(ratio, viewportWidth) {
  var MIN = 300;
  var MAX = 0.38;
  var low = MIN / viewportWidth;
  if (low > MAX) low = MAX;
  if (ratio < low) ratio = low;
  if (ratio > MAX) ratio = MAX;
  var width = Math.round(ratio * viewportWidth);
  if (width < MIN) width = MIN;
  var cap = Math.round(viewportWidth * MAX);
  if (cap < MIN) cap = MIN;
  if (width > cap) width = cap;
  return width;
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 拆成「夹比例」与「换算像素」两个函数，名字说明了单位 | 一个函数里先夹比例再夹像素，中间变量 `low` / `cap` 起得短，但一眼能读完 | 手写版略好：单页面用不着两层抽象 |
| 可维护性 | 常量导出、两个页面共用；窗口缩放时保存的是比例，宽度自动跟随 | 常量写死在函数里，只解决「这一刻该多宽」，保存宽度后窗口缩放就不会跟随 | AI 版更好 |
| 正确性 | 63 组（7 档视口 × 9 档比例）用例逐一与手写版比对，结果完全一致 | 同上；但 `MAX` 与 `MIN` 都是局部常量，复制到第二个页面就得再写一遍 | 平手（实测 0 处不一致） |

#### 对比 3：自定义串的应用校验

（AI 版代码，`src/components/CompareLab.jsx` 的 `applyCustom`）

```js
  const applyCustom = useCallback(() => {
    const text = customDraft.text.trim();
    const pattern = customDraft.pattern.trim();
    if (!text) { setCustomError('empty-text'); return; }
    if (!pattern) { setCustomError('empty-pattern'); return; }
    if (pattern.length > text.length) { setCustomError('longer'); return; }
    const next = { text, pattern };
    setCustom(next);
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(next)); } catch { /* 隐私模式下忽略 */ }
    setPresetId('custom');
    setCustomError('');
  }, [customDraft]);
```

（自己手写版代码）

```js
function applyPair(textRaw, patternRaw) {
  var text = String(textRaw).trim();
  var pattern = String(patternRaw).trim();
  if (text === '') return { ok: false, error: 'empty-text' };
  if (pattern === '') return { ok: false, error: 'empty-pattern' };
  if (pattern.length > text.length) return { ok: false, error: 'longer' };
  return { ok: true, value: { text: text, pattern: pattern } };
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 三段早退夹在 React 回调里，错误码用字符串，`return` 之后紧跟状态更新 | 一个纯函数，返回 `{ ok, value }`，调用方自己决定怎么存 | 手写版更好：校验与副作用分开 |
| 可维护性 | 校验、写 localStorage、切情景、清错误混在同一个回调，换存储方式要动这里 | 校验只关心字符串，换存储方式不影响它 | 手写版更好 |
| 正确性 | 8 组用例（空文本、空模式串、两者相等、模式串更长、带首尾空格、字母大小写）与手写版结论完全一致 | 同上；`String()` 兜住 `null`，AI 版依赖调用方一定传字符串 | 平手（实测 0 处不一致） |

#### 对比 4：两栏分隔条的夹紧

（AI 版代码，`src/components/CompareLab.jsx` 的 `clampSplit`）

```js
function clampSplit(ratio, track) {
  if (!track) return 0.5;
  const low = Math.max(0.5 - SPLIT_MAX_SHIFT, SPLIT_MIN_PX / track);
  const high = Math.min(0.5 + SPLIT_MAX_SHIFT, 1 - SPLIT_MIN_PX / track);
  return low > high ? 0.5 : Math.min(Math.max(ratio, low), high);
}
```

（自己手写版代码）

```js
function splitRatio(ratio, track) {
  if (!track) return 0.5;
  var low = 0.5 - 0.15;
  var minByWidth = 340 / track;
  if (minByWidth > low) low = minByWidth;
  var high = 0.5 + 0.15;
  var maxByWidth = 1 - 340 / track;
  if (maxByWidth < high) high = maxByWidth;
  if (low > high) return 0.5;
  if (ratio < low) ratio = low;
  if (ratio > high) ratio = high;
  return ratio;
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 上下界各一行，`low > high` 的退化情况单独返回 0.5 | 上下界用 if 逐个收窄，读起来是「一步步夹紧」，但要盯住两个常量 | AI 版略好：两行就能看出上下界从哪来 |
| 可维护性 | 0.15 与 340 是具名常量，改极限只动常量 | 0.15 与 340 写死在函数体里，两处都要改 | AI 版更好 |
| 正确性 | 88 组（8 档轨宽含 0 × 11 档比例）用例与手写版逐位一致，含「轨宽小到两栏都放不下最小宽度」时需要退回 0.5 | 同上；但轨宽 0 与退化两种情况都靠 `if` 兜，漏一个就会除零或卡死 | 平手（实测 0 处不一致） |

#### 对比 5：接管局面的跨页保存

（AI 版代码，`src/compare/drive.js` 的 `packDrive`）

```js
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
```

（自己手写版代码）

```js
function saveDriveAll(state) { return state ? JSON.stringify(state) : null; }
function loadDriveAll(raw, run) {
  if (!raw) return null;
  var saved = JSON.parse(raw);
  saved.run = run;
  saved.history = [];
  return saved;
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 字段白名单一行一个，看一眼就知道会话里存了什么 | 两行就写完，但看不出 `run` 被整个塞了进去 | AI 版更好 |
| 可维护性 | 新增状态字段要记得加进白名单，忘了会丢；但不会误存 `run`/`history` | 新增字段自动带上，代价是 `run` 与撤销栈也一起序列化 | 各有取舍，本项目选白名单 |
| 正确性 | 一局接管包 169 B；恢复时用新的 `run` 重新挂上，撤销栈清空 | 同一局面整局序列化 36.9 kB（约 219 倍），且 `run` 存进去又会被新 `run` 覆盖，等于白占配额；`history` 里还嵌着历史快照 | AI 版更好 |

#### 对比 6：对齐页「原公式默认宽度」与拖拽极限的衔接

（AI 版代码，`src/components/sideWidth.js`；调用处是 `sideWidthOf(nativeSideWidth(viewportWidth) / viewportWidth, viewportWidth)`）

```js
const NATIVE_MIN_PX = 260;
const NATIVE_MAX_PX = 338;

export function nativeSideWidth(viewportWidth) {
  return Math.round(Math.min(Math.max(NATIVE_MIN_PX, viewportWidth * SIDE_DEFAULT_RATIO), NATIVE_MAX_PX));
}
```

（自己手写版代码）

```js
function defaultSideWidth(viewportWidth) {
  var MIN = 300;
  var MAX = 0.38;
  var native = 0.235 * viewportWidth;
  if (native < 260) native = 260;
  if (native > 338) native = 338;
  if (native < MIN) native = MIN;
  var cap = viewportWidth * MAX;
  if (cap < MIN) cap = MIN;
  if (native > cap) native = cap;
  return Math.round(native);
}
```

| 维度 | AI 版 | 自己手写版 | 结论 |
|---|---|---|---|
| 可读性 | 原公式单独一个函数，调用点一行就能看出「先算原宽、再换算成比例、最后夹进拖拽极限」 | 一个函数里五个 `if`，读得出来在夹紧，但分不清哪两行是原公式、哪两行是拖拽极限 | AI 版更好：两段规则各自独立 |
| 可维护性 | 原公式常量（260/338）与拖拽极限常量（300/0.38）分处两个函数，改默认尺寸不会碰到极限 | 两类常量混在同一个函数里，改默认尺寸时容易顺手改坏极限分支 | AI 版更好 |
| 正确性 | 77 档视口（700–2600，步长 25）与手写版逐位一致：1024 落到下限 300、1280 是 301、1440 与 1920 都停在 338 | 同上；但顺序敏感——先夹原公式再夹极限，顺序写反会让 1920 也变成 300 | 平手（实测 0 处不一致） |

### 4.3 验证方式

说明如何验证 AI 生成的代码：浏览器实测了哪些边界情况？是否逐行核读、理解每一行？是否发现并修掉了 AI 版的问题？（如：空数据、极端参数、刷新后状态恢复等）

- 逐行核读的做法：仍然按数据流读——`compare/engine.js` 出帧 → `drive.js` 把帧接成一局接管态 → `CompareLab.jsx` 渲染；`align/align.js` 出判定 → `AlignmentLab.jsx` 管拖拽与候选；`sideWidth.js` 只做纯计算。讲不清的行就用最小输入手推，例如 `ABABABC` / `ABABC` 在 `i = 4` 失配时 `lps[j-1] = 2`，回退到 0 会跳过 `text[2]` 起的匹配，这与接管模式给出的「漏匹配」提示一致。
- 浏览器实测的边界：空输入点应用（提示「先输入文本」/「再输模式串」）、模式串比文本长（`AB` + `ABC`，提示过长且不替换当前局面）、随机串是否真的能匹配（三次随机都满足「模式串出现在文本里」）、16 字符串在 133px 输入框内是否撑破布局、刷新后 `compare:split` 与 `align:side-width` 是否恢复、窗口从 1568 拖到 1920 时比例是否跟随、≤900px 时竖排与分隔条是否消失、接管模式选短回退与漏匹配后的重选入口。
- 发现并修掉的问题：分隔条方向反了（本报告问题 3）、方向键重复触发（问题 4）、表头两行错位（问题 2）；另外对齐实验首次进入的引导弹窗 `align-modal` 覆盖整页，测试时点不到分隔条，确认它是引导层本来的模态行为，未改代码，只在验收步骤里写明「先关引导再拖」。
- 六组手写对照都在 node 里跑过：宽度函数 63 组用例 0 处不一致；回退点判定对 `k` 取 -1 到 `j+1` 的整数与半数共 13 个值，与 `driveChoose` 的拒绝/放行结论、以及「是否短于最长真前后缀」一致；自定义串校验 8 组用例结论一致；分隔条夹紧 88 组用例逐位一致；接管局面存取语义一致（键顺序不同），体积 169 B 对 36.9 kB；默认宽度衔接在 77 档视口（700–2600）上逐位一致。

### 4.4 本迭代 AI 使用反思

- AI 帮助最大的环节：把「三个页面互不干涉」这类结构性要求落成具体文件划分（四个入口 + 壳层 + 页面组件），以及在多轮截图反馈里做小步收敛——每一次只改一处几何量（表头一行、输入框定宽、分隔条方向），改完立刻给我可量化的坐标对比，我能判断是不是真的对齐了，而不是靠肉眼猜。
- 需要我盯的地方：AI 会把上一页的算式直接搬到新页面（分隔条符号就是这么错的），也会在拆文件时漏掉旧页面的交互（右栏拖拽丢失）。这类问题只有在浏览器里真拖一遍、量出坐标才会暴露，所以每轮验收我都固定跑「拖拽 → 量宽 → 刷新 → 窄屏」四步。
- 下一步打算：继续把「先给我方案、我拍板、再动手」的节奏用在交互设计上（接管模式的三个候选方案就是这样选的），代码层面保持一次只改一个变量的粒度，便于回退到上一版对比。

## 5. 迭代证据

### 5.1 Git 提交记录摘录

| 提交号 | 日期 | 说明 | 类型 |
|---|---|---|---|
| `f8a9dfe` | 2026-12-08 | feat(shell): 拆成可视化 / 对齐实验 / 匹配对照 / 讲解四个独立页面 | 重构 |
| `3be3e43` | 2026-12-08 | fix(anim): LPS 指针标签按 i / k 取值，retained 只取回退链长度 | 修复 |
| `4a06b60` | 2026-12-08 | fix(quiz): 结果选项不再与正确答案重复，未命中时给 0/1/2 干扰项 | 修复 |
| `3b41cb1` | 2026-12-08 | chore(data): 站点数据按页拆分，对齐实验改用 d2.json | 重构 |
| `3c7f622` | 2026-12-08 | feat(align): 引导任务、预选字符串表单与首访引导提示 | 功能 |
| `ac7e671` | 2026-12-08 | fix(viz): 接回动画区与右栏的宽度拖拽 | 修复 |
| `f295a1e` | 2026-12-13 | feat(ui): 对照页自定义输入行与两栏拖拽，对齐页右栏可拖拽 | 功能 |
| `105c85c` | 2026-12-13 | fix(compare): 接管悬停只标判定格，已匹配绿不再被染色 | 修复 |
| `c7feb8b` | 2026-12-13 | feat(i18n): 对齐实验全页英文化，补齐侧栏与 aria 文案 | 功能 |
| `a546a8f` | 2026-12-14 | fix: 防止难点一变体按钮文字换行 | 修复 |

### 5.2 工作量与 AI 占比自估

| 项 | 自估 |
|---|---|
| 本迭代总投入（小时） | 约 12 h |
| AI 参与的代码占总代码量比例 | 约 92% |
| 完全手写的代码比例 | 约 8% |

## 6. 下迭代计划

- 下一迭代最重要的 1—3 件事：
  1. 首页与导航串联：把四个入口收进一个总览页，按 01 → 02 → 03 的学习顺序串起来，并补上「当前难点已完成」的标记。
  2. 难点三补齐：只看失配的独立时间轴、点击 `next` 值查看解释、接管完成度持久化。
  3. 整体打磨与上线：三页视觉统一复核、移动端竖排走查、部署到个人网站空间并给出在线演示链接。

---

**评分提示**：本报告按「完成度与真实性、AI 对比分析质量、过程证据充分性」三方面综合评定；其中 AI 对比分析质量占总评 10%，贯穿三次报告单独计分。抽查 Git 历史核对提交区间，报告内容与提交记录对不上的按真实性扣分。
