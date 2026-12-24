---
file: YYC3-项目基线-FigmaMake移除归档.md
title: YYC³ 项目基线 — FigmaMake 移除归档
description: 仓库 .figma/ 平台目录移除记录与关键内容归档 — 站点配置、生命周期脚本、依赖别名与构建接入
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-12-24
updated: 2026-12-24
status: archived
tags: [archive, figma-make, baseline, migration]
category: general
language: zh-CN
audience: developers
complexity: basic
---

# YYC³ 项目基线 — FigmaMake 移除归档

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

## 1. 移除说明

- 移除目录：`.figma/`（Figma Make 平台集成：生命周期脚本、站点配置、构建别名）
- 移除日期：2026-12-24（项目：YYC3-GuoGao-Community）
- 原因：项目已脱离 Figma Make 平台工作流，本地构建（`pnpm run build`）与 CI 不再依赖 `.figma/`；关键配置迁出并由本文档留档。
- 配置承接：
  - `.figma/make/site.json` → `site.config.json`（构建期 `siteConfiguration` 来源）
  - `.figma/make/migrated-package-aliases.json` → `package-aliases.config.json`（构建/测试期 `packageAliases` 来源，如存在）
  - 构建配置中的导入路径已更新；其余平台脚本与配置在本文档归档后删除

## 2. 站点配置（`site.config.json` 原文）

```json
{
  "description": "A research community for scholars and product users to exchange knowledge, join product tests, and track feedback as it drives product improvements.",
  "robots": {
    "index": false
  },
  "accessibility": {
    "addBypassLinks": false,
    "ignoreReducedMotion": false
  }
}
```

## 3. 生命周期脚本（已移除）

### analyze-routes

```bash
#!/usr/bin/env bash
set -euo pipefail

exec figma-analyze routes "$@"
```

### deploy

```bash
#!/usr/bin/env bash
set -euo pipefail
export NODE_ENV=production

pnpm run build
figma make deploy --build-dir .next
```

### deploy-preview

```bash
#!/usr/bin/env bash
set -euo pipefail
export NODE_ENV=production

pnpm run build
figma make deploy-preview --build-dir .next
```

### dev

```bash
#!/usr/bin/env bash
set -euo pipefail

# Refresh the Payload admin importMap before starting dev. This requires
# `buildFigmaConfig` to succeed, which in turn needs FIGMA_CONTENT_API_*
# env vars (set by the Make sandbox once a Payload backend has been
# provisioned for this file). Until that happens we tolerate failure: the
# /admin route can't render anyway without the backend, and a stale map
# is fine for the (frontend) routes the user sees pre-connect. After the
# backend connects and the workload restarts, this will succeed and pick
# up any new components the alpha @payloadcms/figma exposes.
pnpm generate:importmap || echo "[dev] generate:importmap skipped (Payload backend not connected yet)"

pnpm run dev
```

### format

```bash
#!/usr/bin/env bash
set -euo pipefail

pnpm run format -- "$@"
```

### install

```bash
#!/usr/bin/env bash
set -euo pipefail

pnpm install --no-frozen-lockfile
```

### langserver

```bash
#!/usr/bin/env bash
set -euo pipefail
exec pnpm dlx --package=@vtsls/language-server@^0.3.0 vtsls --stdio
```

## 4. 平台配置与依赖别名

- `deploy.json`：```json
{
  "adapter": "aws/lambda/nextjs"
}
```
- `dev.json`（监听语义）：installOn: [ "package.json", "pnpm-workspace.yaml" ]；restartOn: [ "next.config.ts" ]

### 其他平台配置

- `payload.json`:

```
{}
```

- `template-transition.json`:

```
{
  "operationId": "cfb340d4-04d7-840e-bd3b-b16f40391f18",
  "targetTemplate": "ReactNextJsWithPayloadV1",
  "startingRef": "refs/heads/main",
  "startingSha": "0b3b31b2a73c8f765ff072a24b69f704fe4637fb",
  "preTransitionSha": "1366b92264c6de652cd1246e4f6fb0274555dfd1"
}
```

原仓库无 `migrated-package-aliases.json`。

无 `.figma/backup/package.json`。

## 5. 接入变更

- 新增 `site.config.json`（内容见上）
- 涉及导入更新的文件：`src/lib/make-site-settings.ts`

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.0.0 | 2026-12-24 | 初版：.figma/ 移除，关键内容归档并记录配置承接 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
