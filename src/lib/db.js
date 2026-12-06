// All data lives in the browser's IndexedDB, so the app works fully offline.
const NAME = 'stockpilot'
let dbp
const open = () => (dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open(NAME, 1)
  r.onupgradeneeded = () => {
    const d = r.result
    d.createObjectStore('products', { keyPath: 'id', autoIncrement: true })
    d.createObjectStore('sales', { keyPath: 'id', autoIncrement: true }).createIndex('day', 'day')
  }
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
}))
const wrap = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error) })
const done = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('Transaction aborted')) })

export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const cents = (n) => Math.round(n * 100)

export async function getAll(store) { const d = await open(); return wrap(d.transaction(store).objectStore(store).getAll()) }

export async function saveProduct(p) {
  const all = await getAll('products')
  if (p.barcode && all.some((x) => x.barcode === p.barcode && x.id !== p.id)) throw new Error('That barcode is already used by another product.')
  const d = await open(); const tx = d.transaction('products', 'readwrite')
  tx.objectStore('products').put(p)
  await done(tx)
}

export async function deleteProduct(id) {
  const d = await open(); const tx = d.transaction('products', 'readwrite')
  tx.objectStore('products').delete(id)
  await done(tx)
}

// One transaction: check stock, reduce stock and save the sale, or change nothing.
export async function recordSale({ lines, method, tendered, role }) {
  const d = await open()
  const tx = d.transaction(['products', 'sales'], 'readwrite')
  const ps = tx.objectStore('products')
  try {
    const items = []
    for (const l of lines) {
      const p = await wrap(ps.get(l.id))
      if (!p || l.qty < 1 || p.stock < l.qty) throw new Error(`Not enough stock for ${p ? p.name : 'an item'}.`)
      p.stock -= l.qty
      ps.put(p)
      items.push({ id: p.id, name: p.name, price: p.price, qty: l.qty })
    }
    if (!items.length) throw new Error('Cart is empty.')
    const total = items.reduce((s, i) => s + cents(i.price) * i.qty, 0) / 100
    if (method === 'Cash' && cents(tendered) < cents(total)) throw new Error('Cash tendered is less than the total.')
    const paid = method === 'Cash' ? tendered : total
    const now = new Date()
    const sale = { items, total, method, tendered: paid, change: (cents(paid) - cents(total)) / 100, role, ts: now.toISOString(), day: localDay(now) }
    const id = await wrap(tx.objectStore('sales').add(sale))
    await done(tx)
    return { ...sale, id }
  } catch (e) {
    try { tx.abort() } catch { /* already finished */ }
    throw e
  }
}

const SEED = [
  ['Maize Meal 10kg', '6001001', 8.5, 40, 10], ['Cooking Oil 2L', '6001002', 6, 30, 8], ['Sugar 2kg', '6001003', 3.2, 25, 8],
  ['Bread (loaf)', '6001004', 1.2, 50, 15], ['Milk 1L', '6001005', 1.5, 35, 10], ['Rice 2kg', '6001006', 4, 20, 6],
  ['Eggs (tray of 30)', '6001007', 5.5, 12, 5], ['Soap bar', '6001008', 0.9, 60, 20], ['Airtime $2', '6001009', 2, 100, 20],
  ['Salt 1kg', '6001010', 0.8, 4, 6], ['Tea bags (50)', '6001011', 2.4, 3, 5], ['Bottled water 500ml', '6001012', 0.7, 0, 12],
]
export async function seedIfEmpty() {
  if ((await getAll('products')).length) return
  const d = await open(); const tx = d.transaction('products', 'readwrite')
  SEED.forEach(([name, barcode, price, stock, threshold]) => tx.objectStore('products').add({ name, barcode, price, stock, threshold }))
  await done(tx)
}

export async function resetDemo() {
  const d = await open(); const tx = d.transaction(['products', 'sales'], 'readwrite')
  tx.objectStore('products').clear(); tx.objectStore('sales').clear()
  await done(tx)
  await seedIfEmpty()
}
