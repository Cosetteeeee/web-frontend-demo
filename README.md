# KMP 字符串匹配交互演示

Web 前端开发课程个人项目。把 KMP 的 LPS 构造、对齐实验和匹配回退拆成三个独立页面，分别对应三个难点：

- `d1.html`：难点一，构造 LPS 表与完整匹配工作台。
- `d2.html`：难点二，拖动字符条构造最长相等真前后缀。
- `d3.html`：难点三，朴素匹配与 KMP 在同一失配位置的左右对照。

## 运行

需要 Node.js 22 或更高版本。

```bash
npm install
npm run dev
```

开发入口：

- `http://127.0.0.1:5500/`（跳转到难点一）
- `http://127.0.0.1:5500/d1.html`
- `http://127.0.0.1:5500/d2.html`
- `http://127.0.0.1:5500/d3.html`

生产构建与预览：

```bash
npm run build
npm run preview
```

构建产物是 `dist/` 下的多页站点；三个 HTML 共用同一份外壳代码，页面组件按入口拆分。

## 页面与外壳

- `src/shell/AppShell.jsx`：左轨、顶栏、学习路径侧栏、讲解与设置覆盖层。三个页面共用。侧栏展开状态保存在 `kmp:sidebar-open`，在任意一页收起或展开后，其余页面保持同一状态。
- `src/pages/LpsPage.jsx`：难点一工作台，包含 Remotion 播放器、画布、代码/输入/日志右栏和测验。
- `src/pages/AlignPage.jsx`、`src/components/AlignmentLab.jsx`：难点二对齐实验。
- `src/pages/ComparePage.jsx`、`src/components/CompareLab.jsx`：难点三双栏对照。
- `src/entry/d1.jsx`、`d2.jsx`、`d3.jsx`：三个 HTML 入口的挂载点。

日志属于页面本身：在难点一按步骤累积，打开讲解或设置时页面只是隐藏，日志保留；离开难点一进入其他页面时页面卸载，重新进入从第 1 步重新记录，避免旧日志和画布步骤错位。

## 当前功能

- Remotion 帧时间轴：播放、暂停、前后步进、拖动进度、重置及 0.25–2 倍速。
- rough.js + Canvas 2D：绘制字符格、指针、比较连线、LPS 表、回退位移和匹配区间。
- 完整 KMP 状态生成：LPS 初始化、扩展、回退、搜索前进、失配回退及最终结果。
- Correct 与 `advance i (bug)` 两种真实算法变体。
- 自定义文本与模式串、随机重叠用例及三组边界预设。
- Python / JavaScript 代码切换和当前操作行高亮。
- 与动画同步的中英文运行日志。
- 六道动态测验题、答案解释和相关步骤回看。
- 讲解视图、本课阶段与概念导航、侧栏折叠、收藏及链接分享。
- 对齐实验页：拖动字符条构造最长相等真前后缀，先猜后验、候选记录、next 表联动。
- 匹配与回退页：朴素匹配与 KMP 左右双栏，按「第 k 次比较」同步单步，显示失配处理、主串指针轨迹与比较次数。
- 本地保存最近输入、代码语言、播放速度、收藏、面板比例和对齐实验结果。

## 数据与代码结构

- `data/d1.json`：课程文案、默认输入、预设、导航和讲解数据。
- `data/d2.json`：对齐实验的预设与文案。
- `data/d3.json`：匹配与回退对照页的预设与规则文案。
- `src/kmp/engine.js`：纯 KMP 快照与帧映射。
- `src/kmp/KmpCanvas.jsx`、`src/kmp/draw.js`：Remotion + rough.js 场景。
- `src/kmp/code.js`：双语言代码和行映射。
- `src/kmp/quiz.js`：重叠用例与动态测验生成。
- `src/compare/engine.js`：朴素匹配与 KMP 的比较轨迹，两侧按比较次数对齐成双栏帧。
- `src/align/align.js`：对齐合法性、最长边界和 next 数组计算。
- `src/components/Inspector.jsx`、`Splitter.jsx`：右栏宽度与三块卡片高度的拖拽伸缩。宽度按视口比例保存（默认 27%，上限 38%，下限 300px），三块高度按比例保存，窗口缩放时整体等比跟随，不设固定像素上限；键盘方向键可微调。
- `src/components/LogPanel.jsx`：难点一的运行日志卡片。
- `src/components/inkFrame.js`、`InkCard.jsx`、`InkRule.jsx`、`InkOutline.jsx`：手绘墨线。外框与选中态方框都只描一道线（`disableMultiStroke` + `preserveVertices`），线条细而连续；尺寸变化由 ResizeObserver 触发重绘。
- `src/styles.css`：设计令牌与排版。全站字体为自托管的 JetBrains Mono（`@fontsource/jetbrains-mono`），中文回退到 PingFang SC / Microsoft YaHei；页面与画布背景均为纯白。

快捷键：空格播放/暂停，左右方向键步进，`R` 重置，`[` / `]` 切换算法阶段，`V` 回到难点一，`E` 打开讲解，`Ctrl+B` 展开/收起侧栏。输入控件聚焦时快捷键不会拦截编辑操作。
