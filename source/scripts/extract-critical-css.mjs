/**
 * Extracts a minimal above-the-fold critical CSS subset from the compiled Tailwind bundle.
 * Only keeps: Tailwind preflight/reset, CSS custom properties, and the narrow set of
 * structural utilities needed for navbar + hero first paint.
 * Target: < 10 KiB uncompressed.
 *
 * Run after `next build`.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "fs"
import { join, resolve } from "path"

const ROOT = resolve(import.meta.dirname, "..")
const CSS_DIR = join(ROOT, ".next/static/css")
const OUT_DIR = join(ROOT, "lib/server")
const OUT = join(OUT_DIR, "critical-above-fold.css")

mkdirSync(OUT_DIR, { recursive: true })

const CRITICAL_EXACT_SELECTORS = new Set([
  ":root",
  "::backdrop",
  "*",
  "*, ::before, ::after",
  "*,::before,::after",
  "body",
  "html",
  "img",
  "img, video",
  "a",
  "button",
  "button, a, [role=\"button\"]",
  "button,[role=\"button\"]",
])

const CRITICAL_CLASSES = new Set([
  ".antialiased",
  ".container",
  ".relative",
  ".absolute",
  ".sticky",
  ".fixed",
  ".top-0",
  ".inset-0",
  ".inset-x-0",
  ".z-10",
  ".z-50",
  ".flex",
  ".inline-flex",
  ".hidden",
  ".block",
  ".grid",
  ".grid",
  ".items-center",
  ".justify-between",
  ".justify-center",
  ".gap-1.5",
  ".gap-2",
  ".gap-3",
  ".gap-4",
  ".gap-10",
  ".gap-16",
  ".flex-1",
  ".min-w-0",
  ".min-h-screen",
  ".overflow-hidden",
  ".overflow-x-clip",
  ".rounded-3xl",
  ".bg-white",
  ".shadow-2xl",
  ".text-white",
  ".font-bold",
  ".font-semibold",
  ".leading-tight",
  ".px-4",
  ".py-3",
  ".py-4",
  ".pt-12",
  ".pb-4",
  ".mx-auto",
  ".w-full",
  ".max-w-7xl",
  ".max-w-md",
  ".max-w-none",
  ".flex-col",
  ".flex-row",
  ".flex-shrink-0",
  ".shrink-0",
  ".object-cover",
  ".opacity-0",
  ".pointer-events-none",
  ".select-none",
  ".text-sm",
  ".text-lg",
  ".text-3xl",
  ".text-4xl",
  ".text-5xl",
  ".font-display",
])

const CRITICAL_PREFIXES = [
  ".lg\\:grid",
  ".lg\\:grid-cols-\\[minmax\\(0\\,1fr\\)_auto_minmax\\(0\\,1fr\\)\\]",
  ".lg\\:gap-4",
  ".lg\\:justify-self-start",
  ".lg\\:justify-self-center",
  ".lg\\:justify-self-end",
  ".lg\\:items-center",
  ".lg\\:gap-16",
  ".lg\\:px-20",
  ".lg\\:pb-6",
  ".lg\\:w-\\[",
  ".lg\\:max-w-none",
  ".lg\\:h-\\[",
  ".lg\\:hidden",
  ".lg\\:flex",
  ".lg\\:gap-3",
  ".lg\\:px-8",
  ".hidden.lg\\:flex",
  ".hidden.lg\\:block",
  ".sm\\:h-\\[",
  ".sm\\:px-6",
  ".sm\\:text-",
  ".h-\\[68px\\]",
  ".h-\\[320px\\]",
  ".h-\\[400px\\]",
  ".h-\\[480px\\]",
  ".w-10",
  ".h-10",
  ".h-9",
  ".w-9",
  ".reveal-",
  ".cta-float",
]

function isCritical(selector) {
  const s = selector.trim()
  if (CRITICAL_EXACT_SELECTORS.has(s)) return true
  if (CRITICAL_CLASSES.has(s)) return true
  for (const prefix of CRITICAL_PREFIXES) {
    if (s.startsWith(prefix)) return true
  }
  return false
}

function extractRules(css) {
  const output = []
  let i = 0
  const len = css.length

  while (i < len) {
    while (i < len && /\s/.test(css[i])) i++
    if (i >= len) break

    const ruleStart = i
    let depth = 0
    let foundBrace = false

    while (i < len) {
      if (css[i] === "{") { depth++; foundBrace = true }
      else if (css[i] === "}") {
        depth--
        if (depth === 0) { i++; break }
      }
      i++
    }
    if (!foundBrace) { i++; continue }

    const rule = css.slice(ruleStart, i).trim()
    if (!rule) continue

    if (rule.startsWith("@keyframes reveal") ||
        rule.startsWith("@keyframes growWidth") ||
        rule.startsWith("@keyframes floatY") ||
        rule.startsWith("@keyframes fadeUp") ||
        rule.startsWith("@keyframes fadeIn")) {
      output.push(rule)
      continue
    }

    if (rule.startsWith("@layer base")) {
      output.push(rule)
      continue
    }

    if (rule.startsWith("@media")) {
      const braceIdx = rule.indexOf("{")
      const header = rule.slice(0, braceIdx + 1)
      const inner = rule.slice(braceIdx + 1, rule.lastIndexOf("}"))
      const filtered = filterBlock(inner)
      if (filtered.length > 0) {
        output.push(`${header}${filtered.join("")}}`)
      }
      continue
    }

    const braceIdx = rule.indexOf("{")
    if (braceIdx < 0) continue
    const selector = rule.slice(0, braceIdx).trim()

    if (isCritical(selector)) {
      output.push(rule)
    }
  }
  return output
}

function filterBlock(css) {
  const output = []
  let i = 0
  const len = css.length
  while (i < len) {
    while (i < len && /\s/.test(css[i])) i++
    if (i >= len) break
    const ruleStart = i
    let depth = 0
    let foundBrace = false
    while (i < len) {
      if (css[i] === "{") { depth++; foundBrace = true }
      else if (css[i] === "}") { depth--; if (depth === 0) { i++; break } }
      i++
    }
    if (!foundBrace) { i++; continue }
    const rule = css.slice(ruleStart, i).trim()
    if (!rule) continue
    const braceIdx = rule.indexOf("{")
    if (braceIdx < 0) continue
    const selector = rule.slice(0, braceIdx).trim()
    if (isCritical(selector)) output.push(rule)
  }
  return output
}

try {
  const cssFiles = readdirSync(CSS_DIR).filter((f) => f.endsWith(".css"))
  const largest = cssFiles.sort(
    (a, b) =>
      readFileSync(join(CSS_DIR, b)).length -
      readFileSync(join(CSS_DIR, a)).length,
  )[0]

  if (!largest) {
    console.log("[critical-css] No CSS files found, skipping")
    process.exit(0)
  }

  const fullCSS = readFileSync(join(CSS_DIR, largest), "utf8")
  const rules = extractRules(fullCSS)
  const critical = rules.join("\n")

  writeFileSync(OUT, critical, "utf8")
  const sizeKb = (Buffer.byteLength(critical, "utf8") / 1024).toFixed(1)
  console.log(`[critical-css] Extracted ${sizeKb} KiB critical CSS from ${largest}`)

  if (Buffer.byteLength(critical, "utf8") > 15360) {
    console.warn(`[critical-css] WARNING: ${sizeKb} KiB exceeds 15 KiB target — review selectors`)
  }
} catch (e) {
  console.error("[critical-css] Failed:", e.message)
  process.exit(1)
}
