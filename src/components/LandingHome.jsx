import { AnimatePresence, motion, useInView } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Building2, CalendarDays, ImageOff, Users } from 'lucide-react'
import { QrPanel } from './QrPanel'

const internshipRules = [
  { title: 'Kehadiran dan kedisiplinan', content: 'Peserta magang wajib hadir sesuai jadwal dan mengikuti ketentuan waktu kerja yang berlaku di lingkungan unit kerja.' },
  { title: 'Identitas peserta', content: 'Peserta wajib menggunakan ID Card selama berada di lingkungan kerja apabila diwajibkan oleh pihak perusahaan.' },
  { title: 'Sopan santun dan etika', content: 'Peserta wajib menjaga sikap, sopan santun, komunikasi, dan etika selama berada di lingkungan kerja.' },
  { title: 'Pakaian', content: 'Peserta wajib menggunakan pakaian yang rapi, sopan, dan sesuai dengan ketentuan yang berlaku di lingkungan kerja.' },
  { title: 'Menjaga fasilitas', content: 'Peserta wajib menjaga fasilitas, perangkat, dokumen, dan lingkungan kerja yang digunakan selama kegiatan magang.' },
  { title: 'Kerahasiaan informasi', content: 'Peserta wajib menjaga kerahasiaan informasi, dokumen, data perusahaan, dan informasi internal yang diperoleh selama kegiatan magang.' },
  { title: 'Penggunaan perangkat dan sistem', content: 'Peserta hanya menggunakan perangkat, akun, jaringan, dan sistem perusahaan sesuai dengan izin dan kebutuhan pekerjaan.' },
  { title: 'Komunikasi dengan pembimbing', content: 'Peserta wajib mengikuti arahan pembimbing atau penanggung jawab selama menjalankan kegiatan magang.' },
  { title: 'Dokumentasi dan publikasi', content: 'Peserta tidak diperbolehkan menyebarkan dokumen, informasi internal, foto area kerja, atau informasi perusahaan tanpa izin.' },
  { title: 'Selesai masa magang', content: 'Peserta wajib menyelesaikan kegiatan sesuai dengan periode magang yang telah ditentukan dan mengikuti prosedur penyelesaian yang berlaku.' },
]

const revealVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
}

function Reveal({ children, className = '', id }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, amount: 0.18 })

  return <motion.div animate={isInView ? 'visible' : 'hidden'} className={className} id={id} initial="hidden" ref={ref} variants={revealVariants}>{children}</motion.div>
}

function CountUp({ value }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, amount: 0.6 })
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!isInView) return undefined
    const duration = 700
    const startTime = performance.now()
    let frameId
    const animate = (currentTime) => {
      const progress = Math.min((currentTime - startTime) / duration, 1)
      setCount(Math.round(value * progress))
      if (progress < 1) frameId = requestAnimationFrame(animate)
    }
    frameId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frameId)
  }, [isInView, value])

  return <span ref={ref}>{count}</span>
}

