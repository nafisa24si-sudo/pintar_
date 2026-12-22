import { useEffect, useState } from 'react'
import { ArrowLeft, Check, LoaderCircle, Printer, Save } from 'lucide-react'
import { formatCertificateDate, isCertificateAvailable } from './certificateUtils'

export function CertificatePage({ participant, onBack, autoPrint = false, institutionLogo, signerName: initialSignerName = '', signerTitle: initialSignerTitle = '', editable = false, onSave }) {
  const makeInitialDesign = () => ({
    title: 'SERTIFIKAT',
    subtitle: 'PENGHARGAAN KERJA PRAKTIK',
    certificateNumber: participant?.certificateNumber || participant?.certificate_number || 'Nomor sertifikat belum tersedia',
    recipientLabel: 'Diberikan kepada',
    bodyText: `Sebagai bentuk apresiasi atas keberhasilan dalam melaksanakan Kerja Praktik, dari tanggal ${formatCertificateDate(participant?.startDate)} sampai dengan ${formatCertificateDate(participant?.endDate)}, di bagian ${participant?.division || '-'} PT. Pelabuhan Indonesia (Persero) Regional 1 Dumai, dengan sangat baik.`,
    detailsText: `${participant?.institution || '-'}${participant?.major ? ` · ${participant.major}` : ''}`,
    officeText: 'PT Pelabuhan Indonesia (Persero)\nRegional 1 Dumai',
    supervisorName: participant?.supervisorName || initialSignerName,
    supervisorTitle: participant?.supervisorTitle || initialSignerTitle,
    primaryColor: '#173b50',
    accentColor: '#b79a5b',
    textColor: '#344c5b',
    paperColor: '#fffefa',
    fontFamily: 'Georgia',
    titleSize: 46,
    nameSize: 38,
    bodySize: 16,
    institutionLogo: institutionLogo || participant?.institutionLogo || participant?.institution_logo || '',
    companyLogo: '',
    backgroundImage: '',
    backgroundOpacity: 8,
  })
  const [design, setDesign] = useState(() => ({ ...makeInitialDesign(), ...(participant?.certificateDesign || {}) }))
  const [saveState, setSaveState] = useState('')
  const [saving, setSaving] = useState(false)
  const available = isCertificateAvailable(participant)

  useEffect(() => {
    setDesign({ ...makeInitialDesign(), ...(participant?.certificateDesign || {}) })
    setSaveState('')
  }, [participant?.id, participant?.certificateDesign, initialSignerName, initialSignerTitle, institutionLogo])

  const saveDesign = async () => {
    if (!onSave || saving) return
    setSaving(true)
    setSaveState('')
    try {
      await onSave({
        ...participant,
        supervisorName: design.supervisorName.trim(),
        supervisorTitle: design.supervisorTitle.trim(),
        certificateDesign: { ...design, supervisorName: design.supervisorName.trim(), supervisorTitle: design.supervisorTitle.trim() },
      })
      setSaveState('Perubahan sertifikat tersimpan.')
    } catch (error) {
      setSaveState(error instanceof Error ? error.message : 'Nama pembimbing gagal disimpan.')
    } finally {
      setSaving(false)
    }
  }

  const updateDesign = (key, value) => {
    setDesign((current) => ({ ...current, [key]: value }))
    setSaveState('')
  }

  const readImage = (key) => (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSaveState('Gunakan gambar JPG, PNG, atau WebP.')
      event.target.value = ''
      return
    }
    if (file.size > 1_500_000) {
      setSaveState('Ukuran tiap gambar maksimal 1,5 MB.')
      event.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => updateDesign(key, String(reader.result || ''))
    reader.onerror = () => setSaveState('Gambar gagal dibaca.')
    reader.readAsDataURL(file)
  }

  const textField = (key, label, options = {}) => (
    <label className={`block text-sm font-bold text-[#304a5c] ${options.className || ''}`} key={key}>
      {label}
      {options.multiline ? (
        <textarea className="mt-1.5 min-h-20 w-full rounded-lg border border-[#d5dfe5] bg-[#fbfcfd] px-3 py-2.5 text-sm font-medium leading-5 outline-none focus:border-[#397b9b] focus:ring-2 focus:ring-[#397b9b]/15" maxLength={options.maxLength || 1200} onChange={(event) => updateDesign(key, event.target.value)} rows={options.rows || 3} value={design[key]} />
      ) : (
        <input className="mt-1.5 min-h-10 w-full rounded-lg border border-[#d5dfe5] bg-[#fbfcfd] px-3 text-sm font-medium outline-none focus:border-[#397b9b] focus:ring-2 focus:ring-[#397b9b]/15" maxLength={options.maxLength || 255} onChange={(event) => updateDesign(key, event.target.value)} value={design[key]} />
      )}
    </label>
  )

  useEffect(() => {
    if (autoPrint && available) window.requestAnimationFrame(() => window.print())
  }, [autoPrint, available])

  return (
    <section className="page-shell max-w-6xl">
      <style>{certificatePrintStyles}</style>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center print:hidden">
        <button className="inline-flex items-center gap-2 text-sm font-bold text-[#556d84] hover:text-[#222c35]" onClick={onBack} type="button"><ArrowLeft size={16} /> Kembali</button>
        {available && <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#222c35] px-4 py-3 text-sm font-bold text-white hover:bg-[#303e4c]" onClick={() => window.print()} type="button"><Printer size={17} /> Cetak / Unduh PDF</button>}
      </div>

      {editable && (
        <section aria-label="Editor sertifikat" className="certificate-editor mb-6 rounded-xl border border-[#d8e1e6] bg-white p-4 sm:p-5 print:hidden">
          <div className="mb-4 flex flex-col gap-3 border-b border-[#e8edf0] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="text-lg font-extrabold text-[#203e52]">Editor Sertifikat</h2><p className="mt-1 text-sm text-[#687b87]">Ubah isi dan gaya, lalu lihat hasilnya langsung pada pratinjau.</p></div>
            <button className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#174766] px-4 text-sm font-bold text-white transition hover:bg-[#10364e] disabled:cursor-wait disabled:opacity-60" disabled={saving} onClick={saveDesign} type="button">{saving ? <LoaderCircle className="animate-spin" size={16} /> : saveState === 'Perubahan sertifikat tersimpan.' ? <Check size={16} /> : <Save size={16} />}{saving ? 'Menyimpan…' : 'Simpan desain'}</button>
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-5">
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#6a7f8d]">Teks sertifikat</legend>
                {textField('title', 'Judul')}
                {textField('subtitle', 'Subjudul')}
                {textField('certificateNumber', 'Nomor sertifikat')}
                {textField('recipientLabel', 'Label penerima')}
                {textField('supervisorName', 'Nama pembimbing')}
                {textField('supervisorTitle', 'Jabatan pembimbing')}
                {textField('bodyText', 'Isi sertifikat', { multiline: true, className: 'sm:col-span-2' })}
                {textField('detailsText', 'Institusi / program studi')}
                {textField('officeText', 'Nama kantor penandatangan', { multiline: true })}
              </fieldset>
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#6a7f8d]">Warna dan huruf</legend>
                {[
                  ['primaryColor', 'Warna utama'],
                  ['accentColor', 'Warna aksen'],
                  ['textColor', 'Warna isi'],
                  ['paperColor', 'Warna kertas'],
                ].map(([key, label]) => <label className="flex min-h-10 items-center justify-between gap-3 rounded-lg border border-[#e3e9ed] px-3 text-sm font-bold text-[#304a5c]" key={key}>{label}<input aria-label={label} className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent p-0" onChange={(event) => updateDesign(key, event.target.value)} type="color" value={design[key]} /></label>)}
                <label className="block text-sm font-bold text-[#304a5c]">Jenis huruf<select className="mt-1.5 min-h-10 w-full rounded-lg border border-[#d5dfe5] bg-[#fbfcfd] px-3 text-sm font-medium" onChange={(event) => updateDesign('fontFamily', event.target.value)} value={design.fontFamily}>{['Georgia', 'Arial', 'Times New Roman', 'Verdana'].map((font) => <option key={font} value={font}>{font}</option>)}</select></label>
                {[
                  ['titleSize', 'Ukuran judul', 28, 60],
                  ['nameSize', 'Ukuran nama peserta', 22, 52],
                  ['bodySize', 'Ukuran isi', 12, 24],
                ].map(([key, label, min, max]) => <label className="block text-sm font-bold text-[#304a5c]" key={key}>{label}<div className="mt-1.5 flex items-center gap-3"><input className="w-full accent-[#17576a]" max={max} min={min} onChange={(event) => updateDesign(key, Number(event.target.value))} type="range" value={design[key]} /><span className="w-10 text-right text-xs tabular-nums text-[#667984]">{design[key]}px</span></div></label>)}
              </fieldset>
            </div>
            <div className="space-y-4">
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#6a7f8d]">Gambar dan logo</legend>
                {[
                  ['institutionLogo', 'Logo institusi'],
                  ['companyLogo', 'Logo perusahaan'],
                  ['backgroundImage', 'Gambar latar'],
                ].map(([key, label]) => <label className="block rounded-lg border border-[#e3e9ed] p-3 text-sm font-bold text-[#304a5c]" key={key}>{label}<input accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full text-xs font-medium text-[#657984] file:mr-2 file:rounded-md file:border-0 file:bg-[#edf3f6] file:px-3 file:py-2 file:font-bold file:text-[#31566e]" onChange={readImage(key)} type="file" /><span className="mt-1 block text-[11px] font-medium text-[#81909a]">JPG, PNG, WebP · maks. 1,5 MB</span>{design[key] && <button className="mt-2 text-xs font-bold text-[#9a4c43]" onClick={(event) => { event.preventDefault(); updateDesign(key, key === 'companyLogo' ? '/pelindo-logo.webp' : '') }} type="button">Hapus / pulihkan logo</button>}</label>)}
                <label className="block text-sm font-bold text-[#304a5c]">Kekuatan gambar latar<div className="mt-2 flex items-center gap-3"><input className="w-full accent-[#17576a]" max="24" min="0" onChange={(event) => updateDesign('backgroundOpacity', Number(event.target.value))} type="range" value={design.backgroundOpacity} /><span className="w-10 text-right text-xs tabular-nums text-[#667984]">{design.backgroundOpacity}%</span></div></label>
              </fieldset>
              {saveState && <p className={`text-sm font-semibold ${saveState.includes('tersimpan') ? 'text-[#386a54]' : 'text-[#a3443a]'}`} role="status">{saveState}</p>}
            </div>
          </div>
        </section>
      )}

      {!available ? (
        <div className="rounded-xl border border-[#dde1e5] bg-white p-8 text-center">
          <h1 className="text-xl font-extrabold text-[#222c35]">Sertifikat belum tersedia</h1>
          <p className="mt-2 text-sm text-[#757c83]">Sertifikat belum tersedia karena periode magang masih berlangsung.</p>
        </div>
      ) : (
        <>
          <p className="mb-4 rounded-lg border border-[#d8e1e6] bg-[#f7fafb] px-4 py-3 text-sm leading-6 text-[#536b79] print:hidden">
            Periksa nama, periode, dan informasi pembimbing sebelum mencetak sertifikat.
          </p>
          <div className="overflow-x-auto pb-2">
            <article className="certificate-print-scope relative mx-auto aspect-[1.414/1] w-full min-w-[760px] max-w-[1120px] overflow-hidden border border-[#d7e0e4] shadow-[0_10px_26px_rgba(25,48,65,0.1)] print:min-w-0 print:shadow-none" style={{ backgroundColor: design.paperColor, color: design.textColor, fontFamily: `${design.fontFamily}, serif` }}>
              {design.backgroundImage && <img alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" src={design.backgroundImage} style={{ opacity: Number(design.backgroundOpacity) / 100 }} />}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[9px]" style={{ backgroundColor: design.primaryColor }} />
              <div className="pointer-events-none absolute inset-[15px] border" style={{ borderColor: design.accentColor }} />
              <div className="pointer-events-none absolute inset-x-[7%] top-[25%] h-px bg-[#d8e1e4]" />

              <header className="absolute inset-x-[7%] top-[6%] z-[1] grid grid-cols-[1fr_1.8fr_1fr] items-start gap-5 bg-transparent text-center">
                <div className="flex h-24 items-start justify-start pt-1">
                  {design.institutionLogo ? <img alt={`Logo ${participant.institution || 'institusi peserta'}`} className="max-h-24 max-w-28 object-contain" height={96} src={design.institutionLogo} style={{ objectPosition: 'left top' }} width={112} /> : <span className="max-w-28 text-left text-xs text-[#757c83]">Logo institusi belum tersedia</span>}
                </div>
                <div className="pt-1">
                  <h1 className="font-bold uppercase leading-none tracking-[0.1em]" style={{ color: design.primaryColor, fontSize: `${design.titleSize}px` }}>{design.title}</h1>
                  <p className="mt-3 text-[11px] uppercase tracking-[0.2em]">{design.subtitle}</p>
                  <p className="mt-2 text-[11px]">Nomor: {design.certificateNumber}</p>
                </div>
                <div className="flex h-24 items-start justify-end pt-2">
                  <img alt="Logo perusahaan" className="max-h-20 max-w-48 object-contain" height={108} src={design.companyLogo || '/pelindo-logo.webp'} style={{ objectPosition: 'right top' }} width={324} />
                </div>
              </header>

              <div className="absolute inset-x-[9%] top-[29%] z-[1] text-center">
                <p className="text-[15px] uppercase tracking-[0.12em]">{design.recipientLabel}</p>
                <h2 className="mt-5 font-bold uppercase leading-tight tracking-[0.035em]" style={{ color: design.primaryColor, fontSize: `${design.nameSize}px` }}>{participant.name || '-'}</h2>
                <div className="mx-auto mt-3 h-[2px] w-28" style={{ backgroundColor: design.accentColor }}>
                </div>
                <p className="mx-auto mt-5 max-w-[850px] leading-[1.6]" style={{ color: design.textColor, fontSize: `${design.bodySize}px` }}>{design.bodyText}</p>
                <p className="mt-3 text-[13px] leading-6">{design.detailsText}</p>
              </div>

              <footer className="absolute bottom-[8%] left-1/2 z-[1] w-[340px] -translate-x-1/2 bg-transparent text-center text-[#142b4d]">
                <p className="whitespace-pre-line text-[13px] font-bold uppercase leading-[1.45]">{design.officeText}</p>
                <div className="mt-10 border-t border-[#b9c8ce] pt-2">
                  {design.supervisorName && design.supervisorTitle ? <><p className="text-[13px] font-bold underline underline-offset-2">{design.supervisorName}</p><p className="text-[11px] uppercase tracking-[0.06em]">{design.supervisorTitle}</p></> : <p className="text-[11px]">Nama dan jabatan pembimbing belum diisi</p>}
                </div>
              </footer>
            </article>
          </div>
        </>
      )}
    </section>
  )
}

export const certificatePrintStyles = `
  @media print {
    @page { margin: 0; size: A4 landscape; }
    body { background: white !important; }
    body:has(.certificate-print-scope) * { visibility: hidden; }
    body:has(.certificate-print-scope) .certificate-print-scope,
    body:has(.certificate-print-scope) .certificate-print-scope * { visibility: visible; }
    body:has(.certificate-print-scope) .certificate-print-scope { position: absolute; inset: 0; width: 100%; max-width: none; min-height: 0; margin: 0; aspect-ratio: 1.414 / 1; }
    body:has(.certificate-print-scope) header,
    body:has(.certificate-print-scope) button,
    body:has(.certificate-print-scope) .print\\:hidden { display: none !important; }
    body:has(.certificate-print-scope) .certificate-print-scope > header { display: grid !important; }
    body:has(.certificate-print-scope) .certificate-print-scope > footer { display: block !important; }
    main { background: white !important; }
  }
`
