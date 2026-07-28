export class UnknownPluginError extends Error {
  constructor(name: string) {
    super(`Plugin "${name}" was passed to createAuth() but was never registered with the registry via registerPlugin().`)
    this.name = 'UnknownPluginError'
  }
}
