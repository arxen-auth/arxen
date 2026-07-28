#!/usr/bin/env node
// Enforces the plugin-package boundary rule from
// docs/architecture/02a-plugin-kernel-and-contracts.md and the monorepo
// build map: a plugin package may depend on `@arxen/core`'s Contract types,
// but may never import another plugin package's source directly — only
// that plugin's published Contract types.
//
// This runs even though `packages/core` is the only package that exists yet
// (Phase 0), per that phase's own tasklist instruction: the rule must be in
// place before Phase 1 (and everything after it) adds the first real
// violation risk. Ported from Rykira's `scripts/check-capability-boundaries.mjs`,
// same logic, renamed capability -> plugin.
//
// Usage: node scripts/check-plugin-boundaries.mjs

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(__dirname, '..')

// Every plugin package, present or planned (see
// roadmap/03-monorepo-build-map.md's proposed package layout). Planned ones
// are skipped if they don't exist on disk yet — this script is meant to
// keep working as each one lands.
const PLUGIN_PACKAGES = {
  core: 'packages/core',
  organization: 'packages/organization',
  'access-control': 'packages/access-control',
  governance: 'packages/governance',
  sso: 'packages/sso',
  scim: 'packages/scim',
}

// `packages/core` is the one package every plugin is *allowed* to depend
// on — it holds the registry and the Contract types every plugin consumes,
// and is exempt from the "never import another plugin package" rule by
// design.
const EXEMPT_DEPENDENCY = 'core'

const IMPORT_SPECIFIER_RE = /(?:from|require\()\s*['"](@arxen\/[a-zA-Z0-9-]+)/g

function walkTsFiles(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry === 'node_modules' || entry === '.turbo' || entry === 'generated') continue
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      walkTsFiles(full, out)
    } else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith('.d.ts')) {
      out.push(full)
    }
  }
  return out
}

const violations = []

for (const [name, relativeDir] of Object.entries(PLUGIN_PACKAGES)) {
  if (name === EXEMPT_DEPENDENCY) continue

  const srcDir = join(repoRoot, relativeDir, 'src')
  const files = walkTsFiles(srcDir)

  for (const file of files) {
    const content = readFileSync(file, 'utf8')
    let match
    while ((match = IMPORT_SPECIFIER_RE.exec(content))) {
      const specifier = match[1]
      for (const [otherName] of Object.entries(PLUGIN_PACKAGES)) {
        if (otherName === name || otherName === EXEMPT_DEPENDENCY) continue
        const pkgName = `@arxen/${otherName}`
        if (specifier === pkgName || specifier.startsWith(pkgName + '/')) {
          violations.push(
            `${file.replace(repoRoot + '/', '')}: imports "${specifier}" — plugin packages may only ` +
              `depend on @arxen/core's Contract types, never on another plugin package directly ` +
              `(see docs/architecture/02a-plugin-kernel-and-contracts.md).`
          )
        }
      }
    }
  }
}

if (violations.length > 0) {
  console.error('Plugin boundary violations found:\n')
  for (const violation of violations) {
    console.error(' - ' + violation)
  }
  console.error(`\n${violations.length} violation(s). See docs/architecture/02a-plugin-kernel-and-contracts.md, "Rules for plugin authors."`)
  process.exit(1)
}

console.log('No plugin boundary violations found.')
