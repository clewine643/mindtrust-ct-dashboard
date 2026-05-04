import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, Cell, ReferenceLine
} from 'recharts'

function fmt(val, suffix = '', decimals = 1) {
  if (val == null) return '—'
  return `${typeof val === 'number' ? val.toFixed(decimals) : val}${suffix}`
}

function fmtInt(val) {
  if (val == null) return '—'
  return val.toLocaleString()
}

function piColor(val) {
  if (val == null) return '#94a3b8'
  if (val >= 70) return '#10b981'
  if (val >= 55) return '#3b82f6'
  if (val >= 40) return '#f59e0b'
  return '#ef4444'
}

function MetricCard({ label, value, sub, highlight }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-sm font-medium text-slate-700 mt-0.5">{label}</div>
      {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <h2 className="text-base font-semibold text-slate-800 mb-4">{title}</h2>
      {children}
    </div>
  )
}

export default function SchoolDetail({ school, allSchools }) {
  const sectorAvg = (key) => {
    const vals = allSchools.map(s => s[key]).filter(v => v != null)
    return vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null
  }

  const perfData = [
    { metric: 'ELA PI', school: school.ela_pi_all, sector: sectorAvg('ela_pi_all'), hn: school.ela_pi_high_needs },
    { metric: 'Math PI', school: school.math_pi_all, sector: sectorAvg('math_pi_all'), hn: school.math_pi_high_needs },
    { metric: 'Science PI', school: school.sci_pi_all, sector: sectorAvg('sci_pi_all'), hn: school.sci_pi_high_needs },
  ].filter(d => d.school != null)

  const growthData = [
    { metric: 'ELA Growth', school: school.ela_growth_all, sector: sectorAvg('ela_growth_all') },
    { metric: 'Math Growth', school: school.math_growth_all, sector: sectorAvg('math_growth_all') },
    { metric: 'ELP Literacy', school: school.elp_literacy, sector: sectorAvg('elp_literacy') },
    { metric: 'ELP Oral', school: school.elp_oral, sector: sectorAvg('elp_oral') },
  ].filter(d => d.school != null)

  const raceData = [
    { name: 'Black', value: school.pct_black },
    { name: 'Hispanic', value: school.pct_hispanic },
    { name: 'White', value: school.pct_white },
    { name: 'Asian', value: school.pct_asian },
    { name: '2+ Races', value: school.pct_two_or_more },
    { name: 'Other', value: school.pct_american_indian != null ? school.pct_american_indian + (school.pct_native_hawaiian || 0) : null },
  ].filter(d => d.value != null && d.value > 0)

  const RACE_COLORS = ['#3b82f6', '#f59e0b', '#94a3b8', '#10b981', '#8b5cf6', '#ec4899']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{school.name || school.slug}</h1>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-600">
              {school.city && <span>📍 {school.city}</span>}
              {school.grades && <span>🎓 Grades {school.grades}</span>}
              {school.director && <span>👤 {school.director}</span>}
              {school.charter_term && <span>📋 Charter term: {school.charter_term}</span>}
            </div>
          </div>
          <div className="text-right">
            {school.school_category != null && (
              <div className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                Category {school.school_category}
              </div>
            )}
            {school.accountability_index != null && (
              <div className="text-sm text-slate-600 mt-1">
                Accountability Index: <strong>{school.accountability_index}%</strong>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard label="Enrollment" value={fmtInt(school.total_enrollment)} />
        <MetricCard label="Current Waitlist" value={fmtInt(school.waitlist_current)} />
        <MetricCard label="Chronic Absenteeism" value={fmt(school.chronic_absenteeism_all, '%')} sub="All Students" />
        <MetricCard label="High Needs CA" value={fmt(school.chronic_absenteeism_high_needs, '%')} sub="High Needs Students" />
        <MetricCard label="4-Year Graduation" value={fmt(school.graduation_4yr, '%')} />
        <MetricCard label="6-Year Graduation" value={fmt(school.graduation_6yr, '%')} sub="High Needs" />
        <MetricCard label="Postsecondary Entrance" value={fmt(school.postsecondary_entrance, '%')} />
        <MetricCard label="On-Track to Graduate" value={fmt(school.on_track_graduation, '%')} />
      </div>

      {/* Academic Performance vs sector */}
      {perfData.length > 0 && (
        <Section title="Academic Achievement vs. Sector Average">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={perfData} margin={{ top: 4, right: 20, bottom: 4, left: 0 }}>
              <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="school" name="This School" radius={[3, 3, 0, 0]}>
                {perfData.map((d, i) => (
                  <Cell key={i} fill={piColor(d.school)} />
                ))}
              </Bar>
              <Bar dataKey="sector" name="Sector Avg" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
              <Bar dataKey="hn" name="High Needs" fill="#93c5fd" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 text-xs text-slate-500">
            <span><span className="inline-block w-3 h-3 rounded mr-1" style={{ background: '#3b82f6' }}></span>This School</span>
            <span><span className="inline-block w-3 h-3 rounded mr-1 bg-slate-300"></span>Sector Avg</span>
            <span><span className="inline-block w-3 h-3 rounded mr-1 bg-blue-300"></span>High Needs</span>
          </div>
        </Section>
      )}

      {/* Academic Growth */}
      {growthData.length > 0 && (
        <Section title="Academic Growth">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={growthData} margin={{ top: 4, right: 20, bottom: 4, left: 0 }}>
              <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
              <Tooltip formatter={(v) => `${v}%`} />
              <Bar dataKey="school" name="This School" fill="#3b82f6" radius={[3, 3, 0, 0]} />
              <Bar dataKey="sector" name="Sector Avg" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Demographics */}
        <Section title="Student Population">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Free/Reduced Lunch</span>
              <span className="font-medium">{fmt(school.pct_frl, '%')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">English Learners</span>
              <span className="font-medium">{fmt(school.pct_el, '%')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Students with Disabilities</span>
              <span className="font-medium">{fmt(school.pct_swd, '%')}</span>
            </div>
          </div>
          {raceData.length > 0 && (
            <div className="mt-4">
              <p className="text-xs text-slate-500 mb-2">Race/Ethnicity breakdown</p>
              {raceData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: RACE_COLORS[i % RACE_COLORS.length] }} />
                  <span className="text-xs text-slate-600 w-20">{d.name}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-2">
                    <div
                      className="h-2 rounded-full"
                      style={{ width: `${d.value}%`, background: RACE_COLORS[i % RACE_COLORS.length] }}
                    />
                  </div>
                  <span className="text-xs text-slate-600 w-10 text-right">{d.value.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Financial Health */}
        <Section title="Financial Health (FY 2023-24)">
          <div className="space-y-2">
            {[
              ['Total Margin', fmt(school.total_margin, '%', 0)],
              ['Debt-to-Asset Ratio', fmt(school.debt_to_asset, '%', 0)],
              ['Current Asset Ratio', fmt(school.current_asset_ratio, 'x', 2)],
              ['Days Cash on Hand', fmt(school.days_cash, ' days', 0)],
              ['Cash Flow', school.cash_flow != null ? `$${school.cash_flow.toLocaleString()}` : '—'],
              ['Debt Service Coverage', fmt(school.debt_service, 'x', 2)],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-slate-600">{label}</span>
                <span className="font-medium text-slate-900">{val}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* CCR + Other outcomes */}
      <Section title="Additional Outcomes">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="CCR Courses (taking)" value={fmt(school.ccr_taking, '%')} />
          <MetricCard label="CCR Exams (passing)" value={fmt(school.ccr_passing, '%')} />
          <MetricCard label="Physical Fitness" value={fmt(school.physical_fitness, '%')} />
          <MetricCard label="Arts Access" value={fmt(school.arts_access, '%')} />
        </div>
      </Section>
    </div>
  )
}
