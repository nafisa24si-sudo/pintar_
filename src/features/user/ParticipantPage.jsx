import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowLeft, Award, CheckCircle2, ClipboardList, Clock3, FileText, IdCard, LogIn, LogOut, UserRound } from 'lucide-react'
import { IdCardPage } from '../../components/IdCardPage'
import { CertificatePage } from '../../components/CertificatePage'
import { AttendanceReminder } from '../../components/AttendanceReminder'
import { formatCertificateDate, isCertificateAvailable, parseLocalDate } from '../../components/certificateUtils'
import {
  formatLocalDate,
  getParticipantDayAttendance,
  getParticipantDayStatus,
  getParticipantIdentifier,
} from '../../components/attendanceUtils'
import { ATTENDANCE_OFFICE } from '../../components/attendanceLocationUtils'
import { changePassword, getAttendanceRecords, getLeaveRequests, submitLeaveRequest as submitLeaveRequestApi } from '../../services/pintarApi'
import { computeParticipantStats, getLatestLeaveRequest, getRecentAttendance } from './participantDashboardUtils'

const fieldClass = 'mt-1.5 w-full rounded-xl border border-[#dce4eb] bg-[#f9fbfc] px-3 py-3 text-base text-[#20354a] outline-none focus:border-[#4f7dab] focus:ring-4 focus:ring-[#659fd8]/20 sm:text-sm'

function formatClock(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '--:-- WIB'
    : `${new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' }).format(date)} WIB`
}

function formatDate(value) {
  const date = new Date(`${value}T12:00:00+07:00`)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(date)
}

function formatCountdown(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':')
}

function getCheckoutTime(schedule) {
  return new Date(`${schedule.date}T${schedule.checkOutTime}:00+07:00`)
}

function statusLabel(status) {
  return ({
    'hadir-tepat-waktu': 'Hadir',
    terlambat: 'Terlambat',
    'belum-absen': 'Belum Absen',
    selesai: 'Selesai',
    'izin-pulang-cepat': 'Izin Pulang Cepat',
    cabut: 'Cabut',
    izin: 'Izin',
    sakit: 'Sakit',
    'tidak-hadir': 'Tidak hadir',
    'non-working-day': 'Hari libur',
  })[status] || status
}

