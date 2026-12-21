# Game Studio Workbench · 独立游戏制作工作台

零构建、纯静态单页 Web 游戏制作工作台，基于主流独立游戏工作室与 GDC 实战研发经验设计，可直接部署到 **Cloudflare Pages**（Framework preset: `None`，构建命令留空，输出目录 `/`）。

## 核心特性

1. **七阶段研发门禁（Stage Gates）**：立项定界 → 白盒原型 → 设计与 GDD → 垂直切片 → 全量生产 → 试玩与打磨（Alpha/Beta/QA）→ 发行与运营，融合自动实时核验（`AUTO`）与人工签收。
2. **立项防蔓延与核心循环可视化**：强制电梯简报、3 条设计支柱（Design Pillars）、**绝对不做清单（Anti-Goals）** 与交互式 30 秒 Core Loop SVG 流程图。
3. **活文档 GDD 元素树**：按核心玩法 / 系统机制 / 角色与敌人 / 关卡与世界 / 叙事与 UI / 技术架构分模块管理，直接双向挂接生产任务，一键导出完整 `GDD.md`。
4. **五学科任务看板**：覆盖 策划 / 程序 / 美术 / 音频 / 测试，支持拖拽与快捷流转、按学科与里程碑筛选。
5. **资产管线矩阵（Content Lock）**：追踪 `概念 → 白盒占位 → 制作中 → 已集成 → 终版锁定`，占位资产数自动联动 Beta 封版门禁。
6. **内置数值平衡表**：支持多表切换、在线增删行列、自动统计 `min / avg / max` 与 CSV 导出。
7. **试玩日志（Playtest Log）与分级缺陷库**：记录玩家卡点，Blocker / Critical 缺陷直连阶段门禁。
8. **宣发与发行清单**：商店页前置筹备、愿望单进度条与 Devlog 记录。
9. **前端密码锁 + GitHub 云同步 + 可选 AI 策划助手**：
   - 本地 `PBKDF2-SHA256` 前端密码锁，无需绑定信用卡开通 Zero Trust；
   - 支持使用仅存本地浏览器的 GitHub PAT 直接将工作台存档推送/拉取至指定 GitHub 仓库（支持推送前 `AES-256-GCM` 客户端加密）；
   - 内置可选 AI 策划助手（前端直连 DeepSeek / OpenAI / Gemini 兼容接口），支持范围膨胀体检与一键拆解任务导入看板。

## 零构建部署（Cloudflare Pages）

- **Framework preset**: `None`
- **Build command**: 留空
- **Build output directory**: `/`
