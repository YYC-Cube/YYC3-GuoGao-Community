# YYC3-GuoGao-Community — 国高 · 科研用户社区

![YYC³ Family Banner](public/yyc3-family.png)

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

**中文** | [English](#english)

[![CI](https://github.com/YYC-Cube/YYC3-GuoGao-Community/actions/workflows/ci.yml/badge.svg)](https://github.com/YYC-Cube/YYC3-GuoGao-Community/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.0.0-green.svg)](package.json)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![Payload CMS](https://img.shields.io/badge/Payload_CMS-4-e2001a)](https://payloadcms.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vitest](https://img.shields.io/badge/tested_with-Vitest_5.0.3-6e9f18?logo=vitest&logoColor=white)](https://vitest.dev)
[![Contributing](https://img.shields.io/badge/contributions-welcome-orange)](CONTRIBUTING.md)
[![Code of Conduct](https://img.shields.io/badge/code_of_conduct-required-red)](CODE_OF_CONDUCT.md)
[![Security Policy](https://img.shields.io/badge/security-policy-blueviolet)](SECURITY.md)
[![Coverage](https://img.shields.io/badge/coverage-100%25-brightgreen)](./vitest.config.ts) <!-- yyc3:coverage-badge -->

国高 · 科研用户社区——让每一份反馈，推动产品进步。基于 Next.js 16 + Payload CMS 的科研用户反馈社区平台（Figma Make 导出工程），由 **YYC³ Team** · YYC³ (YanYuCloudCube™) 开发。

## 🌍 设计语言 · Design Language

**双语全局全维度覆盖 / Bilingual global coverage in all dimensions**

- 当前语种 / Current language：**中文 / Chinese**（默认显示 / default display）
- 副语种 / Secondary language：English
- 可安装 YYC³ 自研语言包 / Installable YYC³ self-developed i18n package：

```bash
npm i @yyc3/i18n-core
```

> @yyc3/i18n-core 是 YYC³（YanYuCloudCube）智能应用链中的国际化基础设施层，为整个生态提供多语言、AI翻译、MCP协议集成能力。它不仅是一个独立的 i18n 框架，更是 YYC³ 生态「五高五标五化五维」核心理念在国际化领域的具体落地。
>
> @yyc3/i18n-core is the i18n infrastructure layer of the YYC³ (YanYuCloudCube) intelligent application chain, providing multilingual support, AI translation and MCP protocol integration. It is not only an independent i18n framework, but also a concrete implementation of the YYC³ "Five-High, Five-Standard, Five-Transformation, Five-Dimension" core philosophy in the internationalization domain.

## 特性

- **社区广场**：帖子列表与分类（使用求助 / 经验分享 / 产品讨论 / 产品建议 / 官方公告），支持点赞等互动（reactions）
- **产品圈子 / 产品内测 / 产品反馈**：按产品维度组织圈子、内测与反馈通道，导航路由 `/square`、`/circles`、`/tests`、`/feedback`
- **账号体系**：登录 / 注册走 `/api/community` 路由，会话相关数据（feed、账号控制、未读计数）随请求动态渲染（`force-dynamic`）
- **内容管理后台**：Payload CMS Admin（`/admin`），集合含 Admins、Media、Folders、Tags 与 Community 系列集合
- **社区 API**：`(frontend)/api/community` 提供 GET 快照与 POST 动作（发帖、登录、注册、互动等）
- **管理视图**：内置 `manage` 管理界面（`manage.tsx`），与公共视图（`public-views.tsx`）复用同一上下文环境
- **Figma 集成**：`@payloadcms/figma` 驱动的图片加载器（`figma-image-loader.ts`）与站点设置（`make-site-settings.ts`）

## 快速开始

环境要求：Node.js ≥ 26.15.1（LTS Lithium）、pnpm 10（可用 `.mise.toml` 自动对齐版本）。

```bash
pnpm install
pnpm run dev
pnpm exec tsc --noEmit
pnpm run test
pnpm run test:coverage
pnpm run build
```

## 架构

```mermaid
flowchart LR
    A["Next.js App Router<br/>(frontend)/(payload)"] --> B["社区前端组件<br/>community / manage / public-views"]
    B --> C["社区 API<br/>(frontend)/api/community"]
    C --> D["Payload CMS<br/>collections: Admins/Media/Folders/Tags/Community"]
    D --> E["src/lib<br/>community-model / payload / app-auth"]
```

| 模块 | 职责 |
| --- | --- |
| `src/app/(frontend)` | 用户端页面与组件：`community.tsx`（主界面与环境上下文）、`manage.tsx`（管理视图）、`public-views.tsx`（公共视图）、`visuals.tsx`（图形资源） |
| `src/app/(payload)` | Payload Admin 路由组 |
| `src/app/(frontend)/api/community` | 社区 REST 路由（GET 快照 / POST 动作） |
| `src/collections` | Payload 集合定义：Admins、Community、Folders、Media、Tags |
| `src/lib` | `community-model.ts`（领域模型）、`payload.ts`（CMS 实例）、`app-auth.ts`（鉴权）、`make-site-settings.ts`（站点设置）、`make-custom-code.tsx`（自定义代码注入） |
| `src/payload.config.ts` | Payload 配置（`buildFigmaConfig`、importMap、i18n、MCP 插件） |

## 安全 / 隐私

- 客户端构建产物不内联任何密钥：仅 `NEXT_PUBLIC_*` 公共值在构建时注入，平台凭据仅服务端读取
- 所有社区内容经 Payload CMS 集合校验后持久化
- 用户输入（帖子、标签、资料字段）经清洗与长度限制
- 安全漏洞请勿公开提交 issue，遵循 [SECURITY.md](SECURITY.md) 私下报告

## 文档

<!-- yyc3:dev-docs -->
> 📘 开发者文档：[目录索引](./docs/yyc3-guogao-community/README.md) · [架构说明](./docs/yyc3-guogao-community/yyc3-guogao-community-架构说明.md) · [快速开始与构建测试](./docs/yyc3-guogao-community/yyc3-guogao-community-快速开始-构建测试.md) · [发布运维与 FAQ](./docs/yyc3-guogao-community/yyc3-guogao-community-发布运维-FAQ.md) · [文档总索引](./docs/README.md)


| 文档 | 说明 |
| --- | --- |
| [English](#english) | English README |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 贡献指南 |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | 社区行为准则 |
| [SECURITY.md](SECURITY.md) | 安全政策 |
| [docs/README.md](docs/README.md) | 项目文档架构总索引（标规 → 开发指南 → 闭环验收） |
| [YYC³ 团队通用-标规文档](docs/YYC3-团队通用-标规文档/README.md) | 团队强制标准、红线条款与附属资源 |
| [YYC³ 团队通用-开发指南](docs/YYC3-团队通用-开发指南/README.md) | 面向开发者的落地指南 |
| [YYC³ 项目闭环-验收系统](docs/YYC3-项目闭环-验收系统/README.md) | 13 阶段验收、专项方案、上线运维与报告归档 |

## 许可证

MIT — 详见 [LICENSE](LICENSE)。

---

## English

# YYC3-GuoGao-Community — GuoGao Research User Community

> **_YYC³_**（YanYuCloudCube™ · Registered Trademark）
> _Words Initiate Quadrants, Language Serves as Core for Future_
> _All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_

**English** | [中文](#中文)

GuoGao Research User Community — a research-user feedback community platform built on Next.js 16 + Payload CMS (exported from Figma Make). Developed by **YYC³ Team** · YYC³ (YanYuCloudCube™).

## Features

- **Community Square**: post list with categories (help / experience / product discussion / product suggestion / official announcement) and reactions
- **Product Circles / Beta Programs / Product Feedback**: per-product channels routed at `/square`, `/circles`, `/tests`, `/feedback`
- **Accounts**: login / registration via the `/api/community` route; request-specific data rendered dynamically (`force-dynamic`)
- **Content admin**: Payload CMS Admin at `/admin` with Admins, Media, Folders, Tags and Community collections
- **Community API**: `(frontend)/api/community` serves GET snapshots and POST actions
- **Manage view**: built-in manage interface (`manage.tsx`) sharing one context environment with public views
- **Figma integration**: `@payloadcms/figma` image loader (`figma-image-loader.ts`) and site settings (`make-site-settings.ts`)

## Quick Start

Requirements: Node.js ≥ 26.15.1 (LTS Lithium) and pnpm 10 (`.mise.toml` pins both).

```bash
pnpm install
pnpm run dev
pnpm exec tsc --noEmit
pnpm run test
pnpm run test:coverage
pnpm run build
```

## Architecture

```mermaid
flowchart LR
    A["Next.js App Router<br/>(frontend)/(payload)"] --> B["Community frontend<br/>community / manage / public-views"]
    B --> C["Community API<br/>(frontend)/api/community"]
    C --> D["Payload CMS<br/>collections: Admins/Media/Folders/Tags/Community"]
    D --> E["src/lib<br/>community-model / payload / app-auth"]
```

See the Chinese section above for the module responsibility table.

## Security / Privacy

- No secrets inlined into client bundles; only `NEXT_PUBLIC_*` public values are exposed at build time
- All community content passes through Payload CMS collection validation before persistence
- User-provided text is sanitized and length-capped
- Report vulnerabilities privately per [SECURITY.md](SECURITY.md)

## Documentation

| Document | Description |
| --- | --- |
| [中文](#中文) | Chinese README |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Community code of conduct |
| [SECURITY.md](SECURITY.md) | Security policy |
| [docs/README.md](docs/README.md) | Documentation architecture hub (Standards → Developer Guides → Acceptance) |
| [YYC³ Team Standards](docs/YYC3-团队通用-标规文档/README.md) | Mandatory team standards, red lines and supporting resources |
| [YYC³ Developer Guides](docs/YYC3-团队通用-开发指南/README.md) | Practical guides for the project tech stack |
| [YYC³ Acceptance System](docs/YYC3-项目闭环-验收系统/README.md) | 13-stage acceptance gates, special plans, release ops and reports |

## License

MIT — see [LICENSE](LICENSE).

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
