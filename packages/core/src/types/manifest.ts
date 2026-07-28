import type { Contract } from './contract'

// The single source of truth every other layer reads instead of re-deriving
// "is X installed" from scattered checks. Produced once per `createAuth()`
// call — Arxen has no concept of "per Application," there's only ever one
// Manifest per process (see docs/architecture/02a-plugin-kernel-and-contracts.md).
export type Manifest<TContracts extends Record<string, Contract> = Record<string, Contract>> = {
  hasPlugin: (name: string) => boolean
  contracts: Partial<TContracts>
}
