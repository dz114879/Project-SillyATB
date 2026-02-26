const ALLOWED_ASSET_URL_PROTOCOLS = new Set(['http:', 'https:', 'data:', 'blob:'])

export interface NormalizeAssetUrlOptions {
  source?: string
}

function warnInvalidAssetUrl(raw: unknown, reason: string, source?: string): void {
  if (!import.meta.env.DEV) {
    return
  }

  const sourcePrefix = source ? `[${source}] ` : ''

  console.warn(`[assetUrl] ${sourcePrefix}${reason}`, raw)
}

function readProtocol(url: string): string | null {
  const protocolMatch = url.match(/^([a-zA-Z][a-zA-Z\d+\-.]*):/)

  if (!protocolMatch) {
    return null
  }

  return `${protocolMatch[1].toLowerCase()}:`
}

export function normalizeAssetUrl(raw: unknown, options: NormalizeAssetUrlOptions = {}): string | null {
  if (typeof raw !== 'string') {
    warnInvalidAssetUrl(raw, '资源地址必须是字符串，已忽略。', options.source)
    return null
  }

  const normalizedUrl = raw.trim()

  if (!normalizedUrl) {
    return null
  }

  const protocol = readProtocol(normalizedUrl)

  if (!protocol) {
    warnInvalidAssetUrl(raw, '资源地址必须使用明确协议（http/https/data/blob），已忽略。', options.source)
    return null
  }

  if (!ALLOWED_ASSET_URL_PROTOCOLS.has(protocol)) {
    warnInvalidAssetUrl(raw, `资源地址协议 ${protocol} 不在白名单中，已忽略。`, options.source)
    return null
  }

  if (protocol === 'data:') {
    return normalizedUrl
  }

  try {
    return new URL(normalizedUrl).toString()
  } catch {
    warnInvalidAssetUrl(raw, '资源地址不是合法 URL，已忽略。', options.source)
    return null
  }
}
