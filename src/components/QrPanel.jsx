import { QRCodeSVG } from 'qrcode.react'

export function QrPanel() {
  const formUrl = `${window.location.origin}/?daftar=magang`

  return (
    <aside className="relative isolate overflow-hidden rounded-[1.4rem] border border-white/55 bg-white/75 shadow-[0_14px_34px_rgba(14,42,62,0.12),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-2xl backdrop-saturate-150 lg:border-white/55 lg:bg-white/72 xl:rounded-[1.5rem] xl:bg-white/65">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/65" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/20 via-white/5 to-transparent" />
      <div className="relative z-10 p-4 sm:p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#315e8b]">Administrasi peserta magang</p>
        <h2 className="mt-2 text-xl font-bold leading-tight tracking-[-0.035em] text-[#1f2830]">Scan QR untuk pendataan</h2>
        <p className="mt-1 text-sm leading-5 text-[#526779]">Buka formulir peserta langsung dari ponsel.</p>
        <div className="mx-auto mt-4 flex w-fit rounded-xl border border-white/80 bg-white/95 p-2 shadow-[0_8px_24px_rgba(24,49,67,0.12)]">
          <QRCodeSVG aria-label="Kode QR untuk membuka form pendataan peserta" value={formUrl} size={144} bgColor="#ffffff" fgColor="#222c35" level="H" includeMargin />
        </div>
        <p className="mx-auto mt-3 max-w-xs text-center text-xs leading-5 text-[#46596b]">Arahkan kamera ponsel ke kode ini untuk membuka form.</p>
      </div>
    </aside>
  )
}
