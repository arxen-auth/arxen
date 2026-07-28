export class DuplicatePluginError extends Error {
  constructor(name: string) {
    super(`Plugin "${name}" is already registered. Each plugin name must be registered exactly once.`)
    this.name = 'DuplicatePluginError'
  }
}
