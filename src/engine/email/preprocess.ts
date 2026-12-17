import type { ProcessedEmail } from '../../types'

const MAX_TEXT = 120_000

function headersOf(raw: string): { headers: Map<string, string>; body: string } {
  const split = /\r?\n\r?\n/.exec(raw)
  const head = split ? raw.slice(0, split.index) : raw
  const body = split ? raw.slice(split.index + split[0].length) : ''
  const headers = new Map<string, string>()
  for (const line of head.split(/\r?\n/)) {
    if (/^[ \t]/.test(line)) {
      const last = [...headers.keys()].at(-1)
      if (last) headers.set(last, `${headers.get(last)} ${line.trim()}`)
    } else {
      const colon = line.indexOf(':')
      if (colon > 0) headers.set(line.slice(0, colon).toLowerCase(), line.slice(colon + 1).trim())
    }
  }
  return { headers, body }
}

function decodeBytes(bytes: Uint8Array, charset = 'utf-8'): string {
  try { return new TextDecoder(charset).decode(bytes) }
  catch { return new TextDecoder().decode(bytes) }
}

function decodeBase64(value: string, charset?: string): string {
  try {
    const binary = atob(value.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/'))
    return decodeBytes(Uint8Array.from(binary, char => char.charCodeAt(0)), charset)
  } catch { return '' }
}

function decodeQuotedPrintable(value: string, charset?: string): string {
  const unfolded = value.replace(/=\r?\n/g, '')
  const bytes: number[] = []
  for (let i = 0; i < unfolded.length; i++) {
    if (unfolded[i] === '=' && /^[0-9a-f]{2}$/i.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(parseInt(unfolded.slice(i + 1, i + 3), 16)); i += 2
    } else {
      bytes.push(...new TextEncoder().encode(unfolded[i]))
    }
  }
  return decodeBytes(new Uint8Array(bytes), charset)
}

function decodeHeader(value: string): string {
  return value.replace(/=\?([^?]+)\?([bq])\?([^?]+)\?=/gi, (_, charset: string, encoding: string, content: string) =>
    encoding.toLowerCase() === 'b' ? decodeBase64(content, charset) : decodeQuotedPrintable(content.replace(/_/g, ' '), charset))
}

function decodePart(raw: string, depth = 0): { text: string; html: boolean } {
  if (depth > 5) return { text: '', html: false }
  const { headers, body } = headersOf(raw)
  const contentType = headers.get('content-type') ?? 'text/plain'
  const disposition = headers.get('content-disposition') ?? ''
  if (/attachment/i.test(disposition)) return { text: '', html: false }
  const boundary = /boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType)?.slice(1).find(Boolean)
  if (/multipart\//i.test(contentType) && boundary) {
    const pieces = body.split(new RegExp(`(?:^|\r?\n)--${boundary.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:--)?[ \t]*(?:\r?\n|$)`))
    const candidates = pieces.slice(1).map(part => decodePart(part, depth + 1)).filter(part => part.text)
    return candidates.find(part => !part.html) ?? candidates[0] ?? { text: '', html: false }
  }
  if (!/^text\/(plain|html)/i.test(contentType)) return { text: '', html: false }
  const charset = /charset\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType)?.slice(1).find(Boolean)
  const transfer = headers.get('content-transfer-encoding')?.toLowerCase()
  const text = transfer === 'base64' ? decodeBase64(body, charset) : transfer === 'quoted-printable' ? decodeQuotedPrintable(body, charset) : body
  return { text: text.slice(0, MAX_TEXT), html: /text\/html/i.test(contentType) }
}

function htmlToText(html: string): string {
  return html.replace(/<\s*(script|style|head|svg|iframe)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, ' ')
    .replace(/<\s*(br|\/p|\/div|\/li|\/tr|\/h[1-6])\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:nbsp|#160);/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Math.min(0x10ffff, Number(code))))
}

export function normalizeText(value: string): string {
  return value.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

function trimHistory(value: string): string {
  return value.split(/\n(?:On .{8,160}wrote:|From:\s|-----Original Message-----|_{8,})/i)[0]
    .split(/\n(?:Sent from my (?:iPhone|Android)|Get Outlook for)/i)[0]
    .split(/\n--\s*\n/)[0].trim()
}

export function parseEmail(raw: string, fallbackId: string): ProcessedEmail | undefined {
  const { headers } = headersOf(raw.replace(/^From [^\n]*\r?\n/, ''))
  const parsedDate = new Date(headers.get('date') ?? '')
  if (Number.isNaN(parsedDate.getTime())) return undefined
  const receivedAt = parsedDate.toISOString()
  const subject = normalizeText(decodeHeader(headers.get('subject') ?? '')).slice(0, 400)
  const from = normalizeText(decodeHeader(headers.get('from') ?? '')).slice(0, 400)
  const messageId = headers.get('message-id')?.replace(/[<>\s]/g, '')
  const threadId = (headers.get('in-reply-to') ?? headers.get('references')?.split(/\s+/)[0])?.replace(/[<>\s]/g, '')
  const part = decodePart(raw)
  const plainText = trimHistory(normalizeText(part.html ? htmlToText(part.text) : part.text)).slice(0, MAX_TEXT)
  const senderDomain = /@([a-z0-9.-]+)/i.exec(from)?.[1]?.toLowerCase()
  return { id: messageId || fallbackId, messageId, threadId, subject, from, receivedAt, body: '', plainText, senderDomain }
}
