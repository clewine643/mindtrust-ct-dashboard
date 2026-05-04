import { useState } from 'react'

// SHA-256 hash of the password "mindtrust2025"
// To change: sha256("newpassword") and update this constant
const PASSWORD_HASH = '1ee4e345f674c51718d027049839136fee3e24b46e84128f74e622f417127d28'

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

export default function Login({ onAuth }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const [checking, setChecking] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setChecking(true)
    setError(false)
    const hash = await sha256(password)
    if (hash === PASSWORD_HASH) {
      onAuth()
    } else {
      setError(true)
      setPassword('')
    }
    setChecking(false)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 w-full max-w-sm">
        <h1 className="text-2xl font-semibold text-slate-900 mb-1">
          CT Charter Dashboard
        </h1>
        <p className="text-sm text-slate-500 mb-6">The Mind Trust · Internal use only</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter password"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-red-600 text-sm">Incorrect password. Please try again.</p>
          )}

          <button
            type="submit"
            disabled={!password || checking}
            className="bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {checking ? 'Checking…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
