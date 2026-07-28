export class MissingRequiredPluginError extends Error {
  constructor(pluginName: string, missingRequirement: string) {
    super(
      `Plugin "${pluginName}" has a hard requirement on "${missingRequirement}", but "${missingRequirement}" is not registered/enabled. createAuth() cannot continue.`
    )
    this.name = 'MissingRequiredPluginError'
  }
}
