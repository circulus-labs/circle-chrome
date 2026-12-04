# AGENTS.md

给在本 repo（Circle 的 Chrome 扩展）里工作的编程 agent 看的说明。

- 先读 README.md，再读 ../circle-docs/architecture.md 和 ../circle-docs/roadmap.md：Circle 是 dsh（DeepSeek Harness）面向普通人的发行版，dsh 是跑在用户电脑上（或自部署容器里）的 agent 引擎，Circle 负责安装包、客户端、中继和一部分 dsh 插件；产品形态见 product.md。
- 跨 repo 的接口（客户端协议、容器协议）以 circle-docs/architecture.md 为准；改接口要同步更新那里。
- README 里"待定"的技术选型由团队决定，不要自行选定后大规模搭骨架；先提出建议。
- 文档用中文；代码标识符和注释用英文。
- 不要把密码、key、token 写进代码、日志或测试。
- 改完代码要自己运行一遍并确认结果。
- 扩展和 Circle.app 之间的接口（扩展 id、native host 名、帧格式）以 circle-docs/architecture.md「Chrome 扩展」一节为准；改了要同步 circle-client 的 `desktop/src-tauri/src/chrome.rs` 和 circle-agent 的 browserd。
- 改了 `src/` 之后，除了本仓库的 `pnpm test`，还要跑 circle-agent 的 `browserd/test/chrome.test.js`（真 Chrome + 真扩展）。
