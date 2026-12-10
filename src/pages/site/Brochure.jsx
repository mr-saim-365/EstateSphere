import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { Printer } from 'lucide-react'
import { listingBySlug } from '../../data/listings'
import { agentById } from '../../data/agents'
import { Logo } from '../../components/ui'
import { priceLabel } from '../../lib/format'
import { useCurrency } from '../../context/CurrencyContext'

/** SAL-17: print-friendly brochure. "Save as PDF" from the print dialog gives the PDF. */
export default function Brochure() {
  const { currency } = useCurrency()
  const l = listingBySlug(useParams().slug)
  const [qr, setQr] = useState('')
  const url = `${location.origin}/property/${l?.slug}${l?.tourId ? '?tour=1' : ''}`
  useEffect(() => { if (l) QRCode.toDataURL(url, { margin: 1, width: 280, color: { dark: '#12313A' } }).then(setQr) }, [url]) // eslint-disable-line
  useEffect(() => { document.title = l ? `${l.title} brochure` : 'Brochure' }, [l])
  if (!l) return null
  const agent = agentById(l.agentId)
  return (
    <div className="min-h-screen bg-mist print:bg-white py-8 print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] justify-end print:hidden px-4">
        <button onClick={() => window.print()} className="btn btn-primary"><Printer className="h-5 w-5" />Print or save as PDF</button>
      </div>
      <article className="mx-auto max-w-[210mm] bg-white p-[14mm] shadow-lift print:shadow-none">
        <header className="flex items-center justify-between border-b border-line pb-4"><Logo /><p className="text-sm text-slate">Ref {l.id}</p></header>
        <h1 className="mt-6 text-3xl font-semibold">{l.title}</h1>
        <p className="text-slate">{l.address}</p>
        <p className="num mt-2 font-display text-2xl font-semibold">{priceLabel(l, currency)}</p>
        <img src={l.cover} alt="" className="mt-5 h-[80mm] w-full rounded-lg object-cover" />
        <div className="mt-2 grid grid-cols-3 gap-2">{l.images.slice(0, 3).map((s) => <img key={s} src={s} alt="" className="h-[32mm] w-full rounded-md object-cover" />)}</div>
        <div className="mt-6 grid grid-cols-[1fr_44mm] gap-8">
          <div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 font-semibold">
              {l.beds > 0 && <li>{l.beds} bedrooms</li>}{l.baths > 0 && <li>{l.baths} bathrooms</li>}<li>{l.sizeLabel}</li>{l.parking > 0 && <li>{l.parking} parking</li>}
            </ul>
            <p className="mt-3 text-[14px] leading-relaxed">{l.description}</p>
            <ul className="mt-3 text-[14px] list-disc pl-5">{l.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          </div>
          <div className="text-center">
            {qr && <img src={qr} alt="QR code to the online listing" className="w-full" />}
            <p className="mt-1 text-xs text-slate">{l.tourId ? 'Scan to open the 3D tour' : 'Scan to open the listing'}</p>
          </div>
        </div>
        <footer className="mt-8 border-t border-line pt-4 flex justify-between text-sm">
          <p><strong>{agent.name}</strong>, {agent.role}<br />{agent.phone}, {agent.email}</p>
          <p className="text-right text-slate">EstateSphere demo brochure<br />Sample data only</p>
        </footer>
      </article>
    </div>
  )
}
