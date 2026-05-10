import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Upload, FolderPlus, Trash2, Download, RefreshCw, Search, X,
  LayoutList, LayoutGrid, Menu, LogOut, Archive, ChevronDown
} from 'lucide-react'
import Sidebar from './Sidebar'
import Breadcrumb from './Breadcrumb'
import FileList from './FileList'
import UploadModal from './UploadModal'
import CreateFolderModal from './CreateFolderModal'
import DeleteConfirmModal from './DeleteConfirmModal'
import RenameModal from './RenameModal'
import { listDir, search, tarUrl, zipUrl, configure } from '../lib/api'
import type { DirEntry, FileEntry, SortKey, SortDir, ViewMode } from '../types'

interface Props {
  serverUrl: string
  password: string
  onLogout: () => void
}

export default function FileManager({ serverUrl, password, onLogout }: Props) {
  const [path, setPath] = useState('/')
  const [dirs, setDirs] = useState<DirEntry[]>([])
  const [files, setFiles] = useState<FileEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [sidebarRefresh, setSidebarRefresh] = useState(0)
  const [showUpload, setShowUpload] = useState(false)
  const [showCreateFolder, setShowCreateFolder] = useState(false)
  const [deleteItems, setDeleteItems] = useState<Array<{ name: string; path: string }> | null>(null)
  const [renameItem, setRenameItem] = useState<{ path: string; name: string } | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<{ dirs: DirEntry[]; files: FileEntry[] } | null>(null)
  const [showDownloadMenu, setShowDownloadMenu] = useState(false)
  const downloadMenuRef = useRef<HTMLDivElement>(null)

  const loadDir = useCallback(async (p: string) => {
    setLoading(true)
    setError('')
    setSelected(new Set())
    setSearchResults(null)
    setSearchQuery('')
    try {
      const data = await listDir(p)
      const rawDirs: DirEntry[] = data.dirs || []
      const rawFiles: FileEntry[] = data.files || []
      setDirs(rawDirs)
      setFiles(rawFiles)
    } catch (err) {
      setError(String(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadDir(path) }, [path, loadDir])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(e.target as Node)) {
        setShowDownloadMenu(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  function navigate(p: string) {
    setPath(p)
    setSelected(new Set())
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  function sortItems<T extends DirEntry | FileEntry>(items: T[]): T[] {
    return [...items].sort((a, b) => {
      let cmp = 0
      if (sortKey === 'name') cmp = (a.name || a.href).localeCompare(b.name || b.href)
      else if (sortKey === 'ts') cmp = (a.ts || 0) - (b.ts || 0)
      else if (sortKey === 'sz') cmp = ((a as FileEntry).sz || 0) - ((b as FileEntry).sz || 0)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }

  const displayDirs = searchResults ? sortItems(searchResults.dirs) : sortItems(dirs)
  const displayFiles = searchResults ? sortItems(searchResults.files) : sortItems(files)
  const allHrefs = [...displayDirs.map(d => d.href), ...displayFiles.map(f => f.href)]

  function handleSelect(href: string, mode: 'single' | 'range' | 'toggle') {
    setSelected(prev => {
      const next = new Set(prev)
      if (mode === 'single') { next.clear(); next.add(href) }
      else if (mode === 'toggle') { if (next.has(href)) next.delete(href); else next.add(href) }
      else { next.add(href) }
      return next
    })
  }

  async function handleSearch() {
    if (!searchQuery.trim()) { setSearchResults(null); return }
    setSearching(true)
    try {
      const data = await search(path, searchQuery)
      setSearchResults({ dirs: data.dirs || [], files: data.files || [] })
    } catch {
      setSearchResults(null)
    } finally {
      setSearching(false)
    }
  }

  function handleDeleteSelected() {
    const items: Array<{ name: string; path: string }> = []
    for (const href of selected) {
      const dir = displayDirs.find(d => d.href === href)
      const file = displayFiles.find(f => f.href === href)
      const entry = dir || file
      if (entry) {
        const itemPath = path === '/' ? `/${href}` : `${path}${href}`
        items.push({ name: entry.name || href, path: itemPath })
      }
    }
    if (items.length) setDeleteItems(items)
  }

  function handleLogout() {
    localStorage.removeItem('cp_url')
    localStorage.removeItem('cp_pwd')
    configure('', '')
    onLogout()
  }

  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Topbar */}
      <div className="flex items-center gap-3 px-4 h-12 border-b border-gray-100 flex-shrink-0">
        <button
          onClick={() => setSidebarOpen(s => !s)}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700"
        >
          <Menu size={16} />
        </button>

        <Breadcrumb path={path} onNavigate={navigate} />

        <div className="flex-1" />

        {/* Search */}
        <div className="flex items-center gap-1">
          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg px-3 h-8 focus-within:border-gray-400 focus-within:bg-white transition-colors">
            <Search size={13} className="text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Search…"
              className="w-36 text-sm bg-transparent outline-none placeholder-gray-400 text-gray-800"
            />
            {searchQuery && (
              <button onClick={() => { setSearchQuery(''); setSearchResults(null) }} className="text-gray-400 hover:text-gray-600">
                <X size={12} />
              </button>
            )}
          </div>
          {searching && <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />}
        </div>

        {/* Download menu */}
        <div className="relative" ref={downloadMenuRef}>
          <button
            onClick={() => setShowDownloadMenu(s => !s)}
            className="flex items-center gap-1 h-8 px-3 rounded-lg text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-gray-200"
          >
            <Download size={13} />
            <ChevronDown size={11} />
          </button>
          {showDownloadMenu && (
            <div className="absolute right-0 top-10 bg-white border border-gray-200 rounded-xl shadow-lg py-1 w-40 z-50">
              <a
                href={tarUrl(path)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                onClick={() => setShowDownloadMenu(false)}
              >
                <Archive size={13} /> Download as .tar
              </a>
              <a
                href={zipUrl(path)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                onClick={() => setShowDownloadMenu(false)}
              >
                <Archive size={13} /> Download as .zip
              </a>
            </div>
          )}
        </div>

        <button
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700"
          title="Refresh"
          onClick={() => loadDir(path)}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>

        <div className="w-px h-5 bg-gray-200" />

        <div className="flex items-center gap-1">
          <button onClick={() => setViewMode('list')} className={`w-8 h-8 flex items-center justify-center rounded-lg ${viewMode === 'list' ? 'bg-gray-100 text-gray-900' : 'hover:bg-gray-100 text-gray-500'}`}>
            <LayoutList size={14} />
          </button>
          <button onClick={() => setViewMode('grid')} className={`w-8 h-8 flex items-center justify-center rounded-lg ${viewMode === 'grid' ? 'bg-gray-100 text-gray-900' : 'hover:bg-gray-100 text-gray-500'}`}>
            <LayoutGrid size={14} />
          </button>
        </div>

        <div className="w-px h-5 bg-gray-200" />

        <button
          onClick={handleLogout}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700"
          title="Disconnect"
        >
          <LogOut size={14} />
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <div
          style={{ width: sidebarOpen ? '240px' : '0px', transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1)' }}
          className="overflow-hidden flex-shrink-0"
        >
          <Sidebar
            currentPath={path}
            onNavigate={navigate}
            onClose={() => setSidebarOpen(false)}
            refreshKey={sidebarRefresh}
          />
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Toolbar */}
          <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-100">
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm font-medium bg-gray-900 text-white hover:bg-gray-800 transition-colors cursor-pointer"
            >
              <Upload size={13} /> Upload
            </button>
            <button
              onClick={() => setShowCreateFolder(true)}
              className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-gray-200 transition-colors cursor-pointer"
            >
              <FolderPlus size={13} /> New folder
            </button>

            {selected.size > 0 && (
              <>
                <div className="w-px h-5 bg-gray-200 mx-1" />
                <span className="text-xs text-gray-500">{selected.size} selected</span>
                <button
                  onClick={handleDeleteSelected}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm text-red-500 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer"
                >
                  <Trash2 size={13} /> Delete
                </button>
                <button
                  onClick={() => setSelected(new Set())}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm text-gray-500 hover:bg-gray-100 border border-gray-200 transition-colors cursor-pointer"
                >
                  <X size={13} /> Clear
                </button>
              </>
            )}

            {searchResults && (
              <span className="text-xs text-gray-500 ml-2">
                {searchResults.dirs.length + searchResults.files.length} results for "{searchQuery}"
              </span>
            )}

            <div className="flex-1" />
            <span className="text-xs text-gray-400">
              {displayDirs.length} folders, {displayFiles.length} files
            </span>
          </div>

          {/* File list */}
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="flex items-center gap-2 text-gray-400">
                <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
                <span className="text-sm">Loading…</span>
              </div>
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p className="text-sm text-red-500">{error}</p>
                <button onClick={() => loadDir(path)} className="mt-2 text-xs text-gray-500 underline">Retry</button>
              </div>
            </div>
          ) : (
            <FileList
              path={path}
              dirs={displayDirs}
              files={displayFiles}
              selected={selected}
              onSelect={handleSelect}
              onSelectAll={() => setSelected(new Set(allHrefs))}
              onClearSelection={() => setSelected(new Set())}
              onNavigate={navigate}
              onDelete={items => setDeleteItems(items)}
              onRename={(p, n) => setRenameItem({ path: p, name: n })}
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={handleSort}
              viewMode={viewMode}
            />
          )}
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-2 px-4 h-6 bg-gray-50 border-t border-gray-100 flex-shrink-0">
        <span className="text-xs text-gray-400">{serverUrl}</span>
      </div>

      {/* Modals */}
      {showUpload && (
        <UploadModal
          path={path}
          onClose={() => setShowUpload(false)}
          onDone={() => { setShowUpload(false); loadDir(path); setSidebarRefresh(s => s + 1) }}
        />
      )}
      {showCreateFolder && (
        <CreateFolderModal
          path={path}
          onClose={() => setShowCreateFolder(false)}
          onDone={() => { setShowCreateFolder(false); loadDir(path); setSidebarRefresh(s => s + 1) }}
        />
      )}
      {deleteItems && (
        <DeleteConfirmModal
          dirPath={path}
          items={deleteItems}
          onClose={() => setDeleteItems(null)}
          onDone={() => { setDeleteItems(null); loadDir(path); setSelected(new Set()); setSidebarRefresh(s => s + 1) }}
        />
      )}
      {renameItem && (
        <RenameModal
          path={renameItem.path}
          currentName={renameItem.name}
          onClose={() => setRenameItem(null)}
          onDone={() => { setRenameItem(null); loadDir(path); setSidebarRefresh(s => s + 1) }}
        />
      )}
    </div>
  )
}
