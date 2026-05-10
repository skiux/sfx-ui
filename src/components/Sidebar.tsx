import { useState, useEffect } from 'react'
import { ChevronRight, Folder, FolderOpen, HardDrive, X, RefreshCw } from 'lucide-react'
import { listDir } from '../lib/api'
import type { DirEntry } from '../types'

interface TreeNode {
  name: string
  path: string
  children: TreeNode[]
  loaded: boolean
}

interface Props {
  currentPath: string
  onNavigate: (path: string) => void
  onClose: () => void
  refreshKey: number
}

function buildNode(name: string, path: string): TreeNode {
  return { name, path, children: [], loaded: false }
}

export default function Sidebar({ currentPath, onNavigate, onClose, refreshKey }: Props) {
  const [tree, setTree] = useState<TreeNode[]>([buildNode('/', '/')])
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['/']))

  async function loadChildren(node: TreeNode) {
    try {
      const data = await listDir(node.path)
      const children = (data.dirs || []).map((d: DirEntry) => {
        const childPath = node.path === '/' ? `/${d.href}` : `${node.path}${d.href}`
        const name = d.name || d.href.replace(/\/$/, '')
        const displayName = (() => { try { return decodeURIComponent(name) } catch { return name } })()
        return buildNode(displayName, childPath)
      })
      node.children = children
      node.loaded = true
      setTree(t => [...t])
    } catch {
      node.loaded = true
      setTree(t => [...t])
    }
  }

  useEffect(() => {
    const root = tree[0]
    if (!root.loaded) loadChildren(root)
  }, [refreshKey])

  async function toggle(node: TreeNode) {
    if (expanded.has(node.path)) {
      setExpanded(s => { const n = new Set(s); n.delete(node.path); return n })
    } else {
      if (!node.loaded) await loadChildren(node)
      setExpanded(s => new Set(s).add(node.path))
    }
  }

  function renderNode(node: TreeNode, depth = 0): React.ReactNode {
    const isExpanded = expanded.has(node.path)
    const isCurrent = currentPath === node.path || currentPath.startsWith(node.path === '/' ? node.path : node.path + '/')
    const isActive = currentPath === node.path

    return (
      <div key={node.path}>
        <div
          className={`flex items-center gap-1 px-2 py-1 rounded-lg cursor-pointer group ${isActive ? 'bg-gray-100 text-gray-900' : 'hover:bg-gray-50 text-gray-700'}`}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
        >
          <button
            onClick={() => toggle(node)}
            className="w-4 h-4 flex items-center justify-center text-gray-400 hover:text-gray-600 flex-shrink-0"
          >
            {node.children.length > 0 || !node.loaded ? (
              <ChevronRight size={12} className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
            ) : null}
          </button>
          <button
            className="flex items-center gap-1.5 flex-1 min-w-0 text-left"
            onClick={() => { onNavigate(node.path) }}
          >
            {depth === 0
              ? <HardDrive size={14} className={isCurrent ? 'text-gray-700' : 'text-gray-400'} />
              : isExpanded
                ? <FolderOpen size={14} className={isCurrent ? 'text-amber-500' : 'text-amber-400'} />
                : <Folder size={14} className={isCurrent ? 'text-amber-500' : 'text-amber-400'} />
            }
            <span className={`text-xs truncate ${isActive ? 'font-medium' : ''}`}>
              {node.name}
            </span>
          </button>
        </div>
        {isExpanded && node.children.map(child => renderNode(child, depth + 1))}
      </div>
    )
  }

  return (
    <div className="h-full bg-[#f9f9f9] border-r border-gray-200 flex flex-col w-[240px]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Folders</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => { const root = tree[0]; root.loaded = false; setTree([...tree]); loadChildren(root) }}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-600"
            title="Refresh"
          >
            <RefreshCw size={12} />
          </button>
          <button
            onClick={onClose}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-600"
          >
            <X size={14} />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {tree.map(node => renderNode(node))}
      </div>
    </div>
  )
}
