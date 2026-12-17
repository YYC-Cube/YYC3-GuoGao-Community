import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

describe("project baseline", () => {
  it("the frontend entry mounts the community app", () => {
    const html = readFileSync("src/app/(frontend)/page.tsx", "utf8")
    expect(html).toMatch(/Community/)
  })
  it("package name uses lowercase project slug", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"))
    expect(pkg.name).toMatch(/^yyc3-[a-z0-9-]+$/)
  })
  it("pins the Node toolchain to the latest stable LTS release", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"))
    expect(pkg.engines.node).toBe(">=26.15.1")
    expect(readFileSync(".mise.toml", "utf8")).toContain('node = "26.15.1"')
  })
})
