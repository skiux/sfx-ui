import { ChevronRight, Home } from 'lucide-react'

interface Props {
  path: string
  onNavigate: (path: string) => void
}

export default function Breadcrumb({ path, onNavigate }: Props) {
  const parts = path.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p) } catch { return p } })

  function buildPath(idx: number) {
    return '/' + parts.slice(0, idx + 1).join('/') + '/'
  }

  return (
    <div className="flex items-center gap-0.5 text-sm text-gray-500 min-w-0">
      <button
        onClick={() => onNavigate('/')}
        className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-gray-100 hover:text-gray-900 transition-colors flex-shrink-0"
      >
        <Home size={13} />
      </button>

      {parts.map((part, i) => (
        <span key={i} className="flex items-center gap-0.5 min-w-0">
          <ChevronRight size={12} className="flex-shrink-0 text-gray-300" />
          {i < parts.length - 1 ? (
            <button
              onClick={() => onNavigate(buildPath(i))}
              className="px-1.5 py-0.5 rounded hover:bg-gray-100 hover:text-gray-900 transition-colors truncate max-w-[140px]"
              title={part}
            >
              {part}
            </button>
          ) : (
            <span className="px-1.5 py-0.5 font-medium text-gray-900 truncate max-w-[200px]" title={part}>
              {part}
            </span>
          )}
        </span>
      ))}
    </div>
  )
}