function DataEmptyState({ label }) {
  return <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-[#d2d8dd] bg-[#f9fbfc] px-5 text-center"><ImageOff className="text-[#aaafb3]" size={20} /><p className="mt-2 text-sm text-[#626c75]">Belum ada {label} tersimpan.</p></div>
}

function ProcessSteps({ className = '' }) {
  return (
    <div className={`grid max-w-md grid-cols-3 gap-4 border-t border-[#d8dfe4] pt-4 text-sm ${className}`}>
      <div><strong className="block text-lg font-bold text-[#222c35]">01</strong><span className="text-[#697985]">Scan QR</span></div>
      <div><strong className="block text-lg font-bold text-[#222c35]">02</strong><span className="text-[#697985]">Isi data</span></div>
      <div><strong className="block text-lg font-bold text-[#222c35]">03</strong><span className="text-[#697985]">Tersimpan</span></div>
    </div>
  )
}

function formatPeriod(startDate, endDate) {
  if (!startDate && !endDate) return 'Periode belum diisi'

  const formatDate = (value) => {
    if (!value) return '-'
    const date = new Date(`${value}T12:00:00`)
    if (Number.isNaN(date.getTime())) return value
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  return `${formatDate(startDate)} - ${formatDate(endDate)}`
}

export function LandingHome({ participants, onStart }) {
  const [openRule, setOpenRule] = useState(0)
  const divisions = [...new Set(participants.map((participant) => participant.division).filter(Boolean))]
  const institutions = [...new Set(participants.map((participant) => participant.institution).filter(Boolean))]
  const periods = [...new Set(participants.filter((participant) => participant.startDate && participant.endDate).map((participant) => `${participant.startDate} - ${participant.endDate}`))]
  const stats = [
    { label: 'Peserta magang', value: participants.length, icon: Users },
    { label: 'Divisi', value: divisions.length, icon: BriefcaseBusiness },
    { label: 'Periode', value: periods.length, icon: CalendarDays },
    { label: 'Institusi', value: institutions.length, icon: Building2 },
  ]

  return (
    <>
      <section className="w-full bg-[#f4f6f7]">
        <div className="mx-auto grid w-full max-w-7xl gap-0 px-4 pb-12 pt-7 sm:px-8 sm:pb-16 sm:pt-9 lg:px-10 lg:pt-10">
          <div className="relative isolate grid gap-0 lg:min-h-[600px] lg:overflow-hidden lg:rounded-[2rem] lg:border lg:border-white/60 lg:bg-[#e5edf2] lg:shadow-[0_24px_64px_rgba(21,48,70,0.12)] xl:min-h-[640px]">
            <div className="order-2 relative aspect-[3/2] overflow-hidden rounded-[1.5rem] border border-white/70 bg-[#dce5eb] shadow-[0_18px_44px_rgba(21,48,70,0.12)] sm:rounded-[1.75rem] lg:absolute lg:inset-0 lg:order-none lg:aspect-auto lg:rounded-none lg:border-0 lg:shadow-none">
              <img alt="" aria-hidden="true" className="h-full w-full object-cover lg:object-[center_54%]" fetchPriority="high" height={768} loading="eager" src="/pelindo-port-background.webp" width={1152} />
              <div aria-hidden="true" className="absolute inset-0 lg:bg-gradient-to-r lg:from-[#f4f6f7]/95 lg:via-[#f4f6f7]/78 lg:via-45% lg:to-transparent" />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#102f47]/20 to-transparent lg:hidden" />
            </div>

            <div className="order-1 relative z-10 pb-7 lg:absolute lg:left-10 lg:top-12 lg:order-none lg:max-w-[54%] lg:pb-0 xl:left-14 xl:top-16">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#315e8b]">Langkah pertama kamu</p>
            <motion.h1 animate={{ opacity: 1, y: 0 }} className="mt-4 max-w-[13ch] text-[clamp(2.5rem,5.2vw,4.25rem)] font-extrabold leading-[1.04] tracking-[-0.055em] text-[#1f2830]" initial={{ opacity: 0, y: 18 }} transition={{ duration: 0.55 }}>
              Selamat datang di <span className="text-[#315e8b]">Pelindo.</span>
            </motion.h1>
            <motion.p animate={{ opacity: 1, y: 0 }} className="mt-4 max-w-md text-base leading-7 text-[#435b6e] sm:text-lg sm:leading-8" initial={{ opacity: 0, y: 14 }} transition={{ delay: 0.12, duration: 0.5 }}>
              Lengkapi data diri kamu untuk memulai pengalaman magang yang lebih terarah dan terhubung.
            </motion.p>
            <motion.div animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3" initial={{ opacity: 0, y: 12 }} transition={{ delay: 0.22, duration: 0.5 }}>
              <button className="group inline-flex items-center gap-3 rounded-xl bg-[#16466b] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(16,54,82,0.14)] transition hover:-translate-y-0.5 hover:bg-[#103b5b]" onClick={onStart} type="button">
                Mulai pendataan <ArrowRight className="transition-transform group-hover:translate-x-1" size={17} />
              </button>
              <span className="text-sm font-medium text-[#697985]">Hanya perlu 2 menit</span>
            </motion.div>
            </div>

            <div className="order-3 relative z-10 mx-auto -mt-6 w-full max-w-[280px] sm:max-w-[300px] lg:absolute lg:right-8 lg:top-10 lg:order-none lg:mt-0 lg:w-[min(300px,31%)] lg:max-w-none xl:right-12 xl:top-12">
              <QrPanel />
            </div>
            <ProcessSteps className="order-4 mx-2 mt-7 grid sm:mx-8 lg:absolute lg:bottom-7 lg:left-10 lg:order-none lg:mx-0 lg:mt-0 lg:rounded-xl lg:bg-white/80 lg:px-4 lg:pb-4 lg:backdrop-blur-lg xl:left-14" />
          </div>
        </div>
      </section>

      <Reveal className="mx-auto w-full max-w-7xl px-6 pb-10 lg:px-10" id="peserta-terdata">
        <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#2f5a84]">Peserta magang</p><h2 className="text-3xl font-extrabold tracking-[-0.05em] text-[#1f2830] sm:text-4xl">Peserta yang sudah terdata</h2></div>{participants.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{participants.slice(0, 6).map((participant) => <motion.div className="rounded-2xl border border-[#dbdfe3] bg-white p-5 shadow-[0_12px_30px_rgba(36,51,45,0.04)]" key={participant.id} whileHover={{ y: -4 }}><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#cedff0] font-extrabold text-[#305880]">{participant.name.charAt(0).toUpperCase()}</span><div><h3 className="font-extrabold text-[#303e4c]">{participant.name}</h3><p className="text-xs text-[#838a91]">{participant.institution || 'Institusi belum diisi'}</p></div></div><p className="mt-5 text-sm text-[#556e86]">{participant.major || 'Program studi belum diisi'}</p><p className="mt-1 text-xs font-bold text-[#2f5a84]">{participant.division || 'Divisi belum diisi'}</p><p className="mt-3 border-t border-[#eceef0] pt-3 text-xs font-semibold text-[#838a91]"><span className="font-bold uppercase tracking-[0.1em] text-[#9aa0a6]">Periode:</span> {formatPeriod(participant.startDate, participant.endDate)}</p></motion.div>)}</div> : <DataEmptyState label="peserta" />}
      </Reveal>

      <Reveal className="mx-auto w-full max-w-7xl px-6 pb-20 lg:px-10" id="statistik">
        <div className="mb-7 flex items-end justify-between gap-5"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#2f5a84]">Data saat ini</p><h2 className="text-3xl font-extrabold tracking-[-0.05em] text-[#1f2830] sm:text-4xl">Ringkasan pendataan</h2></div><span className="text-xs font-semibold text-[#626c75]">Terhubung dengan data peserta</span></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(({ label, value, icon: Icon }) => <motion.div className="rounded-2xl border border-[#dbdfe3] bg-white p-5 shadow-[0_12px_30px_rgba(36,51,45,0.04)]" key={label} whileHover={{ y: -4, boxShadow: '0 18px 32px rgba(36,51,45,0.09)' }}><div className="mb-8 flex items-center justify-between"><span className="text-sm font-bold text-[#556d84]">{label}</span><Icon className="text-[#2f5a84]" size={20} /></div><strong className="block text-4xl font-extrabold tracking-[-0.05em] text-[#222c35]"><CountUp value={value} /></strong></motion.div>)}</div>
      </Reveal>

      <Reveal className="mx-auto w-full max-w-7xl px-6 pb-20 lg:px-10" id="informasi">
        <section className="grid gap-8 rounded-[2rem] border border-[#dbdfe3] bg-[#f9fbfc] p-6 shadow-[0_18px_45px_rgba(36,51,45,0.06)] sm:p-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-12 lg:p-10">
          <div className="flex flex-col justify-between">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#2f5a84]">Informasi peserta</p>
              <h2 className="max-w-sm text-3xl font-extrabold leading-tight tracking-[-0.05em] text-[#1f2830] sm:text-4xl">Informasi &amp; Aturan Magang</h2>
              <p className="mt-4 max-w-sm text-base leading-7 text-[#556e86]">Perhatikan beberapa ketentuan berikut selama mengikuti kegiatan magang.</p>
            </div>
            <div className="mt-8 rounded-2xl border border-[#b0c7de] bg-[#dbe7f3] p-4 text-sm text-[#24425f] lg:mt-12">
              <p className="font-extrabold">Catatan</p>
              <p className="mt-2 leading-6">Ketentuan dapat disesuaikan dengan kebijakan dan arahan yang berlaku di lingkungan PT Pelindo Regional 1 Dumai.</p>
            </div>
          </div>

          <div className="divide-y divide-[#e2e5e9] overflow-hidden rounded-2xl border border-[#dde1e5] bg-white">
            {internshipRules.map((rule, index) => {
              const isOpen = openRule === index

              return (
                <div className="transition-colors hover:bg-[#f8fafc]" key={rule.title}>
                  <button aria-expanded={isOpen} className="flex w-full items-center gap-4 px-4 py-4 text-left sm:px-5" onClick={() => setOpenRule(isOpen ? null : index)} type="button">
                    <span className="w-8 shrink-0 font-mono text-xs font-medium text-[#84919d]">{String(index + 1).padStart(2, '0')}</span>
                    <span className="flex-1 text-sm font-extrabold text-[#303e4c] sm:text-base">{rule.title}</span>
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-lg font-medium leading-none transition-all duration-300 ${isOpen ? 'rotate-0 border-[#5c8ab7] bg-[#d6e4f2] text-[#2d4f70]' : 'border-[#dbdfe3] text-[#2f5a84]'}`}>{isOpen ? '−' : '+'}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
                        <p className="px-4 pb-5 pl-16 text-sm leading-6 text-[#556e86] sm:px-5 sm:pl-[4.75rem]">{rule.content}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </section>
      </Reveal>

    </>
  )
}