function SectionTitle({ eyebrow, title, description }) {
  return (
    <header className="mb-5">
      {eyebrow && <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#497aa2]">{eyebrow}</p>}
      <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.04em] text-[#183b5b]">{title}</h2>
      {description && <p className="mt-1 text-sm leading-5 text-[#718293]">{description}</p>}
    </header>
  )
}

export function ParticipantPage({ participant, participantId, onLogout }) {
  const [activeTab, setActiveTab] = useState('beranda')
  const [activePanel, setActivePanel] = useState('home')
  const [autoPrintCertificate, setAutoPrintCertificate] = useState(false)
  const [calYear, setCalYear] = useState(() => new Date().getFullYear())
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth())
  const [selectedDay, setSelectedDay] = useState(() => formatLocalDate(new Date()))
  const [records, setRecords] = useState([])
  const [requests, setRequests] = useState([])
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [clock, setClock] = useState(() => new Date())
  const [leaveType, setLeaveType] = useState('izin')
  const [plannedDepartureTime, setPlannedDepartureTime] = useState('15:00')
  const [startDate, setStartDate] = useState(formatLocalDate(new Date()))
  const [endDate, setEndDate] = useState(formatLocalDate(new Date()))
  const [reason, setReason] = useState('')
  const [evidence, setEvidence] = useState('')
  const [feedback, setFeedback] = useState('')
  const [successNotice, setSuccessNotice] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState('')
  const [passwordFeedback, setPasswordFeedback] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)

  const submitPasswordChange = async (event) => {
    event.preventDefault()
    setPasswordFeedback('')
    if (newPassword.length < 8) {
      setPasswordFeedback('Kata sandi minimal 8 karakter.')
      return
    }
    if (newPassword !== newPasswordConfirmation) {
      setPasswordFeedback('Konfirmasi kata sandi tidak sama.')
      return
    }
    setPasswordBusy(true)
    try {
      const result = await changePassword({ currentPassword, password: newPassword, passwordConfirmation: newPasswordConfirmation })
      setPasswordFeedback(result.message)
      setCurrentPassword('')
      setNewPassword('')
      setNewPasswordConfirmation('')
    } catch (error) {
      setPasswordFeedback(error instanceof Error ? error.message : 'Kata sandi gagal diubah.')
    } finally {
      setPasswordBusy(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    const refresh = () => {
      Promise.all([getAttendanceRecords(), getLeaveRequests()]).then(([attendance, leave]) => {
        if (cancelled) return
        setRecords(attendance.records)
        setRequests(leave.requests)
      }).catch(() => {})
    }
    Promise.all([getAttendanceRecords(), getLeaveRequests()]).then(([attendance, leave]) => {
      if (cancelled) return
      setRecords(attendance.records)
      setRequests(leave.requests)
      setDashboardError('')
    }).catch(() => {
      if (!cancelled) {
        setDashboardError('Data dashboard gagal dimuat dari server. Periksa koneksi lalu coba lagi.')
        setAttendanceFeedback({ kind: 'error', text: 'Data absensi atau izin gagal dimuat dari server.' })
      }
    }).finally(() => {
      if (!cancelled) setDashboardLoading(false)
    })
    window.addEventListener('pintar-attendance-updated', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      cancelled = true
      window.removeEventListener('pintar-attendance-updated', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  useEffect(() => {
    let evaluatedDate = formatLocalDate(new Date())
    const intervalId = window.setInterval(() => {
      const now = new Date()
      setClock(now)
      const nextDate = formatLocalDate(now)
      if (nextDate === evaluatedDate) return

      evaluatedDate = nextDate
      getAttendanceRecords()
        .then((attendance) => setRecords(attendance.records))
        .catch(() => setAttendanceFeedback({ kind: 'error', text: 'Status absensi gagal diperbarui dari server.' }))
    }, 1000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (!successNotice) return undefined
    const timeoutId = window.setTimeout(() => setSuccessNotice(''), 4500)
    return () => window.clearTimeout(timeoutId)
  }, [successNotice])

  const identifier = getParticipantIdentifier(participant)
  const myRecords = useMemo(() => records
    .filter((record) => record.participantIdentifier === identifier)
    .sort((left, right) => right.date.localeCompare(left.date)), [records, identifier])
  const myRequests = useMemo(() => requests
    .filter((request) => request.participantIdentifier === identifier)
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt)), [requests, identifier])
  const today = formatLocalDate(clock)
  const todayAttendance = getParticipantDayAttendance(participant, records, clock, clock)
  const todayRecord = todayAttendance.checkIn
  const todayCheckOut = todayAttendance.checkOut
  const todayStatus = getParticipantDayStatus(participant, records, requests, clock, clock)
  const todaySchedule = todayAttendance.schedule
  const todayAttendanceLabel = todayAttendance.finalStatus === 'selesai'
    ? 'Selesai'
    : todayAttendance.finalStatus === 'cabut'
      ? 'Cabut'
      : todayRecord
        ? todayAttendance.checkInStatus === 'on-time' ? 'Hadir' : 'Terlambat'
        : todayStatus === 'terlambat' ? 'Belum Absen' : statusLabel(todayStatus)
  const countType = (type) => myRequests.filter((request) => (request.type || 'izin') === type).length
  const checkInRecords = myRecords.filter((record) => record.type !== 'check-out')
  const attendanceCounts = {
    hadir: new Set(checkInRecords.filter((record) => record.status === 'on-time').map((record) => record.date)).size,
    terlambat: new Set(checkInRecords.filter((record) => record.status !== 'on-time').map((record) => record.date)).size,
    izin: countType('izin'),
    sakit: countType('sakit'),
  }

  // ── Calendar data ─────────────────────────────────────────────────────────
  const dateStatusMap = useMemo(() => {
    const map = {}
    checkInRecords.forEach((record) => {
      map[record.date] = record.status === 'on-time' ? 'hadir' : 'terlambat'
    })
    requests
      .filter((r) => r.participantIdentifier === identifier && r.status === 'approved')
      .forEach((r) => {
        const start = new Date(`${r.date}T12:00:00+07:00`)
        const end = new Date(`${r.endDate || r.date}T12:00:00+07:00`)
        for (const cur = new Date(start); cur <= end; cur.setDate(cur.getDate() + 1)) {
          const key = formatLocalDate(cur)
          if (!map[key]) map[key] = r.type === 'sakit' ? 'sakit' : 'izin'
        }
      })
    return map
  }, [checkInRecords, requests, identifier])

  const calTotalHadir = Object.values(dateStatusMap).filter((s) => s === 'hadir' || s === 'terlambat').length
  const calTotalIzinSakit = Object.values(dateStatusMap).filter((s) => s === 'izin' || s === 'sakit').length
  const calTotalAlfa = useMemo(() => {
    const todayKey = formatLocalDate(clock)
    if (!participant.startDate) return 0
    let count = 0
    const start = new Date(`${participant.startDate}T12:00:00+07:00`)
    const endLimit = new Date(clock)
    endLimit.setHours(23, 59, 59, 999)
    for (const cur = new Date(start); cur <= endLimit; cur.setDate(cur.getDate() + 1)) {
      const dow = cur.getDay()
      if (dow === 0 || dow === 6) continue
      const key = formatLocalDate(cur)
      if (key > todayKey) break
      if (!dateStatusMap[key]) count++
    }
    return count
  }, [dateStatusMap, participant.startDate, clock])

  const calDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate()
  const calFirstDow = new Date(calYear, calMonth, 1).getDay()
  const calTotalCells = Math.ceil((calFirstDow + calDaysInMonth) / 7) * 7
  const calTodayKey = formatLocalDate(clock)
  const calMonthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(calYear, calMonth, 1))

  const calDotColor = { hadir: '#22c55e', terlambat: '#f59e0b', izin: '#3b82f6', sakit: '#f59e0b', alfa: '#ef4444' }

  const calPrevMonth = () => {
    if (calMonth === 0) { setCalYear((y) => y - 1); setCalMonth(11) } else setCalMonth((m) => m - 1)
  }
  const calNextMonth = () => {
    if (calMonth === 11) { setCalYear((y) => y + 1); setCalMonth(0) } else setCalMonth((m) => m + 1)
  }

  const selDayAttendance = getParticipantDayAttendance(
    participant, records, new Date(`${selectedDay}T12:00:00+07:00`), clock,
  )
  const selDayRequest = myRequests.find((r) =>
    r.date <= selectedDay && (r.endDate || r.date) >= selectedDay && r.status === 'approved',
  )
  const certificateAvailable = isCertificateAvailable(participant)
  const certificateNumber = participant.certificateNumber || participant.certificate_number
  const startDateValue = parseLocalDate(participant.startDate)
  const endDateValue = parseLocalDate(participant.endDate)
  const todayDate = new Date()
  todayDate.setHours(0, 0, 0, 0)
  const participantStatus = certificateAvailable
    ? 'Selesai'
    : startDateValue && startDateValue > todayDate
      ? 'Akan dimulai'
      : startDateValue || endDateValue
        ? 'Aktif'
        : 'Status belum tersedia'
  const periodLabel = [participant.startDate, participant.endDate]
    .filter(Boolean)
    .map(formatCertificateDate)
    .filter((value) => value !== '-')
    .join(' – ') || 'Periode belum tersedia'

  const dashboardStats = useMemo(
    () => computeParticipantStats({ participant, records, requests, now: clock }),
    [participant, records, requests, clock],
  )
  const recentAttendance = useMemo(
    () => getRecentAttendance(records, participant, 5),
    [records, participant],
  )
  const latestLeaveRequest = useMemo(
    () => getLatestLeaveRequest(requests, participant),
    [requests, participant],
  )
  const todayFormatted = useMemo(
    () => new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(clock),
    [clock],
  )

  if (!participant?.id || participant.id !== participantId) {
    return (
      <div className="participant-portal participant-portal-shell min-h-screen">
        <section className="participant-portal-denied page-shell max-w-xl">
          <div className="rounded-2xl border border-[#dde1e5] bg-white p-6 text-center">
            <h1 className="text-xl font-extrabold text-[#222c35]">Akses sertifikat ditolak</h1>
            <p className="mt-2 text-sm text-[#757c83]">Data peserta tidak cocok dengan sesi yang sedang digunakan.</p>
          </div>
        </section>
      </div>
    )
  }

  const readEvidence = (event) => {
    const file = event.target.files?.[0]
    setEvidence('')
    if (!file) return
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      setFeedback('Lampiran harus berupa gambar JPG/PNG atau PDF.')
      event.target.value = ''
      return
    }
    if (file.size > 1024 * 1024) {
      setFeedback('Ukuran lampiran maksimal 1 MB untuk penyimpanan browser.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => setEvidence(String(reader.result || ''))
    reader.onerror = () => setFeedback('Lampiran gagal dibaca. Silakan pilih file lain.')
    reader.readAsDataURL(file)
  }

  const submitLeaveRequest = async (event) => {
    event.preventDefault()
    try {
      const { request } = await submitLeaveRequestApi({
        date: leaveType === 'early_leave' ? formatLocalDate(clock) : startDate,
        endDate: leaveType === 'early_leave' ? formatLocalDate(clock) : endDate,
        type: leaveType,
        plannedDepartureTime: leaveType === 'early_leave' ? plannedDepartureTime : undefined,
        reason,
        evidence,
      })
      setRequests((current) => [request, ...current])
      setReason('')
      setEvidence('')
      setFeedback('')
      setSuccessNotice('Pengajuan telah dikirim. Status pengajuan: Menunggu.')
    } catch (error) {
      setFeedback(error?.status === 409
        ? 'Sudah ada pengajuan yang belum ditolak untuk rentang tanggal ini.'
        : `Pengajuan gagal disimpan ke server: ${error.message}`)
      return
    }
  }

  const selectTab = (tab) => {
    setActiveTab(tab)
    setActivePanel({
      'id-card': 'id-card',
      sertifikat: 'certificate',
      profil: 'profile',
      beranda: 'home',
    }[tab])
  }

  const retryDashboardLoad = () => {
    setDashboardLoading(true)
    setDashboardError('')
    Promise.all([getAttendanceRecords(), getLeaveRequests()])
      .then(([attendance, leave]) => {
        setRecords(attendance.records)
        setRequests(leave.requests)
      })
      .catch(() => setDashboardError('Data dashboard masih gagal dimuat. Server mungkin sedang memulai ulang, silakan coba lagi.'))
      .finally(() => setDashboardLoading(false))
  }

  return (
    <div className="participant-portal participant-portal-shell min-h-screen min-h-[100dvh] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      {successNotice && (
        <div className="fixed left-1/2 top-5 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl border border-[#b9ddc7] bg-white/95 px-4 py-3.5 text-[#276344] shadow-[0_16px_40px_rgba(27,65,96,0.18)] backdrop-blur-md" role="status">
          <CheckCircle2 className="mt-0.5 shrink-0" size={20} />
          <div className="min-w-0">
            <p className="text-sm font-extrabold">Pengajuan berhasil dikirim</p>
            <p className="mt-0.5 text-xs leading-5 text-[#527462]">{successNotice}</p>
          </div>
        </div>
      )}
      <header className="participant-portal-topbar sticky top-0 z-20 border-b border-[#dfe3e7] bg-white/75 backdrop-blur-xl">
        <div className="participant-portal-header mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <img alt="Pelindo Regional 1 Dumai" className="h-8 w-auto sm:h-9" height={108} src="/pelindo-logo.webp" width={324} />
          <div className="flex shrink-0 items-center gap-2">
            <AttendanceReminder attendanceRecords={records} compact leaveRequests={requests} participant={participant} />
            <button className="inline-flex items-center gap-2 rounded-full border border-[#dfe3e7] px-3 py-2 text-xs font-bold text-[#435b6e] transition hover:bg-[#f3f4f6] sm:px-4 sm:text-sm" onClick={onLogout} type="button"><LogOut size={15} /> Keluar</button>
          </div>
        </div>
      </header>

      <main className="participant-portal-main mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-4 sm:px-6 sm:py-6 lg:gap-6 lg:px-8">
        {activePanel === 'home' && <section className="participant-portal-welcome -mx-4 w-[calc(100%+2rem)] rounded-b-[30px] bg-[#174da3] px-5 py-6 text-white sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-8 sm:py-7 lg:mx-0 lg:w-full lg:rounded-2xl" id="ringkasan">
          <div className="flex items-center gap-4">
            {participant.photo
              ? <img alt={`Foto ${participant.name || 'peserta'}`} className="h-[76px] w-[76px] shrink-0 rounded-full border-4 border-white/90 object-cover" height={76} src={participant.photo} width={76} />
              : <span aria-hidden="true" className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full bg-white text-[#174da3]"><UserRound size={38} /></span>}
            <div className="min-w-0">
              <p className="text-sm text-white/75 sm:text-base">Selamat datang,</p>
              <h1 className="mt-0.5 break-words text-2xl font-extrabold leading-tight sm:text-3xl">{participant.name || 'Peserta Magang'}</h1>
              <p className="mt-1 truncate text-sm text-white/80">{participant.division || 'Bagian belum tersedia'}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/20 pt-3 text-xs text-white/85">
            <span className="font-bold">{participantStatus === 'Aktif' ? 'Peserta Aktif' : participantStatus}</span>
            {participant.participantCode && <span>Kode: {participant.participantCode}</span>}
            <span>Periode: {periodLabel}</span>
          </div>
        </section>}

        {activePanel === 'home' && (
          <div className="space-y-8">
            <section aria-label="Jam absensi" className="participant-glass-surface grid grid-cols-2 divide-x divide-[#e2e7eb] rounded-[26px] bg-white p-4 shadow-[0_8px_24px_rgba(27,56,82,0.07)] sm:p-5">
              <div className="flex min-w-0 items-center gap-3 pr-3 sm:gap-4 sm:pr-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#e8f5ed] text-[#3d9b61] sm:h-14 sm:w-14"><LogIn size={23} /></span>
                <div className="min-w-0"><p className="text-xs text-[#8794a0] sm:text-sm">Jam Masuk</p><p className="mt-1 truncate text-lg font-extrabold text-[#222c35] sm:text-xl">{todayRecord ? formatClock(todayRecord.scannedAt) : '--:-- WIB'}</p>{todayRecord && <p className="mt-0.5 text-xs font-bold text-[#526779]">{todayAttendance.checkInStatus === 'on-time' ? 'Hadir' : 'Terlambat'}</p>}</div>
              </div>
              <div className="flex min-w-0 items-center justify-end gap-3 pl-3 text-right sm:gap-4 sm:pl-5">
                <div className="min-w-0"><p className="text-xs text-[#8794a0] sm:text-sm">Jam Pulang</p><p className="mt-1 truncate text-lg font-extrabold text-[#222c35] sm:text-xl">{todayCheckOut ? formatClock(todayCheckOut.scannedAt) : '--:-- WIB'}</p>{todayAttendance.finalStatus && <p className="mt-0.5 text-xs font-bold text-[#526779]">{todayAttendance.finalStatus === 'selesai' ? 'Selesai' : todayAttendance.finalStatus === 'cabut' ? 'Cabut' : 'Menunggu'}</p>}</div>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0ef] text-[#d75a51] sm:h-14 sm:w-14"><LogOut size={23} /></span>
              </div>
              <div className="col-span-2 mt-3 flex items-center justify-between gap-3 border-t border-[#edf0f2] pt-3 text-xs">
                <span className="font-semibold text-[#697985]">Status kehadiran hari ini</span>
                <span className="font-extrabold text-[#315e8b]">{todayAttendanceLabel} · {formatDate(today)}</span>
              </div>
              <div className="col-span-2 mt-3 border-t border-[#edf0f2] pt-4">
                {!todaySchedule ? (
                  <p className="rounded-xl bg-[#f5f7f8] px-4 py-3 text-sm font-semibold text-[#596b79]">Hari libur, tidak ada jadwal absensi kerja hari ini.</p>
                ) : !todayRecord ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-[#526779]">Jadwal masuk {todaySchedule.time} WIB · jadwal pulang {todaySchedule.checkOutTime} WIB.</p>
                    <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#174da3] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#103f88]" onClick={() => selectTab('id-card')} type="button">
                      <IdCard size={17} /> Buka QR Absen Masuk
                    </button>
                  </div>
                ) : todayAttendance.finalStatus === 'cabut' ? (
                  <div className="rounded-xl border border-[#f1c8c0] bg-[#fff5f3] px-4 py-3" role="status">
                    <p className="font-extrabold text-[#a74636]">Status akhir: Cabut</p>
                    <p className="mt-1 text-sm leading-5 text-[#8a4030]">Anda tidak melakukan absensi pulang sampai batas waktu yang ditentukan.</p>
                  </div>
                ) : todayAttendance.finalStatus === 'selesai' ? (
                  <div className="rounded-xl border border-[#c7e1d1] bg-[#f1f8f3] px-4 py-3" role="status">
                    <p className="font-extrabold text-[#286344]">Absensi hari ini selesai</p>
                    <p className="mt-1 text-sm text-[#527462]">Check-in {formatClock(todayRecord.scannedAt)} · Check-out {formatClock(todayCheckOut.scannedAt)}.</p>
                  </div>
                ) : todayAttendance.canCheckOut ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-semibold text-[#286344]">Jam pulang telah tiba. Buka ID Card dan tunjukkan QR untuk absensi pulang.</p>
                    <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#286344] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#205336]" onClick={() => selectTab('id-card')} type="button">
                      <IdCard size={17} /> Buka QR Absen Pulang
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#f0dfb8] bg-[#fffaf0] px-4 py-3" role="status">
                    <p className="flex items-center gap-2 font-extrabold text-[#8a641c]"><Clock3 size={17} /> Jam Kerja Belum Selesai</p>
                    <p className="mt-1 text-sm leading-5 text-[#705a2a]">Jam kerja Anda masih berlangsung. Absensi pulang baru dapat dilakukan setelah pukul {todaySchedule.checkOutTime} WIB. Mohon selesaikan jam kerja Anda terlebih dahulu.</p>
                    <p className="mt-2 text-sm font-extrabold tabular-nums text-[#705a2a]">Check-out tersedia dalam {formatCountdown(getCheckoutTime(todaySchedule).getTime() - clock.getTime())}</p>
                  </div>
                )}
                {todaySchedule && <p className="mt-3 text-xs text-[#8794a0]">Absensi memakai GPS kantor dengan radius {ATTENDANCE_OFFICE.radiusMeters} meter.</p>}
              </div>
            </section>

            {dashboardError && (
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#f2c7bd] bg-[#fff1ed] p-4 text-sm text-[#a74636] sm:flex-row sm:items-center" role="alert">
                <p className="font-semibold">{dashboardError}</p>
                <button className="min-h-10 shrink-0 rounded-xl bg-[#a74636] px-4 text-xs font-bold text-white transition hover:bg-[#8d382a]" onClick={retryDashboardLoad} type="button">Coba Lagi</button>
              </div>
            )}

            <section className="rounded-2xl border border-[#dfe3e7] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#497aa2]">Portal Peserta · {todayFormatted}</p>
                  <h1 className="mt-1.5 text-xl font-extrabold tracking-[-0.03em] text-[#183b5b] sm:text-2xl">Selamat datang, {participant?.name || 'Peserta'}!</h1>
                  <p className="mt-1 text-sm text-[#64748b]">Pantau informasi dan aktivitas magang Anda dalam satu halaman.</p>
                </div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d6e4f0] bg-[#eff6ff] px-3.5 py-1.5 text-xs font-bold text-[#16466b]">
                  <span className="h-2 w-2 rounded-full bg-[#22c55e]" /> {dashboardStats.progress.label}
                </span>
              </div>
            </section>

            {dashboardLoading ? (
              <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((item) => (
                  <div className="h-28 animate-pulse rounded-2xl border border-[#dfe3e7] bg-white/80 p-5" key={item} />
                ))}
              </div>
            ) : (
              <section aria-label="Statistik ringkas peserta" className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                {[
                  { label: 'Total Hadir', value: dashboardStats.totalHadir, unit: 'hari', icon: CheckCircle2, tone: 'bg-[#ecfdf5] text-[#047857]' },
                  { label: 'Total Izin', value: dashboardStats.totalIzin, unit: 'pengajuan', icon: FileText, tone: 'bg-[#fff7ed] text-[#c2410c]' },
                  { label: 'Total Sakit', value: dashboardStats.totalSakit, unit: 'pengajuan', icon: Activity, tone: 'bg-[#fef2f2] text-[#b91c1c]' },
                  { label: 'Sisa Masa Magang', value: dashboardStats.remainingDays === null ? '-' : dashboardStats.remainingDays, unit: dashboardStats.remainingDays === null ? 'belum tersedia' : 'hari kalender', icon: Clock3, tone: 'bg-[#eff6ff] text-[#1d4ed8]' },
                ].map(({ label, value, unit, icon: Icon, tone }) => (
                  <div className="rounded-2xl border border-[#dfe3e7] bg-white p-4 shadow-sm sm:p-5" key={label}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#526779]">{label}</span>
                      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}><Icon size={17} /></span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold tracking-[-0.03em] text-[#183b5b] sm:text-3xl">{value}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#718293]">{unit}</p>
                  </div>
                ))}
              </section>
            )}

            <section className="rounded-2xl border border-[#dfe3e7] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#497aa2]">Informasi Magang</p>
                  <h2 className="mt-1 text-lg font-extrabold text-[#183b5b]">PT Pelabuhan Indonesia (Persero) Regional 1 Dumai</h2>
                </div>
                <span className="w-fit rounded-full bg-[#eff4fa] px-3 py-1 text-xs font-bold text-[#16466b]">Progress {dashboardStats.progress.percent}%</span>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-[#f8fafc] p-3">
                  <p className="text-[11px] font-bold uppercase text-[#718293]">Bagian / Divisi</p>
                  <p className="mt-1 font-bold text-[#183b5b]">{participant?.division || '-'}</p>
                </div>
                <div className="rounded-xl bg-[#f8fafc] p-3">
                  <p className="text-[11px] font-bold uppercase text-[#718293]">Institusi</p>
                  <p className="mt-1 font-bold text-[#183b5b]">{participant?.institution || '-'}</p>
                </div>
                <div className="rounded-xl bg-[#f8fafc] p-3">
                  <p className="text-[11px] font-bold uppercase text-[#718293]">Nomor Peserta</p>
                  <p className="mt-1 font-bold text-[#183b5b]">{participant?.participantCode || participant?.id || '-'}</p>
                </div>
                <div className="rounded-xl bg-[#f8fafc] p-3">
                  <p className="text-[11px] font-bold uppercase text-[#718293]">Periode Magang</p>
                  <p className="mt-1 font-bold text-[#183b5b]">{participant?.startDate && participant?.endDate ? `${formatDate(participant.startDate)} – ${formatDate(participant.endDate)}` : '-'}</p>
                </div>
              </div>
              <div className="mt-4">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                  <div className="h-full rounded-full bg-[#16466b] transition-all duration-500" style={{ width: `${dashboardStats.progress.percent}%` }} />
                </div>
                <p className="mt-2 text-xs text-[#64748b]">Progress menunjukkan periode magang yang telah berjalan, bukan persentase kehadiran atau penilaian kinerja.</p>
              </div>
            </section>

            <nav aria-label="Akses cepat peserta" className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-4 sm:gap-4">
              {[
                { label: 'ID Card Digital', icon: IdCard, onClick: () => selectTab('id-card'), tone: 'bg-[#eff6ff] text-[#16466b]' },
                { label: 'Riwayat Kehadiran', icon: ClipboardList, onClick: () => setActivePanel('history'), tone: 'bg-[#ecfdf5] text-[#047857]' },
                { label: 'Ajukan Izin / Sakit', icon: FileText, onClick: () => setActivePanel('leave'), tone: 'bg-[#fff7ed] text-[#c2410c]' },
                { label: 'Profil Saya', icon: UserRound, onClick: () => selectTab('profil'), tone: 'bg-[#f1f5f9] text-[#334155]' },
              ].map(({ label, icon: Icon, onClick, tone }) => (
                <button className="flex min-h-14 items-center gap-3 rounded-2xl border border-[#dfe3e7] bg-white p-3.5 text-left shadow-sm transition hover:border-[#b8ccdd] hover:bg-[#f8fafc]" key={label} onClick={onClick} type="button">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={18} /></span>
                  <span className="text-xs font-extrabold text-[#183b5b] sm:text-sm">{label}</span>
                </button>
              ))}
            </nav>

            <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
              <section className="rounded-2xl border border-[#dfe3e7] bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#497aa2]">Aktivitas</p>
                    <h2 className="mt-0.5 text-lg font-extrabold text-[#183b5b]">Riwayat Kehadiran Terbaru</h2>
                  </div>
                  <button className="min-h-10 rounded-full border border-[#dfe3e7] px-3.5 text-xs font-bold text-[#16466b] transition hover:bg-[#f3f7fa]" onClick={() => setActivePanel('history')} type="button">Lihat Semua</button>
                </div>
                {recentAttendance.length ? (
                  <div className="divide-y divide-[#eef2f6]">
                    {recentAttendance.map((item) => (
                      <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm" key={item.date}>
                        <div>
                          <p className="font-bold text-[#183b5b]">{formatDate(item.date)}</p>
                          <p className="text-xs text-[#64748b]">Masuk: {item.checkInAt ? formatClock(item.checkInAt) : '-'} · Pulang: {item.checkOutAt ? formatClock(item.checkOutAt) : '-'}</p>
                        </div>
                        {item.status && <span className="rounded-full bg-[#eff4fa] px-2.5 py-1 text-[11px] font-bold text-[#16466b]">{statusLabel(item.status)}</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-[#dce4eb] bg-[#f8fafc] p-4 text-center text-sm text-[#64748b]">Belum ada catatan kehadiran.</p>
                )}
              </section>

              <section className="rounded-2xl border border-[#dfe3e7] bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#497aa2]">Pengajuan</p>
                    <h2 className="mt-0.5 text-lg font-extrabold text-[#183b5b]">Izin &amp; Sakit Terbaru</h2>
                  </div>
                  <button className="min-h-10 rounded-full border border-[#dfe3e7] px-3 text-xs font-bold text-[#16466b] transition hover:bg-[#f3f7fa]" onClick={() => setActivePanel('leave-history')} type="button">Detail</button>
                </div>
                {latestLeaveRequest ? (
                  <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold capitalize text-[#183b5b]">{latestLeaveRequest.type || 'Izin'}</span>
                      <span className="rounded-full bg-[#eff4fa] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#16466b]">{latestLeaveRequest.status || 'pending'}</span>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#526779]">{latestLeaveRequest.date ? formatDate(latestLeaveRequest.date) : '-'}</p>
                    {latestLeaveRequest.reason && <p className="mt-1.5 line-clamp-2 text-xs text-[#64748b]">{latestLeaveRequest.reason}</p>}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-[#dce4eb] bg-[#f8fafc] p-4 text-center text-sm text-[#64748b]">Belum ada pengajuan izin atau sakit.</p>
                )}
              </section>
            </div>
          </div>
        )}

        {activePanel === 'history' && (
          <section className="mt-6">
            <button className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#526779] transition hover:text-[#16466b]" onClick={() => setActivePanel('home')} type="button">
              <ArrowLeft size={16} /> Kembali
            </button>

            {/* Header stats */}
            <div className="mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#1a4f7a] to-[#2d7ab5] p-5 text-white shadow-[0_8px_24px_rgba(27,65,96,0.2)]">
              <p className="mb-4 text-sm font-bold">Riwayat Absensi</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-3xl font-extrabold text-[#4ade80]">{calTotalHadir}</p>
                  <p className="mt-1 text-xs text-white/75">Hadir</p>
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-white">{calTotalIzinSakit}</p>
                  <p className="mt-1 text-xs text-white/75">Izin/Sakit</p>
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-[#f87171]">{calTotalAlfa}</p>
                  <p className="mt-1 text-xs text-white/75">Alfa</p>
                </div>
              </div>
            </div>

            {/* Calendar */}
            <div className="overflow-hidden rounded-2xl border border-[#dce5ec] bg-white shadow-sm">
              {/* Month nav */}
              <div className="flex items-center justify-between border-b border-[#edf1f4] px-4 py-3">
                <button className="grid h-8 w-8 place-items-center rounded-lg text-[#526779] transition hover:bg-[#e8f1f8] text-lg font-bold" onClick={calPrevMonth} type="button">‹</button>
                <p className="text-sm font-extrabold capitalize text-[#183b5b]">{calMonthName}</p>
                <button className="grid h-8 w-8 place-items-center rounded-lg text-[#526779] transition hover:bg-[#e8f1f8] text-lg font-bold" onClick={calNextMonth} type="button">›</button>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 border-b border-[#edf1f4]">
                {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
                  <div className="py-2 text-center text-[10px] font-bold uppercase tracking-wide text-[#8fa0b2]" key={d}>{d}</div>
                ))}
              </div>

              {/* Cells */}
              <div className="grid grid-cols-7">
                {Array.from({ length: calTotalCells }, (_, i) => {
                  const dayNum = i - calFirstDow + 1
                  if (dayNum < 1 || dayNum > calDaysInMonth) return <div className="h-12" key={`empty-${i}`} />
                  const dateKey = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                  const status = dateStatusMap[dateKey]
                  const isToday = dateKey === calTodayKey
                  const isSelected = dateKey === selectedDay
                  const dow = new Date(calYear, calMonth, dayNum).getDay()
                  const isWeekend = dow === 0 || dow === 6
                  const isFuture = dateKey > calTodayKey

                  let dotClr = null
                  if (!isWeekend && !isFuture) {
                    dotClr = status ? (calDotColor[status] || calDotColor.hadir) : calDotColor.alfa
                  }

                  return (
                    <button
                      className={`flex h-12 flex-col items-center justify-center gap-0.5 transition ${isSelected ? 'bg-[#1a4f7a]' : isToday ? 'bg-[#eaf3fc]' : 'hover:bg-[#f4f8fb]'} ${isWeekend ? 'opacity-35' : ''}`}
                      key={dateKey}
                      onClick={() => { if (!isWeekend) setSelectedDay(dateKey) }}
                      type="button"
                    >
                      <span className={`text-sm font-bold leading-none ${isSelected ? 'text-white' : isToday ? 'text-[#1a4f7a]' : 'text-[#344e64]'}`}>
                        {dayNum}
                      </span>
                      {dotClr && (
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: isSelected ? 'rgba(255,255,255,0.8)' : dotClr }} />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-3 border-t border-[#edf1f4] px-4 py-3">
                {[
                  { color: '#22c55e', label: 'Hadir' },
                  { color: '#f59e0b', label: 'Terlambat/Sakit' },
                  { color: '#3b82f6', label: 'Izin' },
                  { color: '#ef4444', label: 'Alfa' },
                ].map(({ color, label }) => (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-[#8fa0b2]" key={label}>
                    <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* Selected day detail */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-[#dce5ec] bg-white shadow-sm">
              <div className="border-b border-[#edf1f4] px-4 py-3">
                <p className="text-sm font-extrabold text-[#183b5b]">{formatDate(selectedDay)}</p>
              </div>
              {(() => {
                const dow = new Date(`${selectedDay}T12:00:00+07:00`).getDay()
                if (dow === 0 || dow === 6) return <p className="px-4 py-6 text-center text-sm text-[#8fa0b2]">Hari libur (akhir pekan).</p>
                if (selectedDay > calTodayKey) return <p className="px-4 py-6 text-center text-sm text-[#8fa0b2]">Belum terjadi.</p>
                if (!selDayAttendance.checkIn && !selDayRequest) return <p className="px-4 py-6 text-center text-sm text-[#8fa0b2]">Tidak ada catatan untuk tanggal ini.</p>
                return (
                  <div className="divide-y divide-[#edf1f4]">
                    {selDayAttendance.checkIn && (
                      <div className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#e8f1f8] text-sm font-bold text-[#1a4f7a]">↓</span>
                          <span className="text-sm font-bold text-[#344e64]">Jam Masuk</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-[#183b5b]">{formatClock(selDayAttendance.checkIn.scannedAt)}</p>
                          <p className={`text-xs font-bold ${selDayAttendance.checkInStatus === 'on-time' ? 'text-[#22c55e]' : 'text-[#f59e0b]'}`}>
                            {selDayAttendance.checkInStatus === 'on-time' ? 'Tepat Waktu' : 'Terlambat'}
                          </p>
                        </div>
                      </div>
                    )}
                    {selDayAttendance.checkOut && (
                      <div className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#edf5f0] text-sm font-bold text-[#286344]">↑</span>
                          <span className="text-sm font-bold text-[#344e64]">Jam Pulang</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-[#183b5b]">{formatClock(selDayAttendance.checkOut.scannedAt)}</p>
                          {selDayAttendance.checkOut.workMinutes != null && (
                            <p className="text-xs text-[#8fa0b2]">{Math.floor(selDayAttendance.checkOut.workMinutes / 60)} j {selDayAttendance.checkOut.workMinutes % 60} m kerja</p>
                          )}
                        </div>
                      </div>
                    )}
                    {selDayRequest && (
                      <div className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#dbe7f3] text-xs font-bold text-[#2d4f70]">📋</span>
                          <span className="text-sm font-bold capitalize text-[#344e64]">{selDayRequest.type === 'sakit' ? 'Sakit' : 'Izin'}</span>
                        </div>
                        <p className="max-w-[55%] text-right text-xs text-[#526779]">{selDayRequest.reason}</p>
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>
          </section>
        )}

        {activePanel === 'leave' && (
          <section className="mt-6">
            <button className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#526779] transition hover:text-[#16466b]" onClick={() => setActivePanel('home')} type="button"><ArrowLeft size={16} /> Kembali ke Beranda Peserta</button>
            <SectionTitle eyebrow="Permohonan" title="Ajukan izin atau sakit" description="Pengajuan akan berstatus Menunggu sampai diperiksa Admin." />
            <form className="participant-glass-surface space-y-4 rounded-2xl border border-[#dce5ec] bg-white p-4 shadow-sm sm:p-6" onSubmit={submitLeaveRequest}>
              <label className="block text-sm font-bold text-[#405a70]">Jenis
                <select className={fieldClass} onChange={(event) => setLeaveType(event.target.value)} value={leaveType}><option value="izin">Izin</option><option value="sakit">Sakit</option><option value="early_leave">Izin Pulang Cepat</option></select>
              </label>
              {leaveType === 'early_leave' && (
                <label className="block text-xs font-bold uppercase tracking-[0.12em] text-[#526779]">
                  Rencana Jam Pulang (WIB)
                  <input className={fieldClass} onChange={(event) => setPlannedDepartureTime(event.target.value)} required type="time" value={plannedDepartureTime} />
                </label>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold text-[#405a70]">Tanggal mulai
                  <input className={fieldClass} min={today} onChange={(event) => { setStartDate(event.target.value); if (endDate < event.target.value) setEndDate(event.target.value) }} required type="date" value={startDate} />
                </label>
                <label className="block text-sm font-bold text-[#405a70]">Tanggal selesai
                  <input className={fieldClass} min={startDate} onChange={(event) => setEndDate(event.target.value)} required type="date" value={endDate} />
                </label>
              </div>
              <label className="block text-sm font-bold text-[#405a70]">Alasan
                <textarea className={`${fieldClass} min-h-28 resize-y`} maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder="Jelaskan alasan pengajuan" required value={reason} />
              </label>
              <label className="block text-sm font-bold text-[#405a70]">Lampiran (opsional, JPG/PNG/PDF maks. 1 MB)
                <input accept="image/jpeg,image/png,application/pdf" className={`${fieldClass} file:mr-3 file:rounded-md file:border-0 file:bg-[#e8f1f8] file:px-3 file:py-2 file:text-xs file:font-bold`} onChange={readEvidence} type="file" />
              </label>
              {feedback && <p className="rounded-xl bg-[#edf5fa] px-3 py-2.5 text-sm font-semibold text-[#2c5e85]" role="status">{feedback}</p>}
              <button className="w-full rounded-xl bg-[#173f64] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#24567f]" type="submit">Kirim pengajuan</button>
            </form>
          </section>
        )}

        {activePanel === 'leave-history' && (
          <section className="mt-6">
            <button className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#526779] transition hover:text-[#16466b]" onClick={() => setActivePanel('home')} type="button"><ArrowLeft size={16} /> Kembali ke Beranda Peserta</button>
            <SectionTitle eyebrow="Pengajuan kamu" title="Riwayat izin dan sakit" description={`Izin: ${attendanceCounts.izin} · Sakit: ${attendanceCounts.sakit}`} />
            <div className="participant-glass-surface divide-y divide-[#edf1f4] overflow-hidden rounded-2xl border border-[#dce5ec] bg-white">
              {myRequests.length ? myRequests.map((request) => (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4" key={request.id}>
                  <div><p className="text-sm font-bold text-[#344e64]">{formatDate(request.date)}{request.endDate && request.endDate !== request.date ? ` – ${formatDate(request.endDate)}` : ''}</p><p className="mt-1 text-xs font-semibold capitalize text-[#738596]">{request.type || 'izin'} · {request.reason}</p></div>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${request.status === 'approved' ? 'bg-[#e8f5ed] text-[#33704e]' : request.status === 'rejected' ? 'bg-[#fff1ed] text-[#a74636]' : 'bg-[#fff7df] text-[#8a6a20]'}`}>{request.status === 'approved' ? 'Disetujui' : request.status === 'rejected' ? 'Ditolak' : 'Menunggu'}</span>
                </div>
              )) : <p className="px-4 py-9 text-center text-sm text-[#8794a0]">Belum ada pengajuan izin atau sakit.</p>}
            </div>
          </section>
        )}

        {activePanel === 'id-card' && <div className="mt-5"><IdCardPage onBack={() => selectTab('beranda')} onFinish={() => selectTab('beranda')} participant={participant} /></div>}

        {activePanel === 'certificate' && (
          <section className="mt-6">
            <SectionTitle eyebrow="Dokumen peserta" title="Sertifikat Magang" description="Sertifikat yang ditampilkan terhubung ke akun peserta ini." />
            {!certificateAvailable ? (
              <div className="participant-glass-surface rounded-2xl border border-[#dce5ec] bg-white p-6 text-center shadow-sm">
                <Award className="mx-auto text-[#8aa2b6]" size={30} />
                <p className="mt-3 text-sm font-semibold text-[#60788c]">Sertifikat belum tersedia. Sertifikat dapat dilihat setelah periode magang selesai.</p>
              </div>
            ) : (
              <article className="participant-glass-surface rounded-2xl border border-[#dce5ec] bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center gap-3 border-b border-[#edf1f4] pb-4">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#e8f1f8] text-[#2c5e85]"><Award size={21} /></span>
                  <div>
                    <h3 className="font-extrabold text-[#27445d]">{participant.name || 'Peserta Magang'}</h3>
                    <p className="text-xs text-[#82909c]">{participant.participantCode || participant.id}</p>
                  </div>
                </div>
                <dl className="grid gap-3 sm:grid-cols-2">
                  {[
                    ['Nama peserta', participant.name],
                    ['Institusi', participant.institution],
                    ['Program Studi', participant.major],
                    ['Bagian', participant.division],
                    ['Periode magang', `${formatCertificateDate(participant.startDate)} – ${formatCertificateDate(participant.endDate)}`],
                    ['Nomor sertifikat', certificateNumber || 'Nomor sertifikat belum tersedia'],
                  ].map(([label, value]) => (
                    <div className="rounded-xl bg-[#f7f9fb] p-3" key={label}>
                      <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#84919b]">{label}</dt>
                      <dd className="mt-1 break-words text-sm font-bold text-[#344e64]">{value || '-'}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <button className="flex-1 rounded-xl bg-[#173f64] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#24567f]" onClick={() => { setAutoPrintCertificate(false); setActivePanel('certificate-preview') }} type="button">Lihat Sertifikat</button>
                  <button className="flex-1 rounded-xl border border-[#dce4eb] px-4 py-3 text-sm font-bold text-[#37536c] transition hover:bg-[#f4f8fb]" onClick={() => { setAutoPrintCertificate(true); setActivePanel('certificate-preview') }} type="button">Cetak / Download</button>
                </div>
              </article>
            )}
          </section>
        )}

        {activePanel === 'certificate-preview' && (
          <CertificatePage
            autoPrint={autoPrintCertificate}
            onBack={() => { setAutoPrintCertificate(false); setActivePanel('certificate'); setActiveTab('sertifikat') }}
            participant={participant}
          />
        )}

        {activePanel === 'profile' && (
          <section className="mt-6">
            <SectionTitle eyebrow="Akun peserta" title="Profil saya" description="Informasi profil berasal dari data peserta yang terdaftar." />
            <button className="participant-glass-surface mb-4 flex w-full items-center gap-3 rounded-2xl border border-[#dce5ec] bg-white p-4 text-left shadow-sm transition hover:border-[#9bbad2]" onClick={() => setActivePanel('certificate')} type="button">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e8f1f8] text-[#2c5e85]"><Award size={20} /></span>
              <span><strong className="block text-sm text-[#27445d]">Sertifikat Magang</strong><span className="mt-1 block text-xs text-[#82909c]">Lihat status dan dokumen sertifikat kamu.</span></span>
            </button>
            <form className="participant-glass-surface mb-4 space-y-4 rounded-2xl border border-[#dce5ec] bg-white p-5 shadow-sm" onSubmit={submitPasswordChange}>
              <div>
                <h3 className="text-base font-extrabold text-[#27445d]">Keamanan akun</h3>
                <p className="mt-1 text-xs leading-5 text-[#718293]">Gunakan kata sandi baru minimal 8 karakter. Sesi perangkat lain akan dihentikan setelah berhasil.</p>
              </div>
              <label className="block text-sm font-bold text-[#405a70]">Kata sandi saat ini<input className={fieldClass} onChange={(event) => setCurrentPassword(event.target.value)} required type="password" value={currentPassword} /></label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold text-[#405a70]">Kata sandi baru<input className={fieldClass} minLength={8} onChange={(event) => setNewPassword(event.target.value)} required type="password" value={newPassword} /></label>
                <label className="block text-sm font-bold text-[#405a70]">Ulangi kata sandi baru<input className={fieldClass} minLength={8} onChange={(event) => setNewPasswordConfirmation(event.target.value)} required type="password" value={newPasswordConfirmation} /></label>
              </div>
              {passwordFeedback && <p className="rounded-xl bg-[#edf5fa] px-3 py-2.5 text-sm font-semibold text-[#2c5e85]" role="status">{passwordFeedback}</p>}
              <button className="rounded-xl bg-[#173f64] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#24567f]" disabled={passwordBusy} type="submit">{passwordBusy ? 'Menyimpan...' : 'Ubah kata sandi'}</button>
            </form>
            <div className="participant-glass-surface overflow-hidden rounded-2xl border border-[#dce5ec] bg-white shadow-sm">
              <div className="flex items-center gap-4 bg-[#eaf2f8] p-5">
                {participant.photo ? <img alt={`Foto ${participant.name}`} className="h-16 w-16 rounded-2xl object-cover" height={64} src={participant.photo} width={64} /> : <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white text-[#2c5e85]"><UserRound size={28} /></span>}
                <div className="min-w-0"><h3 className="break-words text-lg font-extrabold text-[#183b5b]">{participant.name}</h3><p className="text-sm text-[#60788c]">{participant.email || '-'}</p></div>
              </div>
              <dl className="grid gap-px bg-[#edf1f4] sm:grid-cols-2">
                {[
                  ['Nomor WhatsApp', participant.phone],
                  ['Institusi', participant.institution],
                  ['Jenjang pendidikan', participant.education],
                  ['Program studi', participant.major],
                  ['Semester / tingkat', participant.semester || participant.grade],
                  ['Kelas', participant.className || participant.class],
                  ['Bagian', participant.division],
                  ['Tanggal mulai magang', participant.startDate],
                  ['Tanggal selesai magang', participant.endDate],
                  ['Kode peserta', participant.participantCode],
                ].map(([label, value]) => <div className="bg-white px-4 py-3.5" key={label}><dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#84919b]">{label}</dt><dd className="mt-1 break-words text-sm font-bold text-[#344e64]">{value || '-'}</dd></div>)}
              </dl>
            </div>
          </section>
        )}
      </main>

      <nav aria-label="Navigasi peserta" className="participant-portal-bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-[#dce4eb] bg-white/70 px-3 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-[0_-8px_24px_rgba(27,56,82,0.08)] backdrop-blur-xl">
        <div className="mx-auto grid max-w-md grid-cols-3">
          {[
            ['beranda', 'Beranda', Activity],
            ['id-card', 'ID Card', IdCard],
            ['profil', 'Profil', UserRound],
          ].map(([tab, label, Icon]) => (
            <button aria-current={activeTab === tab ? 'page' : undefined} className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold ${activeTab === tab ? 'text-[#24567f]' : 'text-[#84919b]'}`} key={tab} onClick={() => selectTab(tab)} type="button"><Icon size={19} />{label}</button>
          ))}
        </div>
      </nav>
    </div>
  )
}
