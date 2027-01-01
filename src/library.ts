import type { SynthConfig } from './audio/types'
import { buildExportPayload, parseImportPayload } from './audio/utils'

const KEY = 'websynth.library.v1'
const REPO = 'GermanLaste/web-synth'
const PREFIX = '[WebSynth] '
const MAX_FILE_SIZE = 16 * 1024
const PAGE_SIZE = 50

export interface Sound {
  id: string
  config: SynthConfig
  description?: string
  author?: string
  url?: string
}

export const modelNames = {
  grand: 'Piano de cola',
  upright: 'Piano vertical',
  felt: 'Piano con fieltro',
  electric: 'Piano eléctrico',
  synth: 'Sintetizador',
}

export function validName(name: string) {
  return name.length <= 40 && /[\p{L}\p{N}]/u.test(name) && /^[\p{L}\p{M}\p{N} ()+_.-]+$/u.test(name)
}

export function filterKey(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function readSaved(): Sound[] {
  const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  if (!Array.isArray(data)) throw new Error('Biblioteca local ilegible')
  return data.map(item => {
    const config = parseImportPayload(JSON.stringify(item))
    return { id: filterKey(config.presetName), config }
  })
}

// Re-read on writes so saving in one tab doesn't discard another tab's new presets.
export function saveLocal(config: SynthConfig, replace: boolean) {
  const existing = readSaved()
  const id = filterKey(config.presetName)
  const others = existing.filter(item => item.id !== id)
  if (!replace && others.length !== existing.length) return false
  localStorage.setItem(KEY, JSON.stringify([buildExportPayload(config), ...others.map(item => buildExportPayload(item.config))]))
  return true
}

export function deleteLocal(id: string) {
  const items = readSaved().filter(item => item.id !== id)
  localStorage.setItem(KEY, JSON.stringify(items.map(item => buildExportPayload(item.config))))
  return items
}

export async function importFile(file: File) {
  if (file.size > MAX_FILE_SIZE) throw new Error('Archivo demasiado grande')
  return parseImportPayload(await file.text())
}

export function downloadPreset(config: SynthConfig) {
  const blob = new Blob([JSON.stringify(buildExportPayload(config), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'websynth-' + (filterKey(config.presetName).replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'preset') + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// GitHub handles sign-in and the final confirmation. The browser never sees a token.
export function shareLink(config: SynthConfig) {
  const url = new URL('https://github.com/' + REPO + '/issues/new')
  url.searchParams.set('title', PREFIX + config.presetName)
  url.searchParams.set('body', '```json\n' + JSON.stringify(buildExportPayload(config)) + '\n```')
  return url.href
}

function readIssue(issue: unknown): Sound | null {
  if (!issue || typeof issue !== 'object' || 'pull_request' in issue) return null
  const { number, state, title, user, body } = issue as Record<string, unknown>
  if (state !== 'open' || typeof number !== 'number' || !Number.isSafeInteger(number) || number <= 0 ||
    typeof title !== 'string' || !title.startsWith(PREFIX) || typeof body !== 'string' || body.length > MAX_FILE_SIZE ||
    !user || typeof user !== 'object' || !('login' in user) || typeof user.login !== 'string') return null
  const match = /^```json\r?\n([\s\S]+)\r?\n```$/.exec(body.trim())
  if (!match) return null
  try {
    const payload = JSON.parse(match[1])
    if (payload?.version !== '2.0' || !payload.config?.model) return null
    const config = parseImportPayload(match[1])
    if (!validName(config.presetName) || title !== PREFIX + config.presetName) return null
    return { id: String(number), config, author: user.login, url: 'https://github.com/' + REPO + '/issues/' + number }
  } catch {
    // A malformed public post must not break the rest of the list.
    return null
  }
}

export async function communityPage(page: number, signal: AbortSignal) {
  const url = new URL('https://api.github.com/repos/' + REPO + '/issues')
  url.search = new URLSearchParams({ state: 'open', per_page: String(PAGE_SIZE), page: String(page) }).toString()
  const response = await fetch(url, { signal, credentials: 'omit', cache: 'no-cache' })
  if (response.status === 403 || response.status === 429) {
    throw new Error('GitHub limitó las consultas. Probá de nuevo más tarde.')
  }
  if (!response.ok) throw new Error('No se pudo consultar GitHub.')
  const issues: unknown = await response.json()
  if (!Array.isArray(issues)) throw new Error('Respuesta de GitHub inesperada.')
  const items = issues.map(readIssue).filter(item => item !== null)
  const link = response.headers.get('link')
  return { items, more: link ? link.includes('rel="next"') : issues.length === PAGE_SIZE }
}
