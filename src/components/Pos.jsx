import { useMemo, useRef, useState } from 'react'
import { recordSale } from '../lib/db.js'
import { isLow, money } from '../lib/format.js'

export default function Pos({ products, role, onSold }) {
  const [q, setQ] = useState('')
  const [cart, setCart] = useState({}) // productId -> qty
  const [method, setMethod] = useState('Cash')
  const [tendered, setTendered] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const search = useRef(null)

  const byId = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products])
  const shown = products.filter((p) => (p.name + ' ' + p.barcode).toLowerCase().includes(q.trim().toLowerCase()))
  const lines = Object.entries(cart).map(([id, qty]) => ({ p: byId[id], qty })).filter((l) => l.p)
  const total = lines.reduce((s, l) => s + Math.round(l.p.price * 100) * l.qty, 0) / 100
  const paid = Number(tendered)
  const change = method === 'Cash' && tendered !== '' ? paid - total : 0
  const canPay = lines.length > 0 && (method !== 'Cash' || (tendered !== '' && paid >= total))

  const add = (p) => {
    setErr('')
    const have = cart[p.id] || 0
    if (have >= p.stock) return setErr(`Only ${p.stock} of ${p.name} in stock.`)
    setCart({ ...cart, [p.id]: have + 1 })
  }
  const setQty = (p, n) => {
    if (n <= 0) { const { [p.id]: _, ...rest } = cart; return setCart(rest) }
    if (n > p.stock) return setErr(`Only ${p.stock} of ${p.name} in stock.`)
    setErr(''); setCart({ ...cart, [p.id]: n })
  }

  // Barcode scanners type the code then press Enter.
  const onEnter = (e) => {
    if (e.key !== 'Enter') return
    const code = q.trim()
    const hit = (code && products.find((p) => p.barcode === code)) || (shown.length === 1 ? shown[0] : null)
    if (hit) { add(hit); setQ('') } else setErr('No product matches that barcode or name.')
  }

  async function checkout() {
    setBusy(true); setErr('')
    try {
      const sale = await recordSale({ lines: lines.map((l) => ({ id: l.p.id, qty: l.qty })), method, tendered: paid, role })
      setCart({}); setTendered(''); setQ('')
      await onSold(sale)
      search.current?.focus()
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section>
        <input ref={search} autoFocus value={q} onChange={(e) => { setQ(e.target.value); setErr('') }} onKeyDown={onEnter}
          placeholder="Scan barcode or search products" aria-label="Scan barcode or search products"
          className="w-full rounded-lg border border-white/10 bg-slate px-4 py-3" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shown.map((p) => (
            <button key={p.id} onClick={() => add(p)} disabled={p.stock < 1}
              className="rounded-xl border border-white/5 bg-slate p-4 text-left hover:border-electric disabled:opacity-40">
              <p className="font-medium leading-snug">{p.name}</p>
              <p className="mt-1 text-ice">{money(p.price)}</p>
              <p className={`mt-1 text-xs ${p.stock < 1 ? 'text-red-300' : isLow(p) ? 'text-amber-300' : 'text-muted'}`}>{p.stock < 1 ? 'Out of stock' : `${p.stock} in stock${isLow(p) ? ' (low)' : ''}`}</p>
            </button>
          ))}
          {shown.length === 0 && <p className="col-span-full text-sm text-muted">No products match.</p>}
        </div>
      </section>

      <aside className="h-fit rounded-xl border border-white/5 bg-slate p-5">
        <h2 className="font-semibold">Cart</h2>
        {lines.length === 0 ? <p className="mt-3 text-sm text-muted">Scan or tap a product to start a sale.</p> : (
          <ul className="mt-3 space-y-3">
            {lines.map(({ p, qty }) => (
              <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="flex items-center gap-1">
                  <button aria-label={`Remove one ${p.name}`} onClick={() => setQty(p, qty - 1)} className="h-7 w-7 rounded border border-white/10">−</button>
                  <span className="w-6 text-center">{qty}</span>
                  <button aria-label={`Add one ${p.name}`} onClick={() => setQty(p, qty + 1)} className="h-7 w-7 rounded border border-white/10">+</button>
                </span>
                <span className="w-16 text-right">{money(p.price * qty)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 flex justify-between border-t border-white/10 pt-4 text-lg font-bold"><span>Total</span><span>{money(total)}</span></p>
        <label className="mt-4 block text-sm text-muted">Payment
          <select value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-midnight px-3 py-2 text-cloud">
            <option>Cash</option><option>Mobile money</option><option>Card</option>
          </select>
        </label>
        {method === 'Cash' && (
          <label className="mt-3 block text-sm text-muted">Cash received
            <input type="number" min="0" step="0.01" value={tendered} onChange={(e) => setTendered(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-midnight px-3 py-2 text-cloud" />
          </label>
        )}
        {method === 'Cash' && tendered !== '' && lines.length > 0 && <p className={`mt-2 text-sm ${change < 0 ? 'text-red-300' : 'text-ice'}`}>{change < 0 ? `Short by ${money(-change)}` : `Change: ${money(change)}`}</p>}
        {err && <p className="mt-3 text-sm text-red-300" role="alert">{err}</p>}
        <button onClick={checkout} disabled={!canPay || busy} className="mt-4 w-full rounded-lg bg-electric py-3 font-medium text-white disabled:opacity-40">Complete sale</button>
        {lines.length > 0 && <button onClick={() => { setCart({}); setErr('') }} className="mt-2 w-full text-sm text-muted hover:text-cloud">Clear cart</button>}
      </aside>
    </div>
  )
}
