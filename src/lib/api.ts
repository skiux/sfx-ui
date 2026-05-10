import type { ListResponse, UploadRecord } from '../types'

let _baseUrl = ''
let _password = ''

export function configure(url: string, password: string) {
  _baseUrl = url.replace(/\/$/, '')
  _password = password
}

export function getBaseUrl() { return _baseUrl }
export function getPassword() { return _password }

function authHeader(): HeadersInit {
  if (!_password) return {}
  return { PW: _password }
}

function buildUrl(path: string, params?: Record<string, string | boolean | undefined>) {
  const base = _baseUrl + path
  if (!params) return base
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== false) {
      if (v === true) q.append(k, '')
      else q.append(k, String(v))
    }
  }
  const qs = q.toString()
  return qs ? `${base}?${qs}` : base
}

export async function listDir(path: string, dots = false): Promise<ListResponse> {
  const params: Record<string, string | boolean> = { ls: '' }
  if (dots) params['dots'] = true
  const res = await fetch(buildUrl(path, params), { headers: authHeader() })
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)
  return res.json()
}

export async function listSubDirs(path: string): Promise<string[]> {
  const res = await fetch(buildUrl(path, { 'tree': '.' }), { headers: authHeader() })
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
    const url = `${_baseUrl}${path}${encodeURIComponent(file.name)}`
    xhr.open('PUT', url)
    Object.entries(authHeader()).forEach(([k, v]) => xhr.setRequestHeader(k, v as string))
    xhr.upload.addEventListener('progress', e => {
      if (e.lengthComputable && onProgress) onProgress((e.loaded / e.total) * 100)
    })
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ url })
      } else {
        reject(new Error(`Upload failed: HTTP ${xhr.status}`))
      }
    }
    xhr.onerror = () => reject(new Error('Upload network error'))
    xhr.send(file)
  })
}

export async function createDir(path: string, name: string): Promise<void> {
  const body = new FormData()
  body.append('act', 'mkdir')
  body.append('name', name)
  const res = await fetch(_baseUrl + path, { method: 'POST', headers: authHeader(), body })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function deleteItem(path: string): Promise<void> {
  const res = await fetch(`${_baseUrl}${path}?delete`, { method: 'POST', headers: authHeader() })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function deleteBatch(dirPath: string, hrefs: string[]): Promise<void> {
  const res = await fetch(`${_baseUrl}${dirPath}?delete`, {
    method: 'POST',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(hrefs),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function moveItem(srcPath: string, destPath: string): Promise<void> {
  const res = await fetch(
    `${_baseUrl}${srcPath}?move=${encodeURIComponent(destPath)}`,
    { method: 'POST', headers: authHeader() },
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function search(dirPath: string, query: string): Promise<ListResponse> {
  const res = await fetch(_baseUrl + dirPath, {
    method: 'POST',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export function downloadUrl(path: string): string {
  if (_password) return `${_baseUrl}${path}?pw=${encodeURIComponent(_password)}`
  return `${_baseUrl}${path}`
}

export function tarUrl(dirPath: string): string {
  const base = `${_baseUrl}${dirPath}?tar`
  if (_password) return `${base}&pw=${encodeURIComponent(_password)}`
  return base
}

export function zipUrl(dirPath: string): string {
  const base = `${_baseUrl}${dirPath}?zip=utf-8`
  if (_password) return `${base}&pw=${encodeURIComponent(_password)}`
  return base
}

export async function getUploads(): Promise<UploadRecord[]> {
  const res = await fetch(`${_baseUrl}/?ups`, { headers: authHeader() })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function reloadConfig(): Promise<void> {
  const res = await fetch(`${_baseUrl}/?reload=cfg`, { headers: authHeader() })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}
