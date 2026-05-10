import { useState } from 'react'
import { Server } from 'lucide-react'
import { configure, listDir } from '../lib/api'

interface Props {
  onLogin: (url: string, password: string) => void
}

export default function Login({ onLogin }: Props) {
  const [url, setUrl] = useState(() => localStorage.getItem('cp_url') || '')
  const [password, setPassword] = useState(() => localStorage.getItem('cp_pwd') || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim()) { setError('Please enter a server URL'); return }
    setLoading(true)
    setError('')
    try {
      configure(url.trim(), password)
      await listDir('/')
      localStorage.setItem('cp_url', url.trim())
      localStorage.setItem('cp_pwd', password)
      onLogin(url.trim(), password)
    } catch {
      setError('Cannot connect to server. Check the URL and password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-sm px-6">
        <div className="flex flex-col items-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-gray-900 flex items-center justify-center mb-4">
            <Server size={20} className="text-white" />
          </div>
          <h1 className="text-xl font-semibold text-gray-900">Connect to copyparty</h1>
          <p className="text-sm text-gray-500 mt-1">Enter your server details to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Server URL</label>
            <input
              type="url"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="http://localhost:3923"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 placeholder-gray-400 transition-all"
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Password <span className="text-gray-400 font-normal">(optional)</span></label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Leave empty if not required"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 placeholder-gray-400 transition-all"
            />
          </div>

          {error && (
            <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {loading ? 'Connecting…' : 'Connect'}
          </button>
        </form>
      </div>
    </div>
  )
}
