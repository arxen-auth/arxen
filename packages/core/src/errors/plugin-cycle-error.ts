export class PluginCycleError extends Error {
  constructor(cycle: string[]) {
    super(`Circular plugin dependency detected: ${cycle.join(' -> ')}`)
    this.name = 'PluginCycleError'
  }
}
