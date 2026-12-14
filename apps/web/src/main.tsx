import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

function App() {
  const [status, setStatus] = useState('Checking API and database…')

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/health', { signal: controller.signal })
      .then(async (response) => {
        const health = await response.json()
        setStatus(response.ok && health.db === 'up' ? 'API and database connected' : 'Database unavailable')
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('API unavailable')
      })
    return () => controller.abort()
  }, [])

  return <main><h1>Daily Cut Tracker</h1><p role="status">{status}</p></main>
}

createRoot(document.getElementById('root')!).render(<App />)
