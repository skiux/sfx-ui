import { useState, useEffect } from 'react'
import Login from './components/Login'
import FileManager from './components/FileManager'
import { configure } from './lib/api'

export default function App() {
  const [config, setConfig] = useState<{ url: string; password: string } | null>(null)

  useEffect(() => {
    const url = localStorage.getItem('cp_url')
    const pwd = localStorage.getItem('cp_pwd') || ''
    if (url) {
      configure(url, pwd)
      setConfig({ url, password: pwd })
    }
  }, [])

  function handleLogin(url: string, password: string) {
    setConfig({ url, password })
  }

  function handleLogout() {
    setConfig(null)
  }

  if (!config) {
    return <Login onLogin={handleLogin} />
  }

  return (
    <FileManager
      serverUrl={config.url}
      password={config.password}
      onLogout={handleLogout}
    />
  )
}
