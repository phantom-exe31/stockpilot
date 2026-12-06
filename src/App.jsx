import { useCallback, useEffect, useState } from 'react'
import { getAll, resetDemo, seedIfEmpty } from './lib/db.js'
import { isLow } from './lib/format.js'
import Pos from './components/Pos.jsx'
import Inventory from './components/Inventory.jsx'
import Summary from './components/Summary.jsx'
import Receipt from './components/Receipt.jsx'

export default function App() {
  const [role, setRole] = useState(null) // 'Admin' | 'Cashier'
  const [view, setView] = useState('Sell')
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [receipt, setReceipt] = useState(null)
  const [lowOnly, setLowOnly] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [ready, setReady] = useState(false)
  const [fatal, setFatal] = useState('')

  const refresh = useCallback(async () => {
    setProducts(await getAll('products'))
    setSales(await getAll('sales'))
  }, [])

  useEffect(() => {
    seedIfEmpty().then(refresh).then(() => setReady(true)).catch((e) => setFatal(e.message || 'Storage is unavailable in this browser.'))
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [refresh])

  if (fatal) return <p className="p-8 text-red-400" role="alert">{fatal}</p>
  if (!ready) return <p className="p-8 text-muted">Loading…</p>

  if (!role) return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="text-3xl font-bold">Stock<span className="text-electric">Pilot</span></h1>
      <p className="mt-2 text-muted">Inventory and point of sale that keeps working offline.</p>
      <p className="mt-6 text-sm text-muted">Choose a role. Roles here demonstrate access levels in the interface; this demo has no passwords.</p>
      <div className="mt-4 space-y-3">
        <button onClick={() => { setRole('Cashier'); setView('Sell') }} className="w-full rounded-lg bg-electric py-3 font-medium text-white">Cashier: sell and view stock</button>
        <button onClick={() => { setRole('Admin'); setView('Sell') }} className="w-full rounded-lg border border-electric py-3 font-medium text-ice">Admin: also manage products and reports</button>
      </div>
    </main>
  )

  const admin = role === 'Admin'
  const tabs = admin ? ['Sell', 'Inventory', 'Summary'] : ['Sell', 'Inventory']
  const low = products.filter(isLow)

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Stock<span className="text-electric">Pilot</span></h1>
        <div className="flex items-center gap-3 text-sm">
          <span className={`rounded-full px-3 py-1 ${online ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>{online ? 'Online' : 'Offline, saving locally'}</span>
          <span className="text-muted">{role}</span>
          <button onClick={() => setRole(null)} className="text-muted hover:text-cloud">Switch role</button>
        </div>
      </header>

      <nav className="mt-5 flex gap-2" aria-label="Views">
        {tabs.map((t) => <button key={t} onClick={() => { setView(t); if (t !== 'Inventory') setLowOnly(false) }} aria-pressed={view === t} className={`rounded-lg px-4 py-1.5 text-sm ${view === t ? 'bg-electric text-white' : 'text-muted hover:text-cloud'}`}>{t}</button>)}
      </nav>

      {low.length > 0 && (
        <button onClick={() => { setLowOnly(true); setView('Inventory') }} className="mt-4 w-full rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-left text-sm text-amber-200">
          {low.length} {low.length === 1 ? 'product is' : 'products are'} low or out of stock. Tap to review.
        </button>
      )}

      <div className="mt-5">
        {view === 'Sell' && <Pos products={products} role={role} onSold={async (sale) => { await refresh(); setReceipt(sale) }} />}
        {view === 'Inventory' && <Inventory products={products} admin={admin} lowOnly={lowOnly} setLowOnly={setLowOnly} onChange={refresh} />}
        {view === 'Summary' && admin && <Summary products={products} sales={sales} onOpen={setReceipt} onReset={async () => { if (window.confirm('Reset all products and sales to the demo data?')) { await resetDemo(); await refresh() } }} />}
      </div>
      <p className="mt-10 text-center text-xs text-muted">Data is stored in this browser on this device only. Clearing site data erases it.</p>
      {receipt && <Receipt sale={receipt} onClose={() => setReceipt(null)} />}
    </div>
  )
}
