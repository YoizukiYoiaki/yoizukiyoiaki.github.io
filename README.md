# 宵月观测所

Node 24.21.0，使用 npm.cmd ci 安装锁定依赖。Windows 下双击 start-astro.cmd，在 http://localhost:4321/ 预览。再次双击会复用本项目已有的开发服务。也可以用 npm.cmd run dev 前台运行，Ctrl+C 停止。

开发服务固定使用 4321 端口，启动时重建 Astro 内容缓存。修改 astro.config.mjs 或 scripts/remark-notes.mjs 后会自动重启并重新解析 Markdown。若该端口被其他服务占用，请先确认端口归属。普通文章编辑仍使用热更新。

- npm.cmd run check 检查类型，npm.cmd run build 生成 dist，npm.cmd run preview 预览构建结果。
- 首页使用 public/coast.webp，场景路径与图片说明见 src/data/scenes.ts 的 coast.title。替换同名横幅图即可更新三个状态，建议保持 16∶9，检查新月、书房灯光和人物面部的位置。欢迎语和四区名称见 src/data/site.ts。首页布局与交互见 src/pages/index.astro，样式见 src/styles/home.css。
- 复制 src/content/posts/moonlight 文件夹即可试写。更改 uid、slug 和标题，插图与 index.md 放在一起。uid 和 slug 必须唯一，改标题时保留两者。用 sections 控制收录目录。
- 学术目录见 src/pages/academic.astro。文章的 sections 包含 academic 即可收录。subjects 可填 [mathematics, physics, astronomy] 中的一项或多项，也可使用其他学科名。未填学科的文章仍在「全部」里。tags 用于显示关键词。按日期倒序排列，跨学科笔记共用一条正文链接。
- 从首页进入学术区时，按 src/data/scenes.ts 的 studyScenes 等概率抽取一张图，允许连续重复。可直接打开 /academic/?study=reading 预览窗边读书，另有 empty（无人）、writing（回眸）、sleeping（熟睡）。直接打开 /academic/ 默认显示回眸。
- 目录可独立滚动，右下角眼睛按钮可隐藏或显示界面，按 Esc 也可恢复。正文将书房参数转存到浏览器当前历史项，地址栏恢复正文直链。刷新、后退和从正文返回学术区均保留本次书房。禁用 JavaScript 时使用固定的回眸图。
- 示例笔记仅用于测试。文学和画廊目录暂为空。没有配置远程仓库或自动部署。私人资料、原始 CG 和未发表稿件留在仓库外。
- 06.3 学术正文见 src/components/AcademicReader.astro 和 src/styles/reader.css。sections 包含 academic 的文章共用阅读界面。二、三级标题合计至少两个时显示折叠目录。字号仅在当前页面生效，独立长公式可以横向滚动。

## 学术笔记中的注释

旁注紧接对应段落，前后空一行。宽屏默认在右侧展开，窄屏在段后折叠。宵明的吐槽默认折叠。脚注用 Markdown 自动编号，点击编号查看文末内容，点击 ↩ 返回引用处。纯文字脚注可悬停预览，按 Esc 收起。

```markdown
正文中的一句话。[^distance]

> [!旁注]
> 补充当时的思路。可以使用 *强调*、链接和行内公式。

> [!宵明]
> 「这里是宵明的台词。」

[^distance]: 这里写估算条件或资料出处。
```

### 宵明的表情和对白

单句沿用默认标题「✦ 宵明的吐槽」。不指定表情时使用「无表情」。在首句的表情名后加竖线可自定义标题，星号由界面绘制。每条独立吐槽之间留一行空白。连续对白则在同一个引用块内用单独的 `>` 行分段，每次换表情都写一个新标记。

```markdown
> [!宵明:憋笑]
> 「光走到这里用了 1.28 秒。你刚才盯着那个分式看了多久？」

> [!宵明:疑惑|如果月亮上也有人呢？]
> 「假如月亮上也有一间观测所……」
>
> [!宵明:认真思考]
> 「那来回就要算两段路了。」
```

表情名与 public/expressions 下的编号对应，从 01 到 24 依次为

- 无表情、困倦、疑惑、闹别扭、憋笑、微笑
- 认真思考、得意、震惊、害羞、生气、失落
- ジト目、呆れ顔、正面嫌弃、歪头嫌弃、睡眼惺忪、眼睛一亮
- 心虚、虚无、猫嘴、营业假笑、坏笑、死鱼眼流泪

写错表情名或漏写台词时，构建会提示相应位置。禁用 JavaScript 后仍可展开阅读整段对白。

### 文学藏书室

文章的 `sections` 中包含 `literature` 时，作品会出现在藏书室。必填分类 `genre` 依次为小说、随笔、诗歌、日志、残页，空分类自动隐藏。可另填作者、体裁、状态、落款和画作，例如

```yaml
genre: 小说
author: 宵月宵明
form: 短篇小说
status: 已完结
painting: /library/works/example.webp
```

画作路径从 `public` 下开始，文件名使用英文、数字、连字符或下划线。画框内沿约为 305 × 166，图片等比居中裁切。未配置画作或图片加载失败时显示夏日海崖。有画作时点击书名固定画作，再次点击取消，点击「阅读」打开正文。没有专属画作时直接点击书名阅读。

### 小说排版

正文每段之间留一个 Markdown 空行，网页上照常换段，首行缩进两字。对白也遵循此规则。需要让读者停顿一行时，在两段之间单独写 `***`，其上下各留一个空行。网页会保留一行空白，不显示星号。只有小说使用这套留白规则。
