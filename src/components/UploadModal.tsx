import { useState, useRef, useCallback } from 'react'
import { X, Upload, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { uploadFile } from '../lib/api'

interface FileState {
  file: File
  status: 'pending' | 'uploading' | 'done' | 'error'
  progress: number
  error?: string
}

interface Props {
  path: string
  onClose: () => void
  onDone: () => void
}

export default function UploadModal({ path, onClose, onDone }: Props) {
  const [files, setFiles] = useState<FileState[]>([])
  const [dragActive, setDragActive] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const addFiles = (newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles)
    setFiles(prev => [...prev, ...arr.map(f => ({ file: f, status: 'pending' as const, progress: 0 }))])
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files)
  }, [])

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragActive(true) }
  const onDragLeave = () => setDragActive(false)

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  async function startUpload() {
    const pending = files.filter(f => f.status === 'pending')
    for (const item of pending) {
      setFiles(prev => prev.map(f => f.file === item.file ? { ...f, status: 'uploading' } : f))
      try {
        await uploadFile(path, item.file, pct => {
          setFiles(prev => prev.map(f => f.file === item.file ? { ...f, progress: pct } : f))
        })
        setFiles(prev => prev.map(f => f.file === item.file ? { ...f, status: 'done', progress: 100 } : f))
      } catch (err) {
        setFiles(prev => prev.map(f => f.file === item.file ? { ...f, status: 'error', error: String(err) } : f))
      }
    }
    onDone()
  }

  const hasPending = files.some(f => f.status === 'pending')
  const isUploading = files.some(f => f.status === 'uploading')

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Upload files</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700">
            <X size={16} />
          </button>
        </div>

        <div className="p-5">
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${dragActive ? 'border-gray-400 bg-gray-50' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'}`}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={24} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-500">Drag files here or <span className="text-gray-700 font-medium underline underline-offset-2">browse</span></p>
            <p className="text-xs text-gray-400 mt-1">Uploading to: <span className="font-mono">{path}</span></p>
            <input ref={inputRef} type="file" multiple className="hidden" onChange={e => e.target.files && addFiles(e.target.files)} />
          </div>

          {files.length > 0 && (
            <div className="mt-4 space-y-2 max-h-52 overflow-y-auto">
              {files.map((f, i) => (
                <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-gray-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{f.file.name}</p>
                    <p className="text-xs text-gray-400">{formatSize(f.file.size)}</p>
                    {f.status === 'uploading' && (
                      <div className="mt-1 h-1 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gray-900 rounded-full transition-all" style={{ width: `${f.progress}%` }} />
                      </div>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    {f.status === 'pending' && <div className="w-4 h-4 rounded-full border-2 border-gray-300" />}
                    {f.status === 'uploading' && <Loader2 size={16} className="text-gray-500 animate-spin" />}
                    {f.status === 'done' && <CheckCircle2 size={16} className="text-green-500" />}
                    {f.status === 'error' && <AlertCircle size={16} className="text-red-400" title={f.error} />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer">
            Cancel
          </button>
          <button
            onClick={startUpload}
            disabled={!hasPending || isUploading}
            className="px-4 py-2 text-sm font-medium bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isUploading ? 'Uploading…' : `Upload ${hasPending ? `(${files.filter(f => f.status === 'pending').length})` : ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}
