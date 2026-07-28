// A Contract is a promise, not an implementation: "I don't care how you work
// internally, I only care that you provide these things." See
// docs/architecture/02a-plugin-kernel-and-contracts.md.
//
// The registry itself never knows the concrete shape of any plugin's
// Contract — each plugin package defines and exports its own Contract type
// (e.g. IdentityContract) and the registry only ever moves it around as an
// opaque value.
export type Contract = Record<string, unknown>
