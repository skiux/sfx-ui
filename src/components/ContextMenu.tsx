import { useEffect, useRef } from 'react'
import { Download, Trash2, Pencil, Copy, Archive } from 'lucide-react'

interface MenuItem {
  label: string
  icon: React.ReactNode
  onClick: () => void
  danger?: boolean
  divider?: boolean
}

interface Props {
  x: number
  y: number
  items: MenuItem[]
  onClose: () => void
}

export default function ContextMenu({ x, y, items, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  // Adjust position to keep within viewport
  const style: React.CSSProperties = {
    position: 'fixed',
    top: Math.min(y, window.innerHeight - 200),
    left: Math.min(x, window.innerWidth - 180),
    zIndex: 1000,
  }

  return (
    <div
      ref={ref}
      style={style}
      className="bg-white border border-gray-200 rounded-xl shadow-lg py-1 w-44"
    >
      {items.map((item, i) => (
        <div key={i}>
          {item.divider && i > 0 && <div className="my-1 border-t border-gray-100" />}
          <button
            className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs hover:bg-gray-50 transition-colors cursor-pointer ${item.danger ? 'text-red-500 hover:bg-red-50' : 'text-gray-700'}`}
            onClick={() => { item.onClick(); onClose() }}
          >
            <span className="w-4">{item.icon}</span>
            {item.label}
          </button>
        </div>
      ))}
    </div>
  )
}

export { Download, Trash2, Pencil, Copy, Archive }
