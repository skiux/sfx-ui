import { useState, useCallback, useRef } from 'react'
import { Download, Trash2, Pencil, Archive } from 'lucide-react'
import FileIcon from './FileIcon'
import ContextMenu from './ContextMenu'
import { downloadUrl, tarUrl } from '../lib/api'
import type { DirEntry, FileEntry, SortKey, SortDir } from '../types'

interface Props {
  path: string
  dirs: DirEntry[]
  files: FileEntry[]
  selected: Set<string>
  onSelect: (href: string, mode: 'single' | 'range' | 'toggle') => void
  onSelectAll: () => void
  onClearSelection: () => void
  onNavigate: (path: string) => void
  onDelete: (items: Array<{ name: string; path: string }>) => void
  onRename: (itemPath: string, currentName: string) => void
  sortKey: SortKey
  sortDir: SortDir
  onSort: (key: SortKey) => void
  viewMode: 'list' | 'grid'
}

function decodeName(raw: string): string {
  try { return decodeURIComponent(raw) } catch { return raw }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function formatDate(ts: number): string {
  const d = new Date(ts * 1000)
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

interface CtxState { x: number; y: number; item: { name: string; path: string; isDir: boolean } }

export default function FileList({
  path, dirs, files, selected, onSelect, onSelectAll, onClearSelection,
  onNavigate, onDelete, onRename, sortKey, sortDir, onSort, viewMode
}: Props) {
  const [ctxMenu, setCtxMenu] = useState<CtxState | null>(null)
  const lastClickRef = useRef<string | null>(null)

  const handleContextMenu = useCallback((e: React.MouseEvent, name: string, itemPath: string, isDir: boolean) => {
    e.preventDefault()
    setCtxMenu({ x: e.clientX, y: e.clientY, item: { name, path: itemPath, isDir } })
  }, [])

  function SortHeader({ label, k }: { label: string; k: SortKey }) {
    const active = sortKey === k
    return (
      <button
        className={`flex items-center gap-1 text-xs font-medium hover:text-gray-900 transition-colors ${active ? 'text-gray-900' : 'text-gray-500'}`}
        onClick={() => onSort(k)}
      >
        {label}
        {active && <span className="text-gray-400">{sortDir === 'asc' ? '↑' : '↓'}</span>}
      </button>
    )
  }

  function ItemRow({ name, itemPath, isDir, size, ts, href }: {
    name: string; itemPath: string; isDir: boolean; size?: number; ts: number; href: string
  }) {
    const isSelected = selected.has(href)
    return (
      <div
        className={`flex items-center gap-3 px-4 py-2 border-b border-gray-50 cursor-pointer group hover:bg-gray-50 select-none ${isSelected ? 'bg-blue-50' : ''}`}
        onClick={e => {
          if (e.metaKey || e.ctrlKey) onSelect(href, 'toggle')
          else if (e.shiftKey) onSelect(href, 'range')
          else onSelect(href, 'single')
          lastClickRef.current = href
        }}
        onDoubleClick={() => {
          if (isDir) onNavigate(itemPath)
          else window.open(downloadUrl(itemPath), '_blank')
        }}
        onContextMenu={e => handleContextMenu(e, name, itemPath, isDir)}
      >
        <div className="flex-shrink-0 w-4">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={e => { e.stopPropagation(); onSelect(href, 'toggle') }}
            className="w-3.5 h-3.5 rounded border-gray-300 accent-gray-900 cursor-pointer"
            onClick={e => e.stopPropagation()}
          />
        </div>
        <div className="flex-shrink-0">
          <FileIcon name={name} isDir={isDir} size={15} />
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-sm text-gray-800 truncate block">{name}</span>
        </div>
        <div className="w-24 text-right text-xs text-gray-400 flex-shrink-0">
          {!isDir && size !== undefined ? formatSize(size) : ''}
        </div>
        <div className="w-32 text-right text-xs text-gray-400 flex-shrink-0">
          {formatDate(ts)}
        </div>
        <div className="w-20 flex items-center justify-end gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100">
          {!isDir && (
            <a
              href={downloadUrl(itemPath)}
              download
              onClick={e => e.stopPropagation()}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-700"
              title="Download"
            >
              <Download size={12} />
            </a>
          )}
          <button
            onClick={e => { e.stopPropagation(); onRename(itemPath, name) }}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-700"
            title="Rename"
          >
            <Pencil size={12} />
          </button>
          <button
            onClick={e => { e.stopPropagation(); onDelete([{ name, path: itemPath }]) }}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-red-100 text-gray-400 hover:text-red-500"
            title="Delete"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    )
  }

  function GridCard({ name, itemPath, isDir, size, ts, href }: {
    name: string; itemPath: string; isDir: boolean; size?: number; ts: number; href: string
  }) {
    const isSelected = selected.has(href)
    return (
      <div
        className={`flex flex-col items-center gap-2 p-3 rounded-xl border cursor-pointer group ${isSelected ? 'border-blue-300 bg-blue-50' : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'}`}
        onClick={e => {
          if (e.metaKey || e.ctrlKey) onSelect(href, 'toggle')
          else onSelect(href, 'single')
        }}
        onDoubleClick={() => {
          if (isDir) onNavigate(itemPath)
          else window.open(downloadUrl(itemPath), '_blank')
        }}
        onContextMenu={e => handleContextMenu(e, name, itemPath, isDir)}
      >
        <div className="relative">
          <FileIcon name={name} isDir={isDir} size={28} />
          <input
            type="checkbox"
            checked={isSelected}
            onChange={e => { e.stopPropagation(); onSelect(href, 'toggle') }}
            className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded border-gray-300 accent-gray-900 opacity-0 group-hover:opacity-100"
            onClick={e => e.stopPropagation()}
          />
        </div>
        <div className="w-full text-center">
          <p className="text-xs font-medium text-gray-800 truncate" title={name}>{name}</p>
          {!isDir && size !== undefined && <p className="text-xs text-gray-400">{formatSize(size)}</p>}
        </div>
      </div>
    )
  }

  const allHrefs = [...dirs.map(d => d.href), ...files.map(f => f.href)]
  const allSelected = allHrefs.length > 0 && allHrefs.every(h => selected.has(h))
  const someSelected = selected.size > 0

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* List header */}
      {viewMode === 'list' && (
        <div className="flex items-center gap-3 px-4 py-2 border-b border-gray-100 bg-gray-50/80">
          <div className="flex-shrink-0 w-4">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={e => e.target.checked ? onSelectAll() : onClearSelection()}
              className="w-3.5 h-3.5 rounded border-gray-300 accent-gray-900 cursor-pointer"
            />
          </div>
          <div className="flex-shrink-0 w-4" />
          <div className="flex-1"><SortHeader label="Name" k="name" /></div>
          <div className="w-24 flex justify-end"><SortHeader label="Size" k="sz" /></div>
          <div className="w-32 flex justify-end"><SortHeader label="Modified" k="ts" /></div>
          <div className="w-20" />
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {dirs.length === 0 && files.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Archive size={32} className="mb-3 opacity-30" />
            <p className="text-sm">This folder is empty</p>
          </div>
        ) : viewMode === 'list' ? (
          <>
            {dirs.map(d => {
              const itemPath = path === '/' ? `/${d.href}` : `${path}${d.href}`
              return (
                <ItemRow key={d.href} name={decodeName(d.name || d.href.replace(/\/$/, ''))}
                  itemPath={itemPath} isDir={true} ts={d.ts} href={d.href} />
              )
            })}
            {files.map(f => {
              const itemPath = path === '/' ? `/${f.href}` : `${path}${f.href}`
              return (
                <ItemRow key={f.href} name={decodeName(f.name || f.href)}
                  itemPath={itemPath} isDir={false} size={f.sz} ts={f.ts} href={f.href} />
              )
            })}
          </>
        ) : (
          <div className="p-4 grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
            {dirs.map(d => {
              const itemPath = path === '/' ? `/${d.href}` : `${path}${d.href}`
              return (
                <GridCard key={d.href} name={decodeName(d.name || d.href.replace(/\/$/, ''))}
                  itemPath={itemPath} isDir={true} ts={d.ts} href={d.href} />
              )
            })}
            {files.map(f => {
              const itemPath = path === '/' ? `/${f.href}` : `${path}${f.href}`
              return (
                <GridCard key={f.href} name={decodeName(f.name || f.href)}
                  itemPath={itemPath} isDir={false} size={f.sz} ts={f.ts} href={f.href} />
              )
            })}
          </div>
        )}
      </div>

      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          onClose={() => setCtxMenu(null)}
          items={[
            ...(!ctxMenu.item.isDir ? [{
              label: 'Download',
              icon: <Download size={13} />,
              onClick: () => window.open(downloadUrl(ctxMenu.item.path), '_blank'),
            }] : [{
              label: 'Download as tar',
              icon: <Archive size={13} />,
              onClick: () => window.open(tarUrl(ctxMenu.item.path), '_blank'),
            }]),
            {
              label: 'Rename',
              icon: <Pencil size={13} />,
              onClick: () => onRename(ctxMenu.item.path, ctxMenu.item.name),
            },
            {
              label: 'Delete',
              icon: <Trash2 size={13} />,
              danger: true,
              divider: true,
              onClick: () => onDelete([{ name: ctxMenu.item.name, path: ctxMenu.item.path }]),
            },
          ]}
        />
      )}
    </div>
  )
}
