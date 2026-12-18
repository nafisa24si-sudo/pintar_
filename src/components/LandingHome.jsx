import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Building2, CalendarDays, ChevronDown, ImageOff, Users } from 'lucide-react'
import { QrPanel } from './QrPanel'

const heroSlides = ['/pelindo-port-background.webp']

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
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
}

function Reveal({ children, className = '', id }) {
  const ref = useRef(null)
  const reduceMotion = useReducedMotion()
  const isInView = useInView(ref, { once: true, amount: 0.15 })
  const variants = reduceMotion
    ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } }
    : revealVariants

  return <motion.section animate={isInView ? 'visible' : 'hidden'} className={className} id={id} initial="hidden" ref={ref} variants={variants}>{children}</motion.section>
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

  return <span ref={ref}>{count.toLocaleString('id-ID')}</span>
}

function formatPeriod(startDate, endDate) {
  const formatDate = (value) => {
    if (!value) return '-'
    const date = new Date(`${value}T12:00:00`)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
  }
  return `${formatDate(startDate)} – ${formatDate(endDate)}`
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?'
}

function DataEmptyState({ label }) {
  return <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-[#d2d8dd] bg-[#f9fbfc] px-5 text-center"><ImageOff className="text-[#8a969f]" size={20} /><p className="mt-2 text-sm text-[#626c75]">Belum ada {label} tersimpan.</p></div>
}

export function LandingHome({ participants = [], onStart, onPortal, onAttendance }) {
  const heroRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const parallaxY = useTransform(scrollYProgress, (progress) => reduceMotion ? 0 : progress * 90)
  const [openRule, setOpenRule] = useState(0)
  const [heroCycle, setHeroCycle] = useState(0)
  const [divisionFilter, setDivisionFilter] = useState('Semua')
  const activeHeroSlide = heroCycle % heroSlides.length
  const divisions = [...new Set(participants.map((participant) => participant.division).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'))
  const institutions = [...new Set(participants.map((participant) => participant.institution).filter(Boolean))]
  const periods = [...new Set(participants.filter((participant) => participant.startDate && participant.endDate).map((participant) => `${participant.startDate} - ${participant.endDate}`))]
  const periodGroups = participants.reduce((groups, participant) => {
    if (!participant.startDate && !participant.endDate) return groups
    const key = `${participant.startDate || ''} - ${participant.endDate || ''}`
    groups[key] ||= { startDate: participant.startDate, endDate: participant.endDate, participants: [] }
    groups[key].participants.push(participant)
    return groups
  }, {})
  const sortedPeriods = Object.values(periodGroups).sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''))
  const shownParticipants = participants.filter((participant) => divisionFilter === 'Semua' || participant.division === divisionFilter).slice(0, 6)
  const recentParticipants = [...participants].slice(-4).reverse()
  const stats = [
    { label: 'Peserta terdata', value: participants.length, icon: Users },
    { label: 'Bagian & divisi', value: divisions.length, icon: Building2 },
    { label: 'Institusi mitra', value: institutions.length, icon: Building2 },
    { label: 'Periode magang', value: periods.length, icon: CalendarDays },
  ]

  useEffect(() => {
    if (heroSlides.length < 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const slideTimer = window.setInterval(() => setHeroCycle((current) => current + 1), 5000)
    return () => window.clearInterval(slideTimer)
  }, [])

  return (
    <div>
      <section className="relative isolate min-h-screen min-h-[100svh] w-full overflow-hidden bg-[#071c2c]" id="beranda" ref={heroRef}>
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <AnimatePresence initial={false}>
            <motion.img alt="" animate={{ opacity: 1 }} className="absolute inset-x-0 -top-[10%] h-[120%] w-full object-cover object-[center_65%]" exit={{ opacity: 0 }} fetchPriority="high" height={768} initial={{ opacity: 1 }} key={heroCycle} loading="eager" src={heroSlides[activeHeroSlide]} style={{ y: parallaxY, scale: reduceMotion ? 1 : 1.04 }} transition={{ duration: 0.9, ease: 'easeInOut' }} width={1152} />
          </AnimatePresence>
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(90deg, rgba(8, 48, 76, 0.72) 0%, rgba(15, 76, 115, 0.48) 38%, rgba(28, 111, 163, 0.18) 70%, rgba(28, 111, 163, 0.06) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto flex min-h-screen min-h-[100svh] w-full max-w-[1440px] flex-col justify-center px-5 pb-[max(4.75rem,env(safe-area-inset-bottom))] pt-24 sm:px-8 sm:pt-28 lg:px-10 lg:pt-32">
          <header className="max-w-2xl text-left">
            <motion.p animate={{ opacity: 1, y: 0 }} className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-200/90 sm:text-xs" initial={reduceMotion ? false : { opacity: 0, y: 10 }} transition={{ duration: reduceMotion ? 0 : 0.35 }}>
              PELINDO INTERNSHIP &amp; TALENT ADMINISTRATION RESOURCE
            </motion.p>
            <motion.h1 animate={{ opacity: 1, y: 0 }} className="landing-hero-title mt-4 text-balance text-[clamp(2rem,4.6vw,3.85rem)] leading-[1.06] tracking-[-0.025em] text-white [text-shadow:0_2px_16px_rgba(7,28,44,0.35)]" initial={reduceMotion ? false : { opacity: 0, y: 14 }} transition={{ delay: reduceMotion ? 0 : 0.05, duration: reduceMotion ? 0 : 0.42 }}>
              Administrasi magang,<br />lebih mudah dan tertata.
            </motion.h1>
            <motion.p animate={{ opacity: 1, y: 0 }} className="mt-5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base sm:leading-7" initial={reduceMotion ? false : { opacity: 0, y: 10 }} transition={{ delay: reduceMotion ? 0 : 0.1, duration: reduceMotion ? 0 : 0.38 }}>
              Sistem administrasi terpadu untuk pendataan peserta magang, penerbitan ID Card, dan pemantauan kehadiran di Pelindo Regional 1 Dumai.
            </motion.p>
            <motion.div animate={{ opacity: 1, y: 0 }} className="mt-7 flex flex-wrap items-center gap-3.5" initial={reduceMotion ? false : { opacity: 0, y: 10 }} transition={{ delay: reduceMotion ? 0 : 0.15, duration: reduceMotion ? 0 : 0.38 }}>
              <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[#0f3654] shadow-[0_8px_24px_rgba(7,28,44,0.28)] transition hover:bg-sky-50" onClick={onPortal} type="button">
                Portal Peserta <ArrowRight size={16} />
              </button>
              <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20" onClick={onStart} type="button">
                Buat Akun Peserta
              </button>
            </motion.div>
          </header>
          <a className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80 transition hover:text-white sm:bottom-7 sm:left-8 lg:left-10" href="#akses-cepat">
            <span>Gulir untuk melihat informasi peserta</span>
            <ChevronDown size={14} />
          </a>
        </div>
      </section>

      <Reveal className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-12 sm:px-8 sm:py-16 lg:px-10" id="akses-cepat">
        <div className="mx-auto grid w-full max-w-5xl gap-3 sm:gap-4 md:grid-cols-[0.82fr_1.18fr] md:items-stretch">
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/45 bg-white/82 p-5 shadow-[0_12px_34px_rgba(4,21,34,0.16)] backdrop-blur-lg sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#315e8b]">Peserta terdata</p>
                  <span className="text-xs font-semibold text-[#526779]">Data aktual</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#222c35]">{participants.length.toLocaleString('id-ID')} <span className="text-base font-semibold tracking-normal text-[#526779]">peserta</span></p>
              </div>
              <div className="flex items-center gap-2.5">
                {recentParticipants.length ? recentParticipants.map((participant) => (
                  participant.photo
                    ? <img alt="" className="h-10 w-10 rounded-full border-2 border-white object-cover shadow-sm" key={participant.id} src={participant.photo} />
                    : <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-[#e8f1ff] text-xs font-extrabold text-[#16466b] shadow-sm" key={participant.id} title={participant.name}>{initials(participant.name)}</span>
                )) : <p className="text-sm text-[#626c75]">Data peserta akan tampil di sini.</p>}
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-[#dfe3e7]/90 pt-4">
                <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#dfe3e7] px-3 text-xs font-bold text-[#16466b] transition hover:bg-[#f3f7fa]" onClick={onPortal} type="button">Portal Peserta <ArrowRight size={14} /></button>
                <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#dfe3e7] px-3 text-xs font-bold text-[#16466b] transition hover:bg-[#f3f7fa]" onClick={onPortal} type="button">ID Card &amp; absensi <ArrowRight size={14} /></button>
              </div>
            </div>
            <QrPanel onStart={onStart} />
        </div>
      </Reveal>

      <Reveal className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pb-12 sm:px-8 lg:px-10" id="statistik">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#315e8b]">Data saat ini</p><h2 className="text-3xl font-extrabold tracking-[-0.05em] text-[#222c35] sm:text-4xl">Ringkasan pendataan</h2></div><span className="text-xs font-semibold text-[#626c75]">Berdasarkan data peserta tersimpan</span></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map(({ label, value, icon: Icon }) => <div className="rounded-xl border border-[#dfe3e7] bg-white p-5" key={label}><div className="mb-7 flex items-center justify-between"><span className="text-sm font-bold text-[#526779]">{label}</span><Icon className="text-[#315e8b]" size={19} /></div><strong className="block text-4xl font-extrabold tracking-[-0.05em] text-[#222c35]"><CountUp value={value} /></strong></div>)}</div>
      </Reveal>

      <Reveal className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pb-12 sm:px-8 lg:px-10" id="peserta-terdata">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#315e8b]">Peserta magang</p><h2 className="text-3xl font-extrabold tracking-[-0.05em] text-[#222c35] sm:text-4xl">Peserta yang sudah terdata</h2></div><div aria-label="Filter bagian" className="flex max-w-full gap-2 overflow-x-auto pb-1">{['Semua', ...divisions].map((division) => <button aria-pressed={divisionFilter === division} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${divisionFilter === division ? 'border-[#16466b] bg-[#16466b] text-white' : 'border-[#dfe3e7] bg-white text-[#526779] hover:border-[#b4c7d7]'}`} key={division} onClick={() => setDivisionFilter(division)} type="button">{division}</button>)}</div></div>
        {shownParticipants.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shownParticipants.map((participant) => <article className="rounded-2xl border border-[#dfe3e7] bg-white p-5" key={participant.id}><div className="flex items-center gap-3">{participant.photo ? <img alt={`Foto ${participant.name}`} className="h-11 w-11 rounded-full border border-[#dfe3e7] object-cover" loading="lazy" src={participant.photo} /> : <span className="grid h-11 w-11 place-items-center rounded-full bg-[#e8f1ff] text-sm font-extrabold text-[#16466b]">{initials(participant.name)}</span>}<div className="min-w-0"><h3 className="truncate font-extrabold text-[#222c35]">{participant.name}</h3><p className="truncate text-xs text-[#626c75]">{participant.institution || 'Institusi belum diisi'}</p></div></div><p className="mt-5 text-sm text-[#526779]">{participant.major || 'Program studi belum diisi'}</p><p className="mt-1 text-xs font-bold text-[#315e8b]">{participant.division || 'Bagian belum diisi'}</p><p className="mt-3 border-t border-[#eceef0] pt-3 text-xs font-semibold text-[#626c75]">{formatPeriod(participant.startDate, participant.endDate)}</p></article>)}</div> : <DataEmptyState label="peserta" />}
      </Reveal>

      <Reveal className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pb-12 sm:px-8 lg:px-10" id="periode">
        <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#315e8b]">Masa magang</p><h2 className="text-3xl font-extrabold tracking-[-0.05em] text-[#222c35] sm:text-4xl">Periode yang tercatat</h2></div>
        {sortedPeriods.length ? <div className="divide-y divide-[#e2e5e9] rounded-2xl border border-[#dfe3e7] bg-white px-5">{sortedPeriods.map((period) => <details className="group py-4" key={`${period.startDate}-${period.endDate}`}><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#303e4c]"><span>{formatPeriod(period.startDate, period.endDate)}</span><span className="text-xs font-semibold text-[#626c75]">{period.participants.length} peserta <span className="pl-2 text-[#315e8b] group-open:hidden">+</span><span className="hidden pl-2 text-[#315e8b] group-open:inline">−</span></span></summary><p className="pt-3 text-sm leading-6 text-[#526779]">{period.participants.map((participant) => participant.name).join(', ')}</p></details>)}</div> : <DataEmptyState label="periode magang" />}
      </Reveal>

      <Reveal className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pb-20 sm:px-8 lg:px-10" id="informasi">
        <div className="grid gap-8 rounded-[2rem] border border-[#dfe3e7] bg-[#f9fbfc] p-6 sm:p-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-12 lg:p-10">
          <div className="flex flex-col justify-between"><div><p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#315e8b]">Informasi peserta</p><h2 className="max-w-sm text-3xl font-extrabold leading-tight tracking-[-0.05em] text-[#222c35] sm:text-4xl">Informasi &amp; Aturan Magang</h2><p className="mt-4 max-w-sm text-base leading-7 text-[#526779]">Perhatikan beberapa ketentuan berikut selama mengikuti kegiatan magang.</p></div><div className="mt-8 rounded-xl border border-[#dfe3e7] bg-white p-4 text-sm text-[#526779] lg:mt-12"><p className="font-extrabold text-[#222c35]">Catatan</p><p className="mt-2 leading-6">Ketentuan dapat disesuaikan dengan kebijakan dan arahan yang berlaku di lingkungan PT Pelindo Regional 1 Dumai.</p></div><div className="mt-4 flex flex-wrap gap-3"><button className="min-h-10 rounded-full bg-[#16466b] px-4 text-xs font-bold text-white transition hover:bg-[#103b5b]" onClick={onPortal} type="button">Portal Peserta</button><button className="min-h-10 rounded-full border border-[#dfe3e7] bg-white px-4 text-xs font-bold text-[#16466b] transition hover:bg-[#f3f7fa]" onClick={onAttendance} type="button">Absensi</button></div></div>
          <div className="divide-y divide-[#e2e5e9] overflow-hidden rounded-2xl border border-[#dfe3e7] bg-white">{internshipRules.map((rule, index) => { const isOpen = openRule === index; return <div className="transition-colors hover:bg-[#f8fafc]" key={rule.title}><button aria-expanded={isOpen} className="flex w-full items-center gap-4 px-4 py-4 text-left sm:px-5" onClick={() => setOpenRule(isOpen ? null : index)} type="button"><span className="w-8 shrink-0 font-mono text-xs text-[#84919d]">{String(index + 1).padStart(2, '0')}</span><span className="flex-1 text-sm font-extrabold text-[#303e4c] sm:text-base">{rule.title}</span><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-lg font-medium leading-none ${isOpen ? 'border-[#b4c7d7] bg-[#e8f1ff] text-[#16466b]' : 'border-[#dfe3e7] text-[#315e8b]'}`}>{isOpen ? '−' : '+'}</span></button><AnimatePresence initial={false}>{isOpen && <motion.div animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}><p className="px-4 pb-5 pl-16 text-sm leading-6 text-[#526779] sm:px-5 sm:pl-[4.75rem]">{rule.content}</p></motion.div>}</AnimatePresence></div> })}</div>
        </div>
      </Reveal>
    </div>
  )
}
