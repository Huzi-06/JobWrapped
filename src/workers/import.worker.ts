/// <reference lib="webworker" />
import type { RecruitmentEvent } from '../types'
import { parseEmail } from '../engine/email/preprocess'
import { classifyEmail, isApplicationEvent } from '../engine/email/classify'
import { extractEvent } from '../engine/email/extract'
import { matchApplications } from '../engine/email/match'

type Request = { type: 'start'; files: File[] }
const MAX_TOTAL_BYTES = 250 * 1024 * 1024
const MAX_EML_BYTES = 5 * 1024 * 1024
const MAX_MESSAGE_BYTES = 2 * 1024 * 1024
const CHUNK = 512 * 1024
const MAX_MESSAGES = 50_000

function progress(stage: string, completed: number, total?: number) {
  postMessage({ type: 'progress', stage, completed, total })
}

function fingerprint(value: string): string {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(36)
}

async function importFiles(files: File[]) {
  if (!files.length) throw new Error('Choose one or more .eml or .mbox files.')
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
  if (totalBytes > MAX_TOTAL_BYTES) throw new Error('The selected files exceed the 250 MB import limit. Import a smaller date range.')
  const events: RecruitmentEvent[] = []
  const seen = new Set<string>()
  let examined = 0, duplicates = 0, skipped = 0
  const consume = (raw: string) => {
    examined++
    if (examined > MAX_MESSAGES) throw new Error('The import exceeds the 50,000-message limit. Import a smaller file.')
    const email = parseEmail(raw, `import-${examined}`)
    if (!email) { skipped++; return }
    const key = email.messageId || fingerprint(`${email.from}|${email.subject}|${email.receivedAt}|${email.plainText.slice(0, 1000)}`)
    if (seen.has(key)) { duplicates++; return }
    seen.add(key)
    const result = classifyEmail(email)
    if (isApplicationEvent(result.type) || (result.type === 'unknown' && /application|interview|assessment|recruit|job offer/i.test(email.subject))) {
      events.push(extractEvent(email, result))
    }
  }
  let bytesRead = 0
  for (const file of files) {
    const extension = file.name.toLowerCase().split('.').at(-1)
    if (extension !== 'eml' && extension !== 'mbox') throw new Error(`Unsupported file: ${file.name}. Choose .eml or .mbox.`)
    if (extension === 'eml') {
      if (file.size > MAX_EML_BYTES) { skipped++; bytesRead += file.size; progress('parsing', bytesRead, totalBytes); continue }
      consume(await file.text())
      bytesRead += file.size
      progress('parsing', bytesRead, totalBytes)
      continue
    }
    const decoder = new TextDecoder()
    let carry = '', message = '', oversized = false
    const takeLine = (line: string) => {
      if (/^From \S+ .{6,}/.test(line)) {
        if (message && !oversized) consume(message)
        if (oversized) skipped++
        message = ''; oversized = false
      } else if (!oversized) {
        if (message.length + line.length > MAX_MESSAGE_BYTES) { message = ''; oversized = true }
        else message += `${line}\n`
      }
    }
    for (let offset = 0; offset < file.size; offset += CHUNK) {
      const bytes = new Uint8Array(await file.slice(offset, offset + CHUNK).arrayBuffer())
      const text = carry + decoder.decode(bytes, { stream: true })
      const lines = text.split('\n')
      carry = lines.pop() ?? ''
      if (carry.length > MAX_MESSAGE_BYTES) { carry = ''; message = ''; oversized = true }
      for (const line of lines) takeLine(line.replace(/\r$/, ''))
      bytesRead += bytes.length
      progress('parsing', bytesRead, totalBytes)
    }
    carry += decoder.decode()
    if (carry) takeLine(carry.replace(/\r$/, ''))
    if (message && !oversized) consume(message)
    if (oversized) skipped++
  }
  progress('matching', events.length, events.length)
  const applications = matchApplications(events)
  postMessage({ type: 'complete', applications, examined, relevant: events.length, duplicates, skipped })
}

self.onmessage = (event: MessageEvent<Request>) => {
  if (event.data.type === 'start') importFiles(event.data.files).catch(error => postMessage({ type: 'error', message: error instanceof Error ? error.message : 'Import failed.' }))
}
