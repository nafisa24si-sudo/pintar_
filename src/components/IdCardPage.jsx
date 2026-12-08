import { QRCodeSVG } from 'qrcode.react'
import { Printer } from 'lucide-react'
import { createAttendanceQrValue } from './attendanceUtils'

export function IdCardFrame({ participant }) {
  const photoSrc = participant.photo || '/placeholder-avatar.png'
  const qrValue = createAttendanceQrValue(participant)
  const internshipYear = participant.startDate
    ? String(participant.startDate).slice(0, 4)
    : '2026'

  return (
    <div className="id-card-face id-card-front aspect-[3/4] w-full max-w-[320px]">
      <div className="relative flex h-full w-full flex-col items-center overflow-hidden rounded-[24px] border border-[#91aeca]/60 bg-[#f5f9ff] px-4 pb-4 pt-3 text-center shadow-[0_18px_38px_rgba(20,53,87,0.22)] print:rounded-none print:border-0 print:shadow-none">
        <div className="absolute inset-x-0 top-0 h-[44%] bg-[linear-gradient(135deg,#0755a0,#0878d4_68%,#26a5e8)]" />
        <div aria-hidden="true" className="absolute -right-10 top-8 h-36 w-36 rotate-45 border-l-[18px] border-white/10" />
        <div aria-hidden="true" className="absolute bottom-0 right-0 h-28 w-28 rounded-tl-[100%] bg-[#dff1ff]" />

        <header className="relative z-10 flex h-9 w-full shrink-0 items-center justify-center">
          <div className="flex h-8 items-center rounded-lg bg-white px-2.5 shadow-sm">
            <img alt="Pelindo Regional 1 Dumai" className="h-7 w-auto object-contain" height={108} src="/pelindo-logo.webp" width={324} />
          </div>
        </header>

        <div className="relative z-10 mt-2 h-[108px] w-[96px] shrink-0 overflow-hidden rounded-[18px] border-[3px] border-white bg-[#0878d4] shadow-[0_5px_14px_rgba(9,47,91,.2)]">
          {photoSrc === '/placeholder-avatar.png'
            ? <div className="relative h-full w-full bg-gradient-to-b from-[#82b5e6] to-[#235e9c]"><div className="absolute left-1/2 top-5 h-10 w-10 -translate-x-1/2 rounded-full bg-white/55" /><div className="absolute bottom-0 left-1/2 h-12 w-[76px] -translate-x-1/2 rounded-t-[38px] bg-white/45" /></div>
            : <img alt={participant.name || 'Pas foto peserta'} className="h-full w-full object-cover object-center" height={108} src={photoSrc} width={96} />}
        </div>

        <h2 className="relative z-10 mt-2 w-full truncate text-[17px] font-extrabold leading-tight text-[#103c70]">{participant.name || 'Nama Peserta'}</h2>
        <p className="relative z-10 mt-1 max-w-full truncate rounded-full bg-[#0874c7] px-4 py-1 text-[10px] font-bold text-white shadow-sm">{participant.division || 'Peserta Magang'}</p>

        <div className="relative z-10 mt-2 flex h-[154px] w-[154px] shrink-0 items-center justify-center rounded-[14px] border border-[#d7e6f4] bg-white p-[5px] shadow-[0_5px_16px_rgba(20,53,87,.12)]">
          {qrValue ? <QRCodeSVG aria-label={`QR absensi ${participant.name || 'peserta'}`} bgColor="#ffffff" className="h-full w-full" fgColor="#102b48" level="M" value={qrValue} /> : <p className="text-[10px] text-[#757c83]">QR tidak tersedia</p>}
        </div>
        <p className="relative z-10 mt-1 text-[7px] font-extrabold uppercase tracking-[0.17em] text-[#50708f]">QR Absensi · {internshipYear}</p>
      </div>
    </div>
  )
}

export function IdCardPage({ participant, onBack, onFinish }) {
  const printIdCard = () => {
    window.print()
  }

  const downloadIdCard = printIdCard

  return (
    <section className="page-shell max-w-4xl">
      <button className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#737a81] transition hover:text-[#222c35] print:hidden" onClick={onBack} type="button">
        Kembali
      </button>

      <div className="mb-6 text-center">
        <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#657585]">ID Card Peserta</p>
        <h1 className="mt-3 text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-[1] tracking-[-0.06em] text-[#1f2830]">Kartu identitas peserta magang</h1>
      </div>

      <div className="flex flex-col items-center justify-center gap-6">
        <style>{idCardPrintStyles}</style>
        <div className="id-card-print-scope grid w-full grid-cols-1 justify-items-center">
          <IdCardFrame participant={participant} />
        </div>

        <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row print:hidden">
          <button className="flex-1 rounded-xl bg-[#222c35] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#303e4c]" onClick={downloadIdCard} type="button"><Printer className="mr-2 inline" size={16} />Cetak / simpan PDF</button>
          <button className="flex-1 rounded-xl border border-[#dde1e5] bg-white px-4 py-3 text-sm font-bold text-[#222c35] transition hover:bg-[#dbe7f3]" onClick={onFinish} type="button">Selesai</button>
        </div>
      </div>
    </section>
  )
}

export const idCardPrintStyles = `
  @media print {
    @page { margin: 8mm; size: portrait; }
    body { background: white !important; }
    body * { visibility: hidden; }
    .id-card-print-scope, .id-card-print-scope * { visibility: visible; }
    .id-card-print-scope {
      position: absolute;
      left: 50%;
      top: 8mm;
      transform: translateX(-50%);
      display: grid !important;
      grid-template-columns: 90mm;
      width: 90mm;
      margin: 0;
    }
    .id-card-face { width: 90mm !important; max-width: none !important; height: 120mm !important; }
    body:has(.id-card-print-scope) #root > main > header,
    body:has(.id-card-print-scope) #root > main > footer,
    body:has(.id-card-print-scope) button { display: none !important; }
    main { background: white !important; }
    section { padding: 0 !important; margin: 0 !important; }
  }
`
