export type DefinedResource = { name: string; description?: string; actions: readonly string[] }
export type DefinedSchema = { resources: readonly DefinedResource[] }
export function defineSchema(schema: DefinedSchema): DefinedSchema {
  const names = new Set<string>()
  for (const resource of schema.resources) {
    if (!resource.name || names.has(resource.name)) throw new Error(`Invalid Access Control schema: duplicate or empty resource name "${resource.name}".`)
    names.add(resource.name)
    if (new Set(resource.actions).size !== resource.actions.length || resource.actions.some((action) => !action)) throw new Error(`Invalid Access Control schema: resource "${resource.name}" has duplicate or empty actions.`)
  }
  return schema
}
