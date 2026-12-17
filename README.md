# Justin · 英语探索手记（优化版）

基于 [justinhu0713/english-journal](https://github.com/justinhu0713/english-journal) 深度重构与体验升级的个人英语学习手记与师生实时同步工作台。

## 在线访问

- **GitHub Pages**：<https://macapex.github.io/english-journal/>

## 核心升级

- **卡通冒险游戏化视觉体系**：采用 `Fredoka + Nunito + Geist Mono` 圆润冒险字体、暖阳光底面、3D 按压立体按钮、探索狐狸吉祥物、基于真实学习数据的 XP 等级成长条、可爱互动音效（可一键开关）与答对星光庆祝动效。
- **神经网络真人英语语音（tts-pipeline）**：基于 Microsoft Edge Neural TTS（`en-US-JennyNeural`）与 macOS `afconvert` 预制 77 条高清 M4A 单词/例句发音（支持正常速与 `0.72x` 慢速跟读）以及 1 条 33 词全词库带停顿连播跟读训练音轨（`audio/vocab_shadowing.m4a`）。
- **6 大学习模块全面增强**：
  - **今日练习**：3 步微课进度条（选一选 → 填一填 → 自己写）、键盘快捷键 `1/2/3`、原句对比高亮与英语语音朗读。
  - **代词岛航行记**：内置 600 道 A1 自适应代词题库、三关制（选词启航 / 看中文填词 / 独立拼写）、错题同类新题与四类格位掌握诊断。
  - **学习手记**：支持词级改错高亮对照、按日期/主题/修改状态多维筛选、一键英语朗读、新增手记以及教师行内点评。
  - **语法地图**：自动汇总手记与代词岛错题（达 3 次自动归入待复盘），支持一键进入专项练习或换句练习。
  - **词汇与写作**：自由写作自动云端同步与词数统计、填空自测、词汇掌握进度条及新增自定义词库。
  - **日历与周报**：交互式月度学习日历、近 7 天活跃柱状图、按日回看与每周总结。
- **Supabase Realtime 双向实时同步 & 角色体系**：
  - 接入 Supabase 项目 `english-journal`（`zhqbwalnnknkozsqiapt`），采用乐观锁版本控制 + 离线队列重试 + 细粒度操作事件流（`practice_events`）。
  - **学生账号（Justin）**：每次答题、勾选、写作与词汇标记均实时保存至云端。
  - **教师账号（Janice）**：解锁专属**教师工作台**，实时查看 Justin 最新答题动态流、代词岛四类格位正确率，支持行内点评句子、批改今日写作及补充新词/新手记。

## 本地运行

项目为纯静态前端架构（零构建依赖），在项目根目录运行任意本地静态服务器即可预览：

```bash
python3 -m http.server 8765
```

然后在浏览器访问 `http://127.0.0.1:8765`。

## 目录结构

```text
english-journal/
├── index.html           # 主页面结构与弹窗容器
├── styles.css           # 暖纸张编辑风设计系统与响应式样式
├── js/
│   ├── data.js          # 种子手记、语法规则、词汇、8 个微课与 600 道代词岛题库
│   ├── supabase-sync.js # Supabase Auth、乐观锁同步、事件记录与 Realtime 订阅
│   └── app.js           # 6 大学习模块与 Janice 教师工作台渲染控制器
└── README.md
```
