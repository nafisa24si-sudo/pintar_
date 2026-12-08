import { QRCodeSVG } from 'qrcode.react'
import { ArrowRight } from 'lucide-react'

export function QrPanel({ onStart }) {
  const formUrl = `${window.location.origin}/?daftar=magang`

  return (
    <aside className="relative isolate overflow-hidden rounded-xl border border-white/80 bg-white/88 shadow-[0_8px_24px_rgba(14,42,62,0.08)] backdrop-blur-md backdrop-saturate-125">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/90" />
      <div className="relative z-10 grid gap-4 p-4 sm:p-5 md:grid-cols-[1fr_auto] md:items-center">
        <div className="flex flex-col justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#315e8b]">Pindai atau mulai langsung</p>
            <h2 className="mt-2 text-xl font-bold leading-tight tracking-[-0.035em] text-[#222c35]">Pendataan peserta magang</h2>
            <p className="mt-1 text-sm leading-5 text-[#526779]">Buat akun peserta melalui QR, lalu lengkapi data pada tahap berikutnya.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-[#dfe3e7] pt-3 text-xs">
            <div><strong className="block text-base font-extrabold text-[#222c35]">01</strong><span className="text-[#626c75]">Buat akun</span></div>
            <div><strong className="block text-base font-extrabold text-[#222c35]">02</strong><span className="text-[#626c75]">Lengkapi data</span></div>
            <div><strong className="block text-base font-extrabold text-[#222c35]">03</strong><span className="text-[#626c75]">Masuk portal</span></div>
          </div>
          <button className="group inline-flex min-h-10 w-fit items-center gap-2 rounded-full bg-[#16466b] px-4 text-xs font-bold text-white transition hover:bg-[#103b5b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f7dab] focus-visible:ring-offset-2" onClick={onStart} type="button">
            Buat akun <ArrowRight className="transition-transform group-hover:translate-x-1" size={14} />
          </button>
        </div>
        <div className="mx-auto flex w-fit rounded-xl border border-[#dfe3e7] bg-white p-2 shadow-sm md:mx-0">
          <QRCodeSVG aria-label="Kode QR untuk membuka alur akun dan data peserta" value={formUrl} size={136} bgColor="#ffffff" fgColor="#222c35" level="H" includeMargin />
        </div>
      </div>
    </aside>
  )
}
