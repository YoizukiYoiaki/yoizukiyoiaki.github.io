# 宵月观测所

Node 24.21.0，使用 npm.cmd ci 安装锁定依赖。日常双击 start-astro.cmd 或执行 npm.cmd run dev，在 http://localhost:4321/ 预览。Ctrl+C 停止。

- npm.cmd run check 检查类型，npm.cmd run build 生成 dist，npm.cmd run preview 预览构建结果。
- 首页使用 public/coast.webp，场景路径与图片说明见 src/data/scenes.ts 的 coast.title。替换同名横幅图即可更新三个状态，建议保持 16∶9，检查新月、书房灯光和人物面部的位置。欢迎语和四区名称见 src/data/site.ts。首页布局与交互见 src/pages/index.astro，样式见 src/styles/home.css。
- 复制 src/content/posts/moonlight 文件夹即可试写。更改 uid、slug 和标题，插图与 index.md 放在一起。uid 和 slug 必须唯一，改标题时保留两者。用 sections 控制收录目录。
- 学术目录见 src/pages/academic.astro。文章的 sections 包含 academic 即可收录。subjects 可填 [mathematics, physics, astronomy] 中的一项或多项，也可使用其他学科名。未填学科的文章仍在「全部」里。tags 用于显示关键词。按日期倒序排列，跨学科笔记共用一条正文链接。
- 从首页进入学术区时，按 src/data/scenes.ts 的 studyScenes 等概率抽取一张图，允许连续重复。可直接打开 /academic/?study=reading 预览窗边读书，另有 empty（无人）、writing（回眸）、sleeping（熟睡）。直接打开 /academic/ 默认显示回眸。
- 目录可独立滚动，右下角眼睛按钮可隐藏或显示界面，按 Esc 也可恢复。正文将书房参数转存到浏览器当前历史项，地址栏恢复正文直链。刷新、后退和从正文返回学术区均保留本次书房。禁用 JavaScript 时使用固定的回眸图。
- 示例笔记仅用于测试。文学和画廊目录暂为空。没有配置远程仓库或自动部署。私人资料、原始 CG 和未发表稿件留在仓库外。
