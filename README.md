# 宵月观测所

Node 24.21.0，使用 npm.cmd ci 安装锁定依赖。日常双击 start-astro.cmd 或执行 npm.cmd run dev，在 http://localhost:4321/ 预览。Ctrl+C 停止。

- npm.cmd run check 检查类型，npm.cmd run build 生成 dist，npm.cmd run preview 预览构建结果。
- 首页背景和欢迎语见 src/data/site.ts。public/sky.svg 是临时海岸图。
- 复制 src/content/posts/moonlight 文件夹即可试写。更改 uid、slug 和标题，插图与 index.md 放在一起。uid 和 slug 必须唯一，改标题时保留两者。用 sections 控制收录目录。
- 示例笔记仅用于测试。文学和画廊目录暂为空。没有配置远程仓库或自动部署。私人资料、原始 CG 和未发表稿件留在仓库外。
