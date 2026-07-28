import type { PluginDefinition } from './plugin'
import type { Manifest } from './manifest'

// Fired synchronously the moment a plugin calls `registerPlugin`, before
// `resolveManifest` has run.
export type OnRegisterListener = (definition: PluginDefinition) => void

// Fired once per plugin, the moment `resolveManifest` successfully
// activates that plugin (after hard-requirement validation and after that
// plugin's own `init` has run).
//
// Note: Rykira's kernel also had an `onRequestStart` hook, fired by
// `apps/backend`'s per-request middleware once a request's Application (and
// therefore its Manifest) was known. Arxen has no hosted request middleware
// and no per-Application Manifest — there's exactly one Manifest per
// process, resolved once at `createAuth()` time — so that hook has no
// equivalent here and was deliberately dropped, not ported.
export type OnPluginEnabledListener = (context: { name: string; manifest: Manifest }) => void
