export interface ServerConfig {
  url: string
  password: string
}

export interface DirEntry {
  href: string
  name: string
  ts: number
  sz?: number
}

export interface FileEntry {
  href: string
  name: string
  ts: number
  sz: number
  ext?: string
  mime?: string
}

export interface ListResponse {
  dirs: DirEntry[]
  files: FileEntry[]
  cwd?: string
  acl?: Record<string, unknown>
  vols?: Record<string, unknown>
}

export interface UploadRecord {
  name: string
  url: string
  ts: number
}

export type SortKey = 'name' | 'sz' | 'ts'
export type SortDir = 'asc' | 'desc'
export type ViewMode = 'list' | 'grid'
