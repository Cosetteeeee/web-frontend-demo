# KMP 字符串匹配交互演示

Web 前端开发课程个人项目。把 KMP 的 LPS 构造与搜索过程做成可操作的可视化工作台：可以播放、单步、改输入，并对照正确与错误实现。

## 直接预览（无需安装）

仓库根目录的 `d1.html` 是一个**单文件版本**：JS、CSS、课程数据、字体全部内联。
双击即可在浏览器打开，也可以放到任意静态服务器上。

- 根目录 `d1.html`：单文件演示（推荐给查看者）
- `src/d1.html`：开发入口，直接打开会自动跳到 `../d1.html`
- 重新生成：`npm run build`（会同时更新 `d1.html`、`dist/`）

## 运行

需要 Node.js 22 或更高版本。

```bash
npm install
npm run dev
```

访问以下任一入口：

- `http://127.0.0.1:5500/`
- `http://127.0.0.1:5500/src/d1.html`

生产构建与预览：

```bash
npm run build
npm run preview
```

## 当前功能

- Remotion 帧时间轴：播放、暂停、前后步进、拖动进度、重置及 0.25–2 倍速。
- rough.js + Canvas 2D：绘制字符格、指针、比较连线、LPS 表、回退位移和匹配区间。
- 完整 KMP 状态生成：LPS 初始化、扩展、回退、搜索前进、失配回退及最终结果。
- Correct 与 `advance i (bug)` 两种真实算法变体。
- 自定义文本与模式串、随机重叠用例及三组边界预设。
- Python / JavaScript 代码切换和当前操作行高亮。
- 与动画同步的英文运行日志。
- 六道动态测验题、答案解释和相关步骤回看。
- 讲解视图、本课阶段与概念导航、侧栏折叠、收藏及链接分享。
- 对齐实验页（难点二）：拖动字符条构造最长相等真前后缀，先猜后验、候选记录、next 表联动。
- 匹配与回退页（难点三骨架）：朴素匹配与 KMP 左右双栏，按「第 k 次比较」同步单步，显示失配处理、主串指针轨迹与比较次数。
- 本地保存最近输入、代码语言、播放速度和收藏状态。

## 数据与代码结构

- `data/d1.json`：课程文案、默认输入、预设和导航数据。页面运行时通过 `fetch` 加载，不在 HTML 中写死课程内容。
- `src/kmp/engine.js`：纯 KMP 快照与帧映射。
- `src/kmp/KmpCanvas.jsx`、`src/kmp/draw.js`：Remotion + rough.js 场景。
- `src/kmp/code.js`：双语言代码和行映射。
- `src/kmp/quiz.js`：重叠用例与动态测验生成。
- `src/compare/engine.js`：朴素匹配与 KMP 的比较轨迹，两侧按比较次数对齐成双栏帧。
- `src/components/CompareLab.jsx`、`data/d3.json`：匹配与回退对照页及其预设、规则文案。
- `src/components/AlignmentLab.jsx`、`src/align/align.js`、`data/align.json`：对齐实验页；入口由 `src/config/features.js` 的 `SHOW_ALIGN_LAB` 控制。
- `src/components/Inspector.jsx`、`Splitter.jsx`：右栏宽度与三块卡片高度的拖拽伸缩。宽度按视口比例保存（默认 27%，上限 38%，下限 300px），三块高度按比例保存，窗口缩放时整体等比跟随，不设固定像素上限；键盘方向键可微调。
- `src/components/inkFrame.js`、`InkCard.jsx`、`InkRule.jsx`、`InkOutline.jsx`：手绘墨线。外框与选中态方框都只描一道线（`disableMultiStroke` + `preserveVertices`），线条细而连续；尺寸变化由 ResizeObserver 触发重绘。
- `src/components/`：播放器、配置、代码、测验、侧栏和讲解组件；代码、输入、日志面板和播放条都套在同一套 `InkCard` 外框里，彼此独立而非连体分隔。
- `src/styles.css`：设计令牌与排版。全站字体为自托管的 JetBrains Mono（`@fontsource/jetbrains-mono`），中文回退到 PingFang SC / Microsoft YaHei；页面与画布背景均为纯白。
- `src/App.jsx`：页面状态与模块联动。

快捷键：空格播放/暂停，左右方向键步进，`R` 重置，`[` / `]` 切换算法阶段。输入控件聚焦时快捷键不会拦截编辑操作。
