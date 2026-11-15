# KMP 字符串匹配交互演示

Web 前端开发课程个人项目。当前页面复刻 VizLearn 的 KMP 学习方式：完整展示 LPS 构造与搜索过程，并保留可操作的算法工作台。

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
- 讲解视图、课程搜索、侧栏折叠、收藏及链接分享。
- 本地保存最近输入、代码语言、播放速度和收藏状态。

## 数据与代码结构

- `data/d1.json`：课程文案、默认输入、预设和导航数据。页面运行时通过 `fetch` 加载，不在 HTML 中写死课程内容。
- `src/kmp/engine.js`：纯 KMP 快照与帧映射。
- `src/kmp/KmpCanvas.jsx`、`src/kmp/draw.js`：Remotion + rough.js 场景。
- `src/kmp/code.js`：双语言代码和行映射。
- `src/kmp/quiz.js`：重叠用例与动态测验生成。
- `src/components/`：播放器、配置、代码、测验、侧栏和讲解组件。
- `src/App.jsx`：页面状态与模块联动。

快捷键：空格播放/暂停，左右方向键步进，`R` 重置，`[` / `]` 切换算法阶段。输入控件聚焦时快捷键不会拦截编辑操作。
