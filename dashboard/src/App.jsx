import { useState } from 'react'
import Login from './components/Login'
import SectorOverview from './components/SectorOverview'
import SchoolList from './components/SchoolList'
import SchoolDetail from './components/SchoolDetail'
import schools from './data/schools.json'

export default function App() {
  const [authenticated, setAuthenticated] = useState(false)
  const [view, setView] = useState('overview') // 'overview' | 'list' | 'detail'
  const [selectedSchool, setSelectedSchool] = useState(null)

  if (!authenticated) {
    return <Login onAuth={() => setAuthenticated(true)} />
  }

  function goToSchool(school) {
    setSelectedSchool(school)
    setView('detail')
  }

  function goBack() {
    if (view === 'detail') setView('list')
    else setView('overview')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <div className="flex items-center gap-3">
          {view !== 'overview' && (
            <button
              onClick={goBack}
              className="text-slate-500 hover:text-slate-800 text-sm flex items-center gap-1"
            >
              ← Back
            </button>
          )}
          <h1 className="text-lg font-semibold text-slate-900">
            The Mind Trust CT — Charter School Dashboard
          </h1>
        </div>
        <nav className="ml-auto flex gap-2">
          <button
            onClick={() => setView('overview')}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              view === 'overview'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Sector Overview
          </button>
          <button
            onClick={() => setView('list')}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              view === 'list' || view === 'detail'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Schools
          </button>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        {view === 'overview' && (
          <SectorOverview schools={schools} onSelectSchool={goToSchool} />
        )}
        {view === 'list' && (
          <SchoolList schools={schools} onSelectSchool={goToSchool} />
        )}
        {view === 'detail' && selectedSchool && (
          <SchoolDetail school={selectedSchool} allSchools={schools} />
        )}
      </main>

      <footer className="text-center text-xs text-slate-400 py-4">
        Data: CSDE 2024-25 Charter School Annual Reports · Internal use only
      </footer>
    </div>
  )
}
