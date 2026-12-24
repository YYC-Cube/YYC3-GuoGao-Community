---
file: README.md
title: YYC³ 项目文档架构总索引 — 标规 · 开发指南 · 闭环验收
description: YYC3-GuoGao-Community 文档架构总索引 — 三层文档体系（强制标规 / 开发指南 / 闭环验收）、阅读路径、维护规则与合规自检
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-12-18
updated: 2026-12-18
status: stable
tags: [index, architecture, documentation, navigation]
category: general
language: zh-CN
audience: developers,qa-engineers,devops,managers,stakeholders
complexity: basic
---

# YYC³ 项目文档架构总索引 — 标规 · 开发指南 · 闭环验收

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 核心理念

**五高架构**：高可用 | 高性能 | 高安全 | 高扩展 | 高智能
**五标体系**：标准化 | 规范化 | 自动化 | 可视化 | 智能化
**五化转型**：流程化 | 数字化 | 生态化 | 工具化 | 服务化
**五维评估**：时间维 | 空间维 | 属性维 | 事件维 | 关联维

---

## 一、架构总览

`docs/` 采用**三层单向文档体系**：标规定底线、指南给方法、验收做门禁。下游只引用上游，上游不反向依赖下游。

```
docs/
├── README.md                                 ← 文档架构总索引（本文件）
│
├── YYC3-团队通用-标规文档/                    ← L1 标准层：强制条款与红线（怎么定）
│   ├── README.md                             ← 标规目录索引、不变量与合规自检
│   ├── YYC3-团队通用-五维驱动.md              （01）
│   ├── YYC3-团队通用-开发标准.md              （02）
│   ├── YYC3-团队通用-命名规范.md              （03）
│   ├── YYC3-团队通用-标头标尾.md              （04）
│   ├── YYC3-团队通用-文档闭环.md              （05）
│   ├── YYC3-团队通用-开发文档.md              （06）
│   ├── YYC3-团队通用-多端适配.md              （07）
│   ├── yanyu-cloud-logo.md                   ← 附属方案：Logo 多端尺寸生成（非标准条款）
│   └── template_config.yaml                  ← 附属配置：文档模版配置 v3.1.0
│
├── YYC3-团队通用-开发指南/                    ← L2 指南层：技术栈落地步骤（怎么做）
│   ├── README.md                             ← 指南目录索引与阅读顺序
│   └── YYC3-开发者-{快速入门,架构总纲,插件开发,编码规范,测试策略,多端适配,安全合规,部署运维}.md
│
└── YYC3-项目闭环-验收系统/                    ← L3 验收层：13 阶段门禁与上线运维（怎么验）
    ├── README.md                             ← 验收索引、13 阶段矩阵与使用路径
    ├── YYC3-全局统一-验收标准.md              ← 总纲：评测框架与统一条款
    ├── YYC3-全局验收-闭环提示.md              ← 执行入口：提示词模板与结论分级
    ├── 13 阶段验收文档（第 1–13 阶段）         ← 语法 / 功能 / 用例 / 组件 / 框架 / 闭环 / 数据 / 安全 / 探索 / 性能 / 智能 / 文档 / 现状
    ├── YYC3-统一数据平台-架构方案.md           ← 专项方案（draft）
    ├── YYC3-上线部署-稳定运维.md              ← 上线门禁、灰度回滚与 SLO 运维
    └── reports/README.md                     ← 验收报告归档规则与命名约定
```

## 二、三层职责与入口

| 层级 | 目录 | 定位 | 唯一入口 | 规模 |
| ---- | ---- | ---- | -------- | ---- |
| L1 标准层 | `YYC3-团队通用-标规文档/` | 所有项目与代码必须遵循的强制规范、红线条款 | [标规文档目录索引](./YYC3-团队通用-标规文档/README.md) | 7 篇标准 + 2 项附属资源 |
| L2 指南层 | `YYC3-团队通用-开发指南/` | 把标准落到 Next.js / React / TypeScript / pnpm / Vitest 的可执行步骤 | [开发指南目录索引](./YYC3-团队通用-开发指南/README.md) | 8 篇开发者指南 |
| L3 验收层 | `YYC3-项目闭环-验收系统/` | 从起始门禁到 13 阶段验收、上线部署与稳定运维的闭环门禁 | [闭环验收目录索引](./YYC3-项目闭环-验收系统/README.md) | 13 阶段 + 总纲 + 闭环提示 + 专项/运维 |

## 三、阅读路径

