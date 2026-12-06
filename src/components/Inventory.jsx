import { useState } from 'react'
import { deleteProduct, saveProduct } from '../lib/db.js'
import { isLow, money } from '../lib/format.js'

const blank = { name: '', barcode: '', price: '', stock: '', threshold: '5' }

function ProductForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial ? { ...initial, price: String(initial.price), stock: String(initial.stock), threshold: String(initial.threshold) } : blank)
  const [err, setErr] = useState('')
  const inp = 'mt-1 w-full rounded-lg border border-white/10 bg-midnight px-3 py-2 text-cloud'
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    const price = Number(f.price), stock = Number(f.stock), threshold = Number(f.threshold)
    if (f.name.trim().length < 2) return setErr('Enter a product name.')
    if (!(price > 0)) return setErr('Price must be greater than 0.')
    if (!Number.isInteger(stock) || stock < 0) return setErr('Stock must be a whole number, 0 or more.')
    if (!Number.isInteger(threshold) || threshold < 0) return setErr('Low-stock level must be a whole number, 0 or more.')
    try {
      await saveProduct({ ...(initial?.id ? { id: initial.id } : {}), name: f.name.trim(), barcode: f.barcode.trim(), price, stock, threshold })
      onSave()
    } catch (e2) { setErr(e2.message) }
  }

  return (
    <form onSubmit={submit} noValidate className="mb-6 grid gap-3 rounded-xl border border-white/10 bg-slate p-5 sm:grid-cols-2">
      <label className="text-sm text-muted sm:col-span-2">Name<input className={inp} value={f.name} onChange={set('name')} /></label>
      <label className="text-sm text-muted">Barcode (optional)<input className={inp} value={f.barcode} onChange={set('barcode')} inputMode="numeric" /></label>
      <label className="text-sm text-muted">Price ($)<input className={inp} type="number" min="0" step="0.01" value={f.price} onChange={set('price')} /></label>
      <label className="text-sm text-muted">Stock on hand<input className={inp} type="number" min="0" step="1" value={f.stock} onChange={set('stock')} /></label>
      <label className="text-sm text-muted">Low-stock level<input className={inp} type="number" min="0" step="1" value={f.threshold} onChange={set('threshold')} /></label>
      {err && <p className="text-sm text-red-300 sm:col-span-2" role="alert">{err}</p>}
      <div className="flex gap-3 sm:col-span-2">
        <button className="rounded-lg bg-electric px-5 py-2 font-medium text-white">{initial ? 'Save changes' : 'Add product'}</button>
        <button type="button" onClick={onCancel} className="text-sm text-muted hover:text-cloud">Cancel</button>
      </div>
    </form>
  )
}

export default function Inventory({ products, admin, lowOnly, setLowOnly, onChange }) {
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | product
  const rows = products
    .filter((p) => (!lowOnly || isLow(p)) && (p.name + ' ' + p.barcode).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or barcode" aria-label="Search inventory" className="w-full rounded-lg border border-white/10 bg-slate px-4 py-2 sm:w-72" />
        <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />Low stock only</label>
        {admin && !editing && <button onClick={() => setEditing('new')} className="ml-auto rounded-lg bg-electric px-4 py-2 text-sm font-medium text-white">Add product</button>}
      </div>
      {admin && editing && <ProductForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} onSave={async () => { setEditing(null); await onChange() }} />}
      <div className="overflow-x-auto rounded-xl border border-white/5 bg-slate">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr>{['Product', 'Barcode', 'Price', 'Stock', 'Status', ...(admin ? [''] : [])].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-white/5">
                <td className="px-4 py-3">{p.name}</td><td className="px-4 py-3 text-muted">{p.barcode || '–'}</td>
                <td className="px-4 py-3">{money(p.price)}</td><td className="px-4 py-3">{p.stock}</td>
                <td className="px-4 py-3">{p.stock < 1 ? <span className="text-red-300">Out of stock</span> : isLow(p) ? <span className="text-amber-300">Low</span> : <span className="text-emerald-300">OK</span>}</td>
                {admin && <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button onClick={() => setEditing(p)} className="mr-3 text-ice hover:underline">Edit</button>
                  <button onClick={async () => { if (window.confirm(`Delete ${p.name}? Past receipts keep their records.`)) { await deleteProduct(p.id); await onChange() } }} className="text-red-300 hover:underline">Delete</button>
                </td>}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="6" className="px-4 py-6 text-center text-muted">No products found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
