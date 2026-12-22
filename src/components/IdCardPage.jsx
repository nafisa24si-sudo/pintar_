import { QRCodeSVG } from 'qrcode.react'
import { Printer } from 'lucide-react'
import { createAttendanceQrValue } from './attendanceUtils'

function DanantaraBrand() {
  return (
    <div aria-label="Danantara Indonesia" className="id-card-danantara">
      <span className="id-card-danantara-mark">
        <img alt="" height={724} src="/danantara-logo.webp" width={2172} />
      </span>
      <span className="id-card-danantara-name">DANANTARA<br />INDONESIA</span>
    </div>
  )
}

export function IdCardFrame({ participant }) {
  const photoSrc = participant.photo || '/placeholder-avatar.png'
  const qrValue = createAttendanceQrValue(participant)
  const internshipYear = participant.startDate
    ? String(participant.startDate).slice(0, 4)
    : String(new Date().getFullYear())

  return (
    <div className="id-card-face id-card-front">
      <article aria-label={`ID Card ${participant.name || 'peserta magang'}`} className="id-card-surface">
        <svg aria-hidden="true" className="id-card-brand-panel" preserveAspectRatio="none" viewBox="0 0 340 80">
          <path d="M0 0h340v0c-31 0-40 8-50 23l-18 30c-8 14-20 22-39 22H107c-19 0-31-8-39-22L50 23C40 8 31 0 0 0Z" fill="#fff" />
          <path d="M54 24l18 30c8 14 20 22 39 22h122c19 0 31-8 39-22l18-30" fill="none" stroke="#72d9ff" strokeOpacity=".58" strokeWidth="1.2" />
        </svg>
        <header className="id-card-brand-row">
          <DanantaraBrand />
          <span aria-hidden="true" className="id-card-brand-divider" />
          <img alt="Pelindo Regional 1 Dumai" className="id-card-pelindo-logo" height={108} src="/pelindo-logo.webp" width={324} />
        </header>

        <section aria-label="Foto peserta" className="id-card-portrait-zone">
          <svg aria-hidden="true" className="id-card-portrait-waves" preserveAspectRatio="none" viewBox="0 0 340 180">
            <path d="M0 0h340v132c-62 38-119 31-176 25S59 145 0 177z" fill="#fff" />
            <path d="M0 0h340v128c-64 38-120 31-179 25S59 142 0 174z" fill="url(#id-card-wave-fill)" />
            <defs><linearGradient id="id-card-wave-fill" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#003b80" /><stop offset=".58" stopColor="#0065c5" /><stop offset="1" stopColor="#0085db" /></linearGradient></defs>
            <path d="M0 174c59-32 106-27 161-21s116 13 179-25" fill="none" stroke="#39d2ff" strokeOpacity=".9" strokeWidth="1.5" />
            <path d="M0 156c56-20 106-9 161 0s114 12 179-23" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="1" />
            <path d="M-12 28c53 35 98 39 149 24s100-15 153 3 50 16 62 10" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="1" />
          </svg>
          <div className="id-card-photo-frame">
            {photoSrc === '/placeholder-avatar.png'
              ? <div aria-label="Foto belum tersedia" className="id-card-photo-placeholder" role="img"><span /><i /></div>
              : <img alt={`Foto ${participant.name || 'peserta'}`} className="id-card-photo-image" height={110} src={photoSrc} width={100} />}
          </div>
        </section>

        <section className="id-card-identity">
          <span aria-hidden="true" className="id-card-name-accent" />
          <h2>{participant.name || 'Nama Peserta'}</h2>
          <p>{participant.division || 'Peserta Magang'}</p>
        </section>

        <div aria-label={`QR absensi ${participant.name || 'peserta'}`} className="id-card-qr-frame">
          {qrValue
            ? <QRCodeSVG aria-label={`QR absensi ${participant.name || 'peserta'}`} bgColor="#ffffff" className="id-card-qr-code" fgColor="#0a2d55" level="M" marginSize={4} value={qrValue} />
            : <p className="id-card-qr-empty">QR tidak tersedia</p>}
        </div>

        <svg aria-hidden="true" className="id-card-footer-waves" preserveAspectRatio="none" viewBox="0 0 340 48">
          <path d="M0 22c54-15 93 9 153 3s111-26 187-9v32H0z" fill="#007bdf" />
          <path d="M0 31c62-18 109 8 176 2s105-20 164-7v22H0z" fill="#0068c9" />
          <path d="M0 38c64-10 106 7 171 4s107-15 169-5v11H0z" fill="#06356d" />
          <path d="M0 31c54-12 89 8 140 4s97-17 144-7 41 8 56 5" fill="none" stroke="#00b9f2" strokeOpacity=".78" strokeWidth="1.2" />
        </svg>
        <footer className="id-card-footer">
          <span><i />QR ABSENSI <b>·</b> {internshipYear}<i /></span>
        </footer>
      </article>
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

      <div className="mb-6 text-center print:hidden">
        <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#657585]">ID Card Peserta</p>
        <h1 className="mt-3 text-[clamp(1.35rem,3.2vw,2.15rem)] font-extrabold uppercase leading-[1.08] tracking-[-0.045em] text-[#1f2830]">Kartu identitas peserta magang</h1>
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
      grid-template-columns: 85mm;
      width: 85mm;
      margin: 0;
    }
    .id-card-face { width: 85mm !important; max-width: none !important; height: 120mm !important; }
    .id-card-surface { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body:has(.id-card-print-scope) #root > main > header,
    body:has(.id-card-print-scope) #root > main > footer,
    body:has(.id-card-print-scope) button { display: none !important; }
    main { background: white !important; }
    section { padding: 0 !important; margin: 0 !important; }
  }
`