| 角色 / 场景 | 建议路径 |
| ----------- | -------- |
| 首次接触项目 | 根 [README](../README.md) → 本索引 → [标规索引](./YYC3-团队通用-标规文档/README.md) → [快速入门](./YYC3-团队通用-开发指南/YYC3-开发者-快速入门.md) → 验收第 1 阶段 |
| 日常编码 | 标规 [开发标准](YYC3-团队通用-标规文档/README.md) → 标规 [命名规范](YYC3-团队通用-标规文档/README.md) → 指南 [编码规范](./YYC3-团队通用-开发指南/YYC3-开发者-编码规范.md) → 指南 [测试策略](./YYC3-团队通用-开发指南/YYC3-开发者-测试策略.md) |
| 文档编写 / 评审 | 标规 [标头标尾](YYC3-团队通用-标规文档/README.md) → 标规 [文档闭环](YYC3-团队通用-标规文档/README.md) → 验收 [第 12 阶段](./YYC3-项目闭环-验收系统/YYC3-文档体系-闭环审核.md) |
| 发版前集中验收 | 验收 [全局统一验收标准](./YYC3-项目闭环-验收系统/YYC3-全局统一-验收标准.md) → [闭环提示](./YYC3-项目闭环-验收系统/YYC3-全局验收-闭环提示.md) → 第 1 / 3 / 4 / 5 / 6 / 8 阶段 → [上线部署-稳定运维](./YYC3-项目闭环-验收系统/YYC3-上线部署-稳定运维.md) |
| 多端 / Logo 资产交付 | 标规 [多端适配](YYC3-团队通用-标规文档/README.md) → 指南 [多端适配](./YYC3-团队通用-开发指南/YYC3-开发者-多端适配.md) → 标规附属 [yanyu-cloud-logo.md](YYC3-团队通用-标规文档/README.md) → 仓库 `public/yyc3-icons/` |

## 四、本仓库文档变更约定

1. **三层单向依赖**：验收文档引用开发指南或标规时只指向上游目录；标规不引用具体项目实现。
2. **先登记后新增**：新增文档先放入所属子目录并登记到该层 `README.md`，再同步本索引「架构总览 / 规模」；三层入口固定为各自的 `README.md`。
3. **命名与元数据**：遵循各子目录「目录不变量」；frontmatter 的 `file` 与磁盘文件名一致、`title` 与 H1 一致、`tags` 为合法 YAML 序列（禁止 `[a],[b],[c]`）。
4. **标准与附属分离**：编号（01–07）仅授予标准条款；操作方案、配置模板等作为「附属资源」单列，不参与标准编号。
5. **链接可解析**：相对链接必须指向仓库内真实文件；`path/to/...`、`{{PLACEHOLDER}}` 等占位符仅允许出现在示例代码块中。
6. **验收报告归档**：统一写入 `YYC3-项目闭环-验收系统/reports/`，文件名为 `YYYY-MM-DD-阶段N-主题.md`，规则见 [reports/README.md](./YYC3-项目闭环-验收系统/reports/README.md)。
7. **根 README 同步**：根 `README.md` 的「文档 / Documentation」表必须指向本索引与三层子索引，禁止保留已不存在的目录链接。

## 五、合规自检

```bash
# 1. 每层入口 README.md 必须存在（docs 下二级目录 + reports）
find docs -mindepth 2 -maxdepth 2 -type d | while read -r d; do
  test -f "$d/README.md" || echo "缺少入口: $d"
done

# 2. frontmatter file 字段与磁盘文件名一致
find docs -name '*.md' -print0 | while IFS= read -r -d '' f; do
  printf '%s | ' "$f"; grep -m1 '^file: ' "$f"
done

# 3. 非法 tags 写法残留（应为空）
grep -rn '^tags: \[[^]]*\],\[' docs/*.md docs/*/*.md

# 4. docs 内相对链接可解析性（占位符与示例除外）
grep -rnoE '\]\(\.{1,2}/[^)#]+' docs --include='*.md' | grep -v '{{' || true
```

## 六、配套文档（仓库根目录）

| 文档 | 用途 |
| ---- | ---- |
| [README.md](../README.md) | 项目总览、特性、快速开始与架构 |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | 贡献流程与提交规范 |
| [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) | 社区行为准则 |
| [SECURITY.md](../SECURITY.md) | 安全政策与漏洞报告方式 |
| [LICENSE](../LICENSE) | MIT 许可证 |

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.0.0 | 2026-12-18 | 新建文档架构总索引：明确标规 / 开发指南 / 闭环验收三层单向体系、阅读路径、维护约定与合规自检 | YYC³ Team |


<!-- yyc3:dev-docs-index -->
## 开发者文档（统一入口）

- [开发者文档目录索引](./yyc3-guogao-community/README.md)
- [架构说明](./yyc3-guogao-community/yyc3-guogao-community-架构说明.md)
- [快速开始与构建测试](./yyc3-guogao-community/yyc3-guogao-community-快速开始-构建测试.md)
- [发布运维与 FAQ](./yyc3-guogao-community/yyc3-guogao-community-发布运维-FAQ.md)

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
