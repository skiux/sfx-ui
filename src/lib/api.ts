import type { ListResponse, UploadRecord } from '../types'

let _baseUrl = ''
let _password = ''

export function configure(url: string, password: string) {
  _baseUrl = url.replace(/\/$/, '')
  _password = password
}

export function getBaseUrl() { return _baseUrl }
export function getPassword() { return _password }

function pw(): Record<string, string> {
  return _password ? { pw: _password } : {}
}

function encodePath(path: string): string {
  return path.split('/').map(seg => seg ? encodeURIComponent(decodeURIComponent(seg)) : '').join('/')
}

function buildUrl(path: string, params: Record<string, string | boolean | undefined> = {}) {
  const merged = { ...pw(), ...params }
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== false) {
      if (v === true) q.append(k, '')
      else q.append(k, String(v))
    }
  }
  const qs = q.toString()
  const encoded = encodePath(path)
  return qs ? `${_baseUrl}${encoded}?${qs}` : `${_baseUrl}${encoded}`
}

export async function listDir(path: string, dots = false): Promise<ListResponse> {
  const params: Record<string, string | boolean> = { ls: true }
  if (dots) params['dots'] = true
  const res = await fetch(buildUrl(path, params))
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)
  return res.json()
}

export async function listSubDirs(path: string): Promise<string[]> {
  const res = await fetch(buildUrl(path, { tree: '.' }))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function uploadFile(
  path: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const url = buildUrl(`${path}${encodeURIComponent(file.name)}`)
    xhr.open('PUT', url)
    xhr.upload.addEventListener('progress', e => {
      if (e.lengthComputable && onProgress) onProgress((e.loaded / e.total) * 100)
    })
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve({ url })
      else reject(new Error(`Upload failed: HTTP ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('Upload network error'))
    xhr.send(file)
  })
}

export async function createDir(path: string, name: string): Promise<void> {
  const body = new FormData()
  body.append('act', 'mkdir')
  body.append('name', name)
  const res = await fetch(buildUrl(path), { method: 'POST', body })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function deleteItem(path: string): Promise<void> {
  const res = await fetch(buildUrl(path, { delete: true }), { method: 'POST' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function deleteBatch(dirPath: string, hrefs: string[]): Promise<void> {
  const res = await fetch(buildUrl(dirPath, { delete: true }), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hrefs),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function moveItem(srcPath: string, destPath: string): Promise<void> {
  const res = await fetch(
    buildUrl(srcPath, { move: destPath }),
    { method: 'POST' },
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function search(dirPath: string, query: string): Promise<ListResponse> {
  const res = await fetch(buildUrl(dirPath), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export function downloadUrl(path: string): string {
  return buildUrl(path)
}

export function tarUrl(dirPath: string): string {
  return buildUrl(dirPath, { tar: true })
}

export function zipUrl(dirPath: string): string {
  return buildUrl(dirPath, { 'zip': 'utf-8' })
}

export async function getUploads(): Promise<UploadRecord[]> {
  const res = await fetch(buildUrl('/', { ups: true }))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function reloadConfig(): Promise<void> {
  const res = await fetch(buildUrl('/', { reload: 'cfg' }))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}
