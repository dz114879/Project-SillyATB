export function warnCatalog(message: string, detail?: unknown): void {
  if (detail === undefined) {
    console.warn(`[battleSettingsCatalog] ${message}`)
    return
  }

  console.warn(`[battleSettingsCatalog] ${message}`, detail)
}
