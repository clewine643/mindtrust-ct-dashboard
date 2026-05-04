import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, CartesianGrid, ReferenceLine, Cell
} from 'recharts'

function avg(schools, key) {
  const vals = schools.map(s => s[key]).filter(v => v != null)
  return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null
}

function sum(schools, key) {
  return schools.reduce((a, s) => a + (s[key] || 0), 0)
}

function KpiCard({ label, value, sub, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    amber: 'bg-amber-50 border-amber-200 text-amber-700',
    red: 'bg-red-50 border-red-200 text-red-700',
  }
  return (
    <div className={`rounded-xl border p-5 ${colors[color]}`}>
      <div className="text-3xl font-bold">{value ?? '—'}</div>
      <div className="text-sm font-medium mt-1">{label}</div>
      {sub && <div className="text-xs mt-0.5 opacity-70">{sub}</div>}
    </div>
  )
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899']

function piColor(val) {
  if (val == null) return '#94a3b8'
  if (val >= 70) return '#10b981'
  if (val >= 55) return '#3b82f6'
  if (val >= 40) return '#f59e0b'
  return '#ef4444'
}

function caColor(val) {
  if (val == null) return '#94a3b8'
  if (val <= 10) return '#10b981'
  if (val <= 20) return '#3b82f6'
  if (val <= 30) return '#f59e0b'
  return '#ef4444'
}

const SHORT = {
  'Achievement First Bridgeport Academy': 'AF Bridgeport',
  'Achievement First Hartford Academy': 'AF Hartford',
  'Amistad Academy': 'Amistad',
  'Booker T. Washington Academy': 'BTW Academy',
  'Brass City Charter School': 'Brass City',
  'Capital Preparatory Harbor School': 'Capital Prep',
  'Common Ground High School': 'Common Ground',
  'Elm City College Preparatory School': 'Elm City Prep',
  'Elm City Montessori School': 'Elm City Montessori',
  'Explorations Charter School': 'Explorations',
  'Great Oaks Charter School': 'Great Oaks',
  'Highville Charter School': 'Highville',
  'Integrated Day Charter School': 'Integrated Day',
  'Interdistrict School for Arts and Communication (ISAAC)': 'ISAAC',
  'Jumoke Academy Charter School': 'Jumoke Academy',
  'New Beginnings Family Academy': 'New Beginnings',
  'Odyssey Community School': 'Odyssey',
  'Park City Prep Charter School': 'Park City Prep',
  'Side By Side Charter School': 'Side By Side',
  'Stamford Charter School for Excellence': 'SCSE',
  'The Bridge Academy': 'Bridge Academy',
}

function shortName(name) {
  return SHORT[name] || (name || '').split(' ').slice(0, 2).join(' ')
}

export default function SectorOverview({ schools, onSelectSchool }) {
  const totalEnroll = sum(schools, 'total_enrollment')
  const avgEla = avg(schools, 'ela_pi_all')
  const avgMath = avg(schools, 'math_pi_all')
  const avgCA = avg(schools, 'chronic_absenteeism_all')

  const elaData = [...schools]
    .filter(s => s.ela_pi_all != null)
    .sort((a, b) => b.ela_pi_all - a.ela_pi_all)
    .map(s => ({ name: shortName(s.name), value: s.ela_pi_all, school: s }))

  const mathData = [...schools]
    .filter(s => s.math_pi_all != null)
    .sort((a, b) => b.math_pi_all - a.math_pi_all)
    .map(s => ({ name: shortName(s.name), value: s.math_pi_all, school: s }))

  const caData = [...schools]
    .filter(s => s.chronic_absenteeism_all != null)
    .sort((a, b) => a.chronic_absenteeism_all - b.chronic_absenteeism_all)
    .map(s => ({ name: shortName(s.name), value: s.chronic_absenteeism_all, school: s }))

  const scatterData = schools
    .filter(s => s.ela_pi_all != null && s.ela_growth_all != null)
    .map(s => ({
      ela_pi: s.ela_pi_all,
      ela_growth: s.ela_growth_all,
      name: shortName(s.name),
      school: s,
    }))

  const CustomBar = (props) => {
    const { x, y, width, height, value } = props
    const color = props.fill
    return <rect x={x} y={y} width={width} height={height} fill={color} rx={2} />
  }

  function BarWithColor({ data, colorFn, unit = '' }) {
    return (
      <ResponsiveContainer width="100%" height={data.length * 28 + 40}>
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 40, top: 4, bottom: 4 }}>
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
          <YAxis
            type="category"
            dataKey="name"
            width={120}
            tick={{ fontSize: 11 }}
          />
          <Tooltip
            formatter={(v) => [`${v}${unit}`, '']}
            cursor={{ fill: '#f1f5f9' }}
          />
          <Bar dataKey="value" radius={[0, 3, 3, 0]} onClick={(d) => onSelectSchool(d.school)}>
            {data.map((entry, i) => (
              <Cell key={i} fill={colorFn(entry.value)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    )
  }

  return (
    <div className="space-y-8">
      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Charter Schools" value={schools.length} color="blue" />
        <KpiCard label="Total Enrollment" value={totalEnroll.toLocaleString()} color="green" />
        <KpiCard label="Avg ELA Performance Index" value={avgEla} sub="All Students" color="blue" />
        <KpiCard label="Avg Math Performance Index" value={avgMath} sub="All Students" color="blue" />
        <KpiCard label="Avg Chronic Absenteeism" value={avgCA != null ? `${avgCA}%` : null} sub="All Students" color={parseFloat(avgCA) > 20 ? 'red' : 'amber'} />
      </div>

      {/* ELA Performance */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-4">ELA Performance Index — All Schools</h2>
        <p className="text-xs text-slate-500 mb-3">Click a bar to view school detail · Color: green ≥70, blue ≥55, amber ≥40, red &lt;40</p>
        <BarWithColor data={elaData} colorFn={piColor} />
      </div>

      {/* Math Performance */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-4">Math Performance Index — All Schools</h2>
        <p className="text-xs text-slate-500 mb-3">Click a bar to view school detail</p>
        <BarWithColor data={mathData} colorFn={piColor} />
      </div>

      {/* Chronic Absenteeism */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-4">Chronic Absenteeism Rate — All Schools</h2>
        <p className="text-xs text-slate-500 mb-3">Lower is better · Color: green ≤10%, blue ≤20%, amber ≤30%, red &gt;30%</p>
        <BarWithColor data={caData} colorFn={caColor} unit="%" />
      </div>

      {/* Scatter: ELA PI vs Growth */}
      {scatterData.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-slate-800 mb-1">Achievement vs. Growth</h2>
          <p className="text-xs text-slate-500 mb-4">ELA Performance Index (x) vs. ELA Academic Growth % (y)</p>
          <ResponsiveContainer width="100%" height={340}>
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="ela_pi"
                name="ELA PI"
                type="number"
                domain={[30, 90]}
                label={{ value: 'ELA Performance Index', position: 'insideBottom', offset: -10, fontSize: 12 }}
                tick={{ fontSize: 11 }}
              />
              <YAxis
                dataKey="ela_growth"
                name="ELA Growth"
                type="number"
                domain={[30, 80]}
                label={{ value: 'ELA Growth %', angle: -90, position: 'insideLeft', offset: 10, fontSize: 12 }}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={({ payload }) => {
                  if (!payload?.length) return null
                  const d = payload[0].payload
                  return (
                    <div className="bg-white border border-slate-200 rounded p-2 text-xs shadow">
                      <p className="font-medium">{d.name}</p>
                      <p>ELA PI: {d.ela_pi}</p>
                      <p>Growth: {d.ela_growth}%</p>
                    </div>
                  )
                }}
              />
              <Scatter
                data={scatterData}
                fill="#3b82f6"
                onClick={(d) => onSelectSchool(d.school)}
                cursor="pointer"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
