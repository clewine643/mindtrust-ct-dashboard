import { useState, useMemo } from 'react'

function piColor(val) {
  if (val == null) return 'text-slate-400'
  if (val >= 70) return 'text-green-600 font-semibold'
  if (val >= 55) return 'text-blue-600'
  if (val >= 40) return 'text-amber-600'
  return 'text-red-600 font-semibold'
}

function caColor(val) {
  if (val == null) return 'text-slate-400'
  if (val <= 10) return 'text-green-600 font-semibold'
  if (val <= 20) return 'text-blue-600'
  if (val <= 30) return 'text-amber-600'
  return 'text-red-600 font-semibold'
}

function fmt(val, suffix = '') {
  if (val == null) return '—'
  return `${val}${suffix}`
}

const CITIES = ['All Cities', ...Array.from(new Set(
  // populated at import time
  []
))]

export default function SchoolList({ schools, onSelectSchool }) {
  const [sortKey, setSortKey] = useState('ela_pi_all')
  const [sortDir, setSortDir] = useState('desc')
  const [cityFilter, setCityFilter] = useState('All Cities')
  const [search, setSearch] = useState('')

  const cities = useMemo(() => {
    const set = new Set(schools.map(s => s.city).filter(Boolean))
    return ['All Cities', ...Array.from(set).sort()]
  }, [schools])

  const sorted = useMemo(() => {
    let data = [...schools]
    if (cityFilter !== 'All Cities') data = data.filter(s => s.city === cityFilter)
    if (search) {
      const q = search.toLowerCase()
      data = data.filter(s => s.name?.toLowerCase().includes(q) || s.city?.toLowerCase().includes(q))
    }
    data.sort((a, b) => {
      const av = a[sortKey] ?? (sortDir === 'desc' ? -Infinity : Infinity)
      const bv = b[sortKey] ?? (sortDir === 'desc' ? -Infinity : Infinity)
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
      return sortDir === 'asc' ? av - bv : bv - av
    })
    return data
  }, [schools, sortKey, sortDir, cityFilter, search])

  function toggleSort(key) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  function SortHeader({ col, label }) {
    const active = sortKey === col
    return (
      <th
        className="px-3 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:text-slate-800 select-none"
        onClick={() => toggleSort(col)}
      >
        {label}
        {active && <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>}
      </th>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <input
          type="text"
          placeholder="Search school name or city…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />
        <select
          value={cityFilter}
          onChange={e => setCityFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {cities.map(c => <option key={c}>{c}</option>)}
        </select>
        <span className="text-sm text-slate-500">{sorted.length} schools</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <SortHeader col="name" label="School" />
              <SortHeader col="city" label="City" />
              <SortHeader col="grades" label="Grades" />
              <SortHeader col="total_enrollment" label="Enrollment" />
              <SortHeader col="ela_pi_all" label="ELA PI" />
              <SortHeader col="math_pi_all" label="Math PI" />
              <SortHeader col="chronic_absenteeism_all" label="Chron. Absent." />
              <SortHeader col="accountability_index" label="Acct. Index" />
              <SortHeader col="school_category" label="Category" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map(school => (
              <tr
                key={school.slug}
                onClick={() => onSelectSchool(school)}
                className="hover:bg-blue-50 cursor-pointer transition-colors"
              >
                <td className="px-3 py-3 text-sm font-medium text-slate-900 max-w-xs">
                  {school.name || school.slug}
                </td>
                <td className="px-3 py-3 text-sm text-slate-600">{school.city || '—'}</td>
                <td className="px-3 py-3 text-sm text-slate-600">{school.grades || '—'}</td>
                <td className="px-3 py-3 text-sm text-slate-600">{school.total_enrollment?.toLocaleString() || '—'}</td>
                <td className={`px-3 py-3 text-sm ${piColor(school.ela_pi_all)}`}>{fmt(school.ela_pi_all)}</td>
                <td className={`px-3 py-3 text-sm ${piColor(school.math_pi_all)}`}>{fmt(school.math_pi_all)}</td>
                <td className={`px-3 py-3 text-sm ${caColor(school.chronic_absenteeism_all)}`}>{fmt(school.chronic_absenteeism_all, '%')}</td>
                <td className="px-3 py-3 text-sm text-slate-600">{fmt(school.accountability_index, '%')}</td>
                <td className="px-3 py-3 text-sm text-slate-600">{school.school_category || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
