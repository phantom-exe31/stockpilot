import { useMemo, useState } from 'react'
import { localDay } from '../lib/db.js'
import { downloadCsv, isLow, money, receiptNo } from '../lib/format.js'

export default function Summary({ products, sales, onOpen, onReset }) {
  const [day, setDay] = useState(localDay())
  const today = useMemo(() => sales.filter((s) => s.day === day).sort((a, b) => b.id - a.id), [sales, day])
  const total = today.reduce((s, x) => s + Math.round(x.total * 100), 0) / 100
  const units = today.reduce((s, x) => s + x.items.reduce((n, i) => n + i.qty, 0), 0)
  const byMethod = today.reduce((m, s) => ({ ...m, [s.method]: (m[s.method] || 0) + Math.round(s.total * 100) / 100 }), {})
  const low = products.filter(isLow)

  const exportCsv = () => downloadCsv(`stockpilot-sales-${day}.csv`, today.flatMap((s) => s.items.map((i) => ({
    receipt: receiptNo(s.id), time: new Date(s.ts).toLocaleTimeString(), product: i.name, qty: i.qty, unit_price: i.price, line_total: Math.round(i.price * 100 * i.qty) / 100, payment: s.method, cashier_role: s.role,
  }))))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-muted">Day <input type="date" value={day} max={localDay()} onChange={(e) => e.target.value && setDay(e.target.value)} className="ml-2 rounded-lg border border-white/10 bg-slate px-3 py-1.5 text-cloud" /></label>
        <button onClick={exportCsv} className="ml-auto rounded-lg border border-electric px-4 py-1.5 text-sm text-ice hover:bg-electric/10">Export CSV</button>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[['Sales', money(total)], ['Transactions', today.length], ['Items sold', units], ['Low-stock products', low.length]].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-white/5 bg-slate p-5"><p className="text-sm text-muted">{l}</p><p className="mt-2 text-2xl font-bold">{v}</p></div>
        ))}
      </div>
      {Object.keys(byMethod).length > 0 && (
        <p className="text-sm text-muted">{Object.entries(byMethod).map(([m, v]) => `${m}: ${money(v)}`).join('  ·  ')}</p>
      )}
      <div className="overflow-x-auto rounded-xl border border-white/5 bg-slate">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr>{['Receipt', 'Time', 'Items', 'Payment', 'Total'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {today.map((s) => (
              <tr key={s.id} onClick={() => onOpen(s)} className="cursor-pointer border-t border-white/5 hover:bg-white/5">
                <td className="px-4 py-3 text-ice">#{receiptNo(s.id)}</td><td className="px-4 py-3">{new Date(s.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                <td className="px-4 py-3">{s.items.reduce((n, i) => n + i.qty, 0)}</td><td className="px-4 py-3">{s.method}</td><td className="px-4 py-3">{money(s.total)}</td>
              </tr>
            ))}
            {today.length === 0 && <tr><td colSpan="5" className="px-4 py-6 text-center text-muted">No sales on this day.</td></tr>}
          </tbody>
        </table>
      </div>
      <button onClick={onReset} className="text-sm text-muted hover:text-red-300">Reset demo data</button>
    </div>
  )
}
