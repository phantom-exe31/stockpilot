import { money, receiptNo } from '../lib/format.js'

export default function Receipt({ sale, onClose }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Receipt">
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-xl bg-slate p-5">
        <div className="receipt-print rounded bg-white p-4 font-mono text-sm text-black">
          <p className="text-center font-bold">StockPilot Demo Store</p>
          <p className="text-center text-xs">Demo receipt, not a tax invoice</p>
          <p className="mt-3 text-xs">Receipt #{receiptNo(sale.id)}<br />{new Date(sale.ts).toLocaleString()}<br />Served by: {sale.role}</p>
          <hr className="my-2 border-black/40" />
          {sale.items.map((i) => (
            <div key={i.id + i.name} className="flex justify-between gap-2"><span>{i.qty} × {i.name}</span><span>{money(Math.round(i.price * 100 * i.qty) / 100)}</span></div>
          ))}
          <hr className="my-2 border-black/40" />
          <div className="flex justify-between font-bold"><span>TOTAL</span><span>{money(sale.total)}</span></div>
          <div className="flex justify-between"><span>{sale.method}</span><span>{money(sale.tendered)}</span></div>
          {sale.method === 'Cash' && <div className="flex justify-between"><span>Change</span><span>{money(sale.change)}</span></div>}
          <p className="mt-3 text-center text-xs">Thank you!</p>
        </div>
        <div className="mt-4 flex gap-3">
          <button onClick={() => window.print()} className="flex-1 rounded-lg bg-electric py-2.5 font-medium text-white">Print</button>
          <button onClick={onClose} className="flex-1 rounded-lg border border-white/10 py-2.5">Close</button>
        </div>
      </div>
    </div>
  )
}
