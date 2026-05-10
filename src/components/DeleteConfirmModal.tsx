import { useState } from 'react'
import { X, Trash2 } from 'lucide-react'
import { deleteItem, deleteBatch } from '../lib/api'

interface Props {
  dirPath: string
  items: Array<{ name: string; path: string }>
  onClose: () => void
  onDone: () => void
}

export default function DeleteConfirmModal({ dirPath, items, onClose, onDone }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setLoading(true)
    setError('')
    try {
      if (items.length === 1) {
        await deleteItem(items[0].path)
      } else {
        await deleteBatch(dirPath, items.map(i => i.path))
      }
      onDone()
    } catch (err) {
      setError(String(err))
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Trash2 size={16} className="text-red-400" />
            <h2 className="text-sm font-semibold text-gray-900">Delete {items.length > 1 ? `${items.length} items` : `"${items[0]?.name}"`}</h2>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500">
            <X size={16} />
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm text-gray-600">
            {items.length === 1
              ? `Are you sure you want to delete "${items[0]?.name}"? This cannot be undone.`
              : `Are you sure you want to delete ${items.length} items? This cannot be undone.`
            }
          </p>
          {items.length > 1 && (
            <ul className="mt-2 text-xs text-gray-500 max-h-32 overflow-y-auto space-y-0.5">
              {items.map(i => <li key={i.path} className="truncate">• {i.name}</li>)}
            </ul>
          )}
          {error && <p className="text-xs text-red-500 mt-3">{error}</p>}

          <div className="flex items-center justify-end gap-2 mt-5">
            <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer">
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-40 cursor-pointer"
            >
              {loading ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
