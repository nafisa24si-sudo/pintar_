import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronDown, ClipboardCheck, ClipboardList, LogOut, Menu, Users, X } from 'lucide-react'
import { BrandMark } from './components/BrandMark'
import { LandingHome } from './components/LandingHome'
import { isCertificateAvailable } from './components/certificateUtils'
import { getParticipantForSession, participantSessionStorageKey } from './features/participant-onboarding/participantAuth'
import { ToastViewport } from './components/ToastViewport'
import { showToast } from './components/toastEvents'
import {
  bootstrapPintarData,
  completeParticipantProfile,
  getCurrentParticipantAccount,
  getAttendanceRecords,
  logoutParticipantAccount,
  updateParticipant as updateParticipantInApi,
} from './services/pintarApi'

const AdminPage = lazy(() => import('./components/AdminPage').then(({ AdminPage }) => ({ default: AdminPage })))
const AdminLogin = lazy(() => import('./components/AdminLogin').then(({ AdminLogin }) => ({ default: AdminLogin })))
const InternshipForm = lazy(() => import('./features/participant-onboarding/InternshipForm').then(({ InternshipForm }) => ({ default: InternshipForm })))
const ParticipantsPage = lazy(() => import('./components/ParticipantsPage').then(({ ParticipantsPage }) => ({ default: ParticipantsPage })))
const ParticipantDetail = lazy(() => import('./components/ParticipantDetail').then(({ ParticipantDetail }) => ({ default: ParticipantDetail })))
const SuccessState = lazy(() => import('./components/SuccessState').then(({ SuccessState }) => ({ default: SuccessState })))
const IdCardPage = lazy(() => import('./components/IdCardPage').then(({ IdCardPage }) => ({ default: IdCardPage })))
const CertificatePage = lazy(() => import('./components/CertificatePage').then(({ CertificatePage }) => ({ default: CertificatePage })))
const CertificateDirectory = lazy(() => import('./components/CertificateDirectory').then(({ CertificateDirectory }) => ({ default: CertificateDirectory })))
const AttendancePage = lazy(() => import('./components/AttendancePage').then(({ AttendancePage }) => ({ default: AttendancePage })))
const ParticipantLogin = lazy(() => import('./features/participant-onboarding/ParticipantLogin').then(({ ParticipantLogin }) => ({ default: ParticipantLogin })))
const ParticipantPage = lazy(() => import('./components/ParticipantPage').then(({ ParticipantPage }) => ({ default: ParticipantPage })))

function PageLoadingFallback() {
  return <div aria-live="polite" className="px-6 py-8 text-sm text-[#757c83]" role="status">Memuat halaman...</div>
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const homeSections = [
  { label: 'Peserta Terdata', id: 'peserta-terdata' },
  { label: 'Statistik', id: 'statistik' },
  { label: 'Informasi', id: 'informasi' },
  { label: 'Kontak', id: 'kontak' },
]

const landingSections = [
  { label: 'Beranda', id: 'beranda' },
  { label: 'Peserta', id: 'peserta-terdata' },
  { label: 'Aturan', id: 'informasi' },
  { label: 'Absensi', id: 'absensi' },
]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function withoutLegacyStudentNumber(participant) {
  return Object.fromEntries(Object.entries(participant).filter(([key]) => key !== 'studentNumber'))
}

function readParticipantSession() {
  try {
    const saved = window.sessionStorage.getItem(participantSessionStorageKey)
    const session = saved ? JSON.parse(saved) : null
    return session?.role === 'participant'
      && (typeof session.userId === 'string' || typeof session.participantId === 'string')
      ? session
      : null
  } catch {
    return null
  }
}

function readCachedAttendanceRecords(storageKey) {
  const saved = window.localStorage.getItem(storageKey)
  if (!saved) return []
  const records = JSON.parse(saved)
  if (!Array.isArray(records)) throw new Error('Data absensi lokal tidak valid.')
  return records
}

/**
 * Determine which "area" the current URL belongs to and what page to show.
 * Returns { area: 'participant'|'admin'|'attendance', page: string }
 *
 * area  – controls which header / shell is rendered
 * page  – controls which content component is rendered
 */
function resolveInitialState(participants, participantSession) {
  const path = window.location.pathname
  const search = window.location.search
  const participantHome = typeof participantSession?.participantId === 'string' ? 'participant' : 'participant-profile'

  // ── Attendance area (/absensi) ──────────────────────────────────────────
  if (path === '/absensi' || path.startsWith('/absensi/')) {
    // /absensi/scan without auth → redirect to /absensi
    if (path === '/absensi/scan') {
      window.history.replaceState({}, '', '/absensi')
    }
    return { area: 'attendance', page: 'attendance-login' }
  }

  // ── Admin area (/admin) ─────────────────────────────────────────────────
  if (path === '/admin' || path.startsWith('/admin/')) {
    // /admin/dashboard without auth → redirect to /admin
    if (path !== '/admin') {
      window.history.replaceState({}, '', '/admin')
    }
    return { area: 'admin', page: 'admin-login' }
  }

  // ── Participant area (everything else) ──────────────────────────────────
  const cardRouteMatch = path.match(/^\/id-card\/(.+)$/)

  if (cardRouteMatch) {
    const code = decodeURIComponent(path.slice('/id-card/'.length))
    const cardParticipant = participants.find((p) => p.participantCode === code)
    // If logged-in participant tries to view someone else's card → back to portal
    if (participantSession) {
      if (typeof participantSession.participantId !== 'string') {
        window.history.replaceState({}, '', '/lengkapi-data')
        return { area: 'participant', page: 'participant-profile' }
      }
      if (cardParticipant?.id !== participantSession.participantId) {
        window.history.replaceState({}, '', '/peserta')
        return { area: 'participant', page: 'participant' }
      }
    }
    return {
      area: 'participant',
      page: cardParticipant ? 'id-card' : 'id-card-not-found',
    }
  }

  if (path === '/login') {
    if (participantSession) {
      const target = participantHome === 'participant' ? '/peserta' : '/lengkapi-data'
      window.history.replaceState({}, '', target)
      return { area: 'participant', page: participantHome }
    }
    return { area: 'participant', page: 'participant-login' }
  }

  if (path === '/buat-akun') {
    if (participantSession) {
      const target = participantHome === 'participant' ? '/peserta' : '/lengkapi-data'
      window.history.replaceState({}, '', target)
      return { area: 'participant', page: participantHome }
    }
    return { area: 'participant', page: 'participant-register' }
  }

  if (path === '/aktivasi') {
    if (participantSession) {
      const target = participantHome === 'participant' ? '/peserta' : '/lengkapi-data'
      window.history.replaceState({}, '', target)
      return { area: 'participant', page: participantHome }
    }
    return { area: 'participant', page: 'participant-activation' }
  }

  if (path === '/lengkapi-data') {
    if (participantSession) return { area: 'participant', page: participantHome }
    window.history.replaceState({}, '', '/login')
    return { area: 'participant', page: 'participant-login' }
  }

  if (path === '/peserta' || path.startsWith('/peserta/')) {
    if (participantSession) {
      window.history.replaceState({}, '', participantHome === 'participant' ? '/peserta' : '/lengkapi-data')
      return { area: 'participant', page: participantHome }
    }
    window.history.replaceState({}, '', '/login')
    return { area: 'participant', page: 'participant-login' }
  }

  // Root /
  if (participantSession) {
    window.history.replaceState({}, '', participantHome === 'participant' ? '/peserta' : '/lengkapi-data')
    return { area: 'participant', page: participantHome }
  }

  const params = new URLSearchParams(search)
  const pageFromQuery = params.get('daftar') === 'magang' ? 'participant-register' : 'welcome'
  return { area: 'participant', page: pageFromQuery }
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

function App() {
  const reduceMotion = useReducedMotion()
  const [splashVisible, setSplashVisible] = useState(true)
  // ── Shared state ──────────────────────────────────────────────────────────
  const [participants, setParticipants] = useState(() => {
    try {
      const saved = window.localStorage.getItem('pintar-participants')
      const parsed = saved ? JSON.parse(saved) : []
      return Array.isArray(parsed) ? parsed.map(withoutLegacyStudentNumber) : []
    } catch {
      return []
    }
  })
  const initialParticipants = useRef(participants)
  const attendanceUtilsRef = useRef(null)
  const [apiReady, setApiReady] = useState(false)

  const [participantSession, setParticipantSession] = useState(null)
  const [participantAccount, setParticipantAccount] = useState(null)

  // area and page are always set together
  const [{ area, page }, setRoute] = useState(() => {
    return resolveInitialState(participants, participantSession)
  })

  const setPage = (nextPage) => setRoute((prev) => ({ ...prev, page: nextPage }))
  const setAreaAndPage = (nextArea, nextPage) => setRoute({ area: nextArea, page: nextPage })

  // ── Auth state (independent per area) ────────────────────────────────────
  const [adminAuthenticated, setAdminAuthenticated] = useState(false)
  const [attendanceAuthenticated, setAttendanceAuthenticated] = useState(false)

  // ── UI state ──────────────────────────────────────────────────────────────
  const [selectedParticipant, setSelectedParticipant] = useState(() => {
    const match = window.location.pathname.match(/^\/id-card\/(.+)$/)
    if (!match) return null
    const code = decodeURIComponent(match[1])
    return participants.find((p) => p.participantCode === code) || { participantCode: code, notFound: true }
  })
  const [certificateReturnPage, setCertificateReturnPage] = useState('detail')
  const [certificateAutoPrint, setCertificateAutoPrint] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeLandingSection, setActiveLandingSection] = useState('beranda')
  const pendingLandingSection = useRef(null)
  const [homeDropdownOpen, setHomeDropdownOpen] = useState(false)
  const homeMenuRef = useRef(null)

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => setSplashVisible(false), reducedMotion ? 0 : 560)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!apiReady) return undefined

    let cancelled = false
    let hasShownConnectionError = false
    const refreshAttendance = async () => {
      try {
        const data = await getAttendanceRecords()
        if (!Array.isArray(data.records)) throw new Error('Bentuk data absensi dari API tidak valid.')
        const cached = attendanceUtilsRef.current?.replaceAttendanceRecords(data.records)
        if (!cached) throw new Error('Cache absensi belum siap.')
        if (!cached.ok) throw new Error('Cache absensi lokal gagal diperbarui.')
        if (hasShownConnectionError) showToast('Koneksi database kembali tersedia.', 'success')
        hasShownConnectionError = false
      } catch (error) {
        if (cancelled) return
        if (!hasShownConnectionError) {
          showToast(`Pembaruan absensi dari database gagal: ${error instanceof Error ? error.message : String(error)}`, 'error')
        }
        hasShownConnectionError = true
      }
    }

    const intervalId = window.setInterval(refreshAttendance, 60_000)
    window.addEventListener('focus', refreshAttendance)
    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshAttendance)
    }
  }, [apiReady])

  // ── Persist participants ──────────────────────────────────────────────────
  useEffect(() => {
    try {
      window.localStorage.setItem('pintar-participants', JSON.stringify(participants))
    } catch (error) {
      showToast(`Cache data peserta gagal disimpan di browser: ${error instanceof Error ? error.message : String(error)}`, 'error')
    }
  }, [participants])

  useEffect(() => {
    let cancelled = false

    const bootstrap = async () => {
      try {
        const attendanceUtils = await import('./components/attendanceUtils')
        attendanceUtilsRef.current = attendanceUtils
        const data = await bootstrapPintarData(
          initialParticipants.current,
          readCachedAttendanceRecords(attendanceUtils.ATTENDANCE_STORAGE_KEY),
        )
        if (!Array.isArray(data.participants) || !Array.isArray(data.attendance)) {
          throw new Error('Bentuk data dari API PINTAR tidak valid.')
        }

        const syncedParticipants = data.participants.map(withoutLegacyStudentNumber)
        window.localStorage.setItem('pintar-participants', JSON.stringify(syncedParticipants))
        const cachedAttendance = attendanceUtils.replaceAttendanceRecords(data.attendance)
        if (!cachedAttendance.ok) throw new Error('Cache absensi lokal gagal diperbarui.')

        if (cancelled) return
        setParticipants(syncedParticipants)
        setApiReady(true)
        if (data.imported?.participants || data.imported?.attendance) {
          showToast('Data lokal lama berhasil disalin ke database Laragon.', 'success')
        }
      } catch (error) {
        if (cancelled) return
        showToast(
          `Database/API belum tersambung. Data cache tetap dapat dilihat, tetapi perubahan baru belum bisa disimpan. ${error instanceof Error ? error.message : String(error)}`,
          'error',
        )
      }
    }

    bootstrap()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    const storedSession = readParticipantSession()

    const restoreSession = async () => {
      try {
        const account = await getCurrentParticipantAccount()
        if (cancelled) return
        if (account.user?.role !== 'participant') throw new Error('Sesi bukan akun peserta.')

        const nextSession = {
          role: 'participant',
          userId: account.user.id,
          participantId: account.participant?.id || null,
        }
        try {
          window.sessionStorage.setItem(participantSessionStorageKey, JSON.stringify(nextSession))
        } catch (error) {
          showToast(`Penanda sesi browser gagal disimpan: ${error instanceof Error ? error.message : String(error)}`, 'error')
        }
        setParticipantAccount(account.user)
        setParticipantSession(nextSession)
        if (account.participant) {
          setParticipants((current) => current.some((item) => item.id === account.participant.id)
            ? current.map((item) => item.id === account.participant.id ? account.participant : item)
            : [...current, account.participant])
        }

        const pathname = window.location.pathname
        if (pathname === '/' || pathname === '/login' || pathname === '/buat-akun' || pathname === '/aktivasi' || pathname === '/peserta' || pathname === '/lengkapi-data') {
          const target = account.participant ? '/peserta' : '/lengkapi-data'
          window.history.replaceState({}, '', target)
          setAreaAndPage('participant', account.participant ? 'participant' : 'participant-profile')
        }
      } catch (error) {
        if (cancelled || !storedSession) return
        try {
          window.sessionStorage.removeItem(participantSessionStorageKey)
        } catch (storageError) {
          showToast(`Sesi lama tidak dapat dibersihkan: ${storageError instanceof Error ? storageError.message : String(storageError)}`, 'error')
        }
        setParticipantAccount(null)
        setParticipantSession(null)
        if (window.location.pathname === '/peserta' || window.location.pathname === '/lengkapi-data') {
          window.history.replaceState({}, '', '/login')
          setAreaAndPage('participant', 'participant-login')
        }
        if (error?.status !== 401) {
          showToast(`Sesi peserta tidak dapat dipulihkan: ${error instanceof Error ? error.message : String(error)}`, 'error')
        }
      }
    }

    restoreSession()
    return () => { cancelled = true }
  }, [])

  // ── Browser back/forward ──────────────────────────────────────────────────
  useEffect(() => {
    const handlePopState = () => {
      const { pathname, search } = window.location
      const session = participantSession
      const participantHome = typeof session?.participantId === 'string' ? 'participant' : 'participant-profile'

      // Attendance area
      if (pathname === '/absensi' || pathname.startsWith('/absensi/')) {
        if (pathname === '/absensi/scan' && !attendanceAuthenticated) {
          window.history.replaceState({}, '', '/absensi')
          setAreaAndPage('attendance', 'attendance-login')
          return
        }
        if (pathname === '/absensi/scan' && attendanceAuthenticated) {
          setAreaAndPage('attendance', 'attendance-scan')
          return
        }
        setAreaAndPage('attendance', 'attendance-login')
        return
      }

      // Admin area
      if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        if (!adminAuthenticated) {
          window.history.replaceState({}, '', '/admin')
          setAreaAndPage('admin', 'admin-login')
          return
        }
        setAreaAndPage('admin', 'admin-dashboard')
        return
      }

      // Participant area
      const cardMatch = pathname.match(/^\/id-card\/(.+)$/)
      if (cardMatch) {
        const code = decodeURIComponent(cardMatch[1])
        const found = participants.find((p) => p.participantCode === code)
        if (session) {
          if (typeof session.participantId !== 'string') {
            window.history.replaceState({}, '', '/lengkapi-data')
            setAreaAndPage('participant', 'participant-profile')
            return
          }
          if (found?.id !== session.participantId) {
            window.history.replaceState({}, '', '/peserta')
            setAreaAndPage('participant', 'participant')
            return
          }
        }
        setSelectedParticipant(found || { participantCode: code, notFound: true })
        setAreaAndPage('participant', found ? 'id-card' : 'id-card-not-found')
        return
      }

      if (pathname === '/login') {
        if (session) {
          const target = participantHome === 'participant' ? '/peserta' : '/lengkapi-data'
          window.history.replaceState({}, '', target)
          setAreaAndPage('participant', participantHome)
        } else {
          setAreaAndPage('participant', 'participant-login')
        }
        return
      }

      if (pathname === '/buat-akun') {
        if (session) {
          const target = participantHome === 'participant' ? '/peserta' : '/lengkapi-data'
          window.history.replaceState({}, '', target)
          setAreaAndPage('participant', participantHome)
        } else {
          setAreaAndPage('participant', 'participant-register')
        }
        return
      }

      if (pathname === '/aktivasi') {
        if (session) {
          const target = participantHome === 'participant' ? '/peserta' : '/lengkapi-data'
          window.history.replaceState({}, '', target)
          setAreaAndPage('participant', participantHome)
        } else {
          setAreaAndPage('participant', 'participant-activation')
        }
        return
      }

      if (pathname === '/lengkapi-data') {
        if (session) {
          setAreaAndPage('participant', participantHome)
        } else {
          window.history.replaceState({}, '', '/login')
          setAreaAndPage('participant', 'participant-login')
        }
        return
      }

      if (pathname === '/peserta' || pathname.startsWith('/peserta/')) {
        if (session) {
          window.history.replaceState({}, '', participantHome === 'participant' ? '/peserta' : '/lengkapi-data')
          setAreaAndPage('participant', participantHome)
        } else {
          window.history.replaceState({}, '', '/login')
          setAreaAndPage('participant', 'participant-login')
        }
        return
      }

      // Root /
      if (session) {
        window.history.replaceState({}, '', participantHome === 'participant' ? '/peserta' : '/lengkapi-data')
        setAreaAndPage('participant', participantHome)
        return
      }
      const params = new URLSearchParams(search)
      setAreaAndPage('participant', params.get('daftar') === 'magang' ? 'participant-register' : 'welcome')
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [participants, participantSession, adminAuthenticated, attendanceAuthenticated])

  // ── Scroll detection ──────────────────────────────────────────────────────
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (page !== 'welcome') return undefined
    let frame = 0
    const updateActiveSection = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const pendingId = pendingLandingSection.current
        const pendingElement = pendingId ? document.getElementById(pendingId) : null
        const threshold = window.innerHeight * 0.38
        if (pendingElement && pendingElement.getBoundingClientRect().top > threshold + 8) return
        pendingLandingSection.current = null

        let currentId = 'beranda'
        landingSections.filter(({ id }) => id !== 'absensi').forEach(({ id }) => {
          const section = document.getElementById(id)
          if (section && section.getBoundingClientRect().top <= threshold) currentId = id
        })
        setActiveLandingSection(currentId)
      })
    }
    const cancelPendingScrollTarget = () => { pendingLandingSection.current = null }
    updateActiveSection()
    window.addEventListener('scroll', updateActiveSection, { passive: true })
    window.addEventListener('resize', updateActiveSection)
    window.addEventListener('wheel', cancelPendingScrollTarget, { passive: true })
    window.addEventListener('touchstart', cancelPendingScrollTarget, { passive: true })
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateActiveSection)
      window.removeEventListener('resize', updateActiveSection)
      window.removeEventListener('wheel', cancelPendingScrollTarget)
      window.removeEventListener('touchstart', cancelPendingScrollTarget)
    }
  }, [page])

  // ── Home dropdown outside-click / escape ──────────────────────────────────
  useEffect(() => {
    if (!homeDropdownOpen) return undefined
    const closeClick = (e) => { if (!homeMenuRef.current?.contains(e.target)) setHomeDropdownOpen(false) }
    const closeEsc = (e) => { if (e.key === 'Escape') setHomeDropdownOpen(false) }
    document.addEventListener('mousedown', closeClick)
    document.addEventListener('keydown', closeEsc)
    return () => {
      document.removeEventListener('mousedown', closeClick)
      document.removeEventListener('keydown', closeEsc)
    }
  }, [homeDropdownOpen])

  // ── Participant actions ───────────────────────────────────────────────────
  const handleCompleteProfile = async (participant) => {
    if (!apiReady) {
      showToast('Database belum tersambung. Nyalakan MySQL dan Laravel API sebelum menyimpan data peserta.', 'error')
      return
    }
    if (!participantSession?.userId) {
      showToast('Masuk atau buat akun peserta sebelum melengkapi data.', 'error')
      openParticipantLogin()
      return
    }

    try {
      const result = await completeParticipantProfile(withoutLegacyStudentNumber(participant))
      const saved = result.participant
      setParticipants((current) => current.some((item) => item.id === saved.id)
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved])
      setParticipantAccount(result.user)
      const nextSession = { role: 'participant', userId: result.user.id, participantId: saved.id }
      setParticipantSession(nextSession)
      try {
        window.sessionStorage.setItem(participantSessionStorageKey, JSON.stringify(nextSession))
      } catch (storageError) {
        showToast(`Penanda sesi browser gagal disimpan: ${storageError instanceof Error ? storageError.message : String(storageError)}`, 'error')
      }
      setSelectedParticipant(saved)
      setPage('success')
      showToast('Data peserta berhasil dilengkapi dan disimpan ke database.', 'success')
    } catch (error) {
      showToast(`Data peserta gagal dilengkapi: ${error instanceof Error ? error.message : String(error)}`, 'error')
    }
  }

  const openIdCard = (participant) => {
    window.history.pushState({}, '', `/id-card/${encodeURIComponent(participant.participantCode)}`)
    setSelectedParticipant(participant)
    setAreaAndPage('participant', 'id-card')
  }

  const updateParticipant = async (updated) => {
    if (!apiReady) {
      showToast('Database belum tersambung. Perubahan data peserta belum bisa disimpan.', 'error')
      return
    }

    try {
      const participant = await updateParticipantInApi(withoutLegacyStudentNumber(updated))
      setParticipants((cur) => cur.map((p) => (p.id === participant.id ? participant : p)))
      setSelectedParticipant(participant)
      showToast('Perubahan data peserta berhasil disimpan ke database.', 'success')
    } catch (error) {
      showToast(`Perubahan data peserta gagal disimpan: ${error instanceof Error ? error.message : String(error)}`, 'error')
    }
  }

  const openCertificate = (participant, returnPage, autoPrint = false) => {
    if (!isCertificateAvailable(participant)) return
    setSelectedParticipant(participant)
    setCertificateReturnPage(returnPage)
    setCertificateAutoPrint(autoPrint)
    setPage('certificate')
  }

  const startParticipantSession = (account) => {
    if (!account?.user?.id) throw new Error('Respons akun peserta dari server tidak valid.')
    const participant = account.participant || null
    const nextSession = {
      role: 'participant',
      userId: account.user.id,
      participantId: participant?.id || null,
    }
    try {
      window.sessionStorage.setItem(participantSessionStorageKey, JSON.stringify(nextSession))
    } catch (error) {
      showToast(`Penanda sesi browser gagal disimpan: ${error instanceof Error ? error.message : String(error)}`, 'error')
    }
    setParticipantAccount(account.user)
    setParticipantSession(nextSession)
    if (participant) {
      setParticipants((current) => current.some((item) => item.id === participant.id)
        ? current.map((item) => item.id === participant.id ? participant : item)
        : [...current, participant])
    }
    const target = participant ? '/peserta' : '/lengkapi-data'
    window.history.pushState({}, '', target)
    setAreaAndPage('participant', participant ? 'participant' : 'participant-profile')
  }

  const logoutParticipant = async () => {
    try {
      await logoutParticipantAccount()
    } catch (error) {
      if (error?.status !== 401) {
        showToast(`Keluar dari Portal Peserta gagal: ${error instanceof Error ? error.message : String(error)}`, 'error')
        return
      }
    }

    try {
      window.sessionStorage.removeItem(participantSessionStorageKey)
    } catch (error) {
      showToast(`Penanda sesi browser gagal dihapus: ${error instanceof Error ? error.message : String(error)}`, 'error')
    }
    setParticipantAccount(null)
    setParticipantSession(null)
    window.history.pushState({}, '', '/login')
    setAreaAndPage('participant', 'participant-login')
  }

  // ── Participant-area navigation ───────────────────────────────────────────
  const goToParticipantArea = () => {
    const hasProfile = typeof participantSession?.participantId === 'string'
    const target = hasProfile ? '/peserta' : '/lengkapi-data'
    window.history.pushState({}, '', target)
    setAreaAndPage('participant', hasProfile ? 'participant' : 'participant-profile')
  }

  const navigateToHome = () => {
    if (participantSession) {
      goToParticipantArea()
      return
    }
    window.history.pushState({}, '', '/')
    setSelectedParticipant(null)
    setHomeDropdownOpen(false)
    setMobileMenuOpen(false)
    if (page !== 'welcome') {
      setAreaAndPage('participant', 'welcome')
      window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 80)
      return
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToHomeSection = (sectionId) => {
    if (participantSession) {
      goToParticipantArea()
      return
    }
    setHomeDropdownOpen(false)
    setMobileMenuOpen(false)
    if (page !== 'welcome') {
      setAreaAndPage('participant', 'welcome')
      window.setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
      return
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const openParticipantLogin = () => {
    if (participantSession) {
      goToParticipantArea()
      return
    }
    window.history.pushState({}, '', '/login')
    setAreaAndPage('participant', 'participant-login')
  }

  const openParticipantActivation = () => {
    if (participantSession) {
      goToParticipantArea()
      return
    }
    window.history.pushState({}, '', '/aktivasi')
    setAreaAndPage('participant', 'participant-activation')
  }

  const openParticipantRegistration = () => {
    if (participantSession) {
      goToParticipantArea()
      return
    }
    window.history.pushState({}, '', '/buat-akun')
    setAreaAndPage('participant', 'participant-register')
  }

  const openAttendancePortal = () => {
    setMobileMenuOpen(false)
    window.history.pushState({}, '', '/absensi')
    setAreaAndPage('attendance', 'attendance-login')
  }

  // ── Admin actions ─────────────────────────────────────────────────────────
  const loginAdmin = () => {
    setAdminAuthenticated(true)
    window.history.pushState({}, '', '/admin/dashboard')
    setAreaAndPage('admin', 'admin-dashboard')
    showToast('Berhasil masuk ke dashboard admin.', 'success')
  }

  const logoutAdmin = () => {
    setAdminAuthenticated(false)
    window.history.pushState({}, '', '/admin')
    setAreaAndPage('admin', 'admin-login')
  }

  // ── Attendance actions ────────────────────────────────────────────────────
  const loginAttendance = () => {
    setAttendanceAuthenticated(true)
    window.history.pushState({}, '', '/absensi/scan')
    setAreaAndPage('attendance', 'attendance-scan')
    showToast('Area absensi siap digunakan.', 'success')
  }

  const logoutAttendance = () => {
    setAttendanceAuthenticated(false)
    window.history.pushState({}, '', '/absensi')
    setAreaAndPage('attendance', 'attendance-login')
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const activeParticipant = getParticipantForSession(participants, participantSession)

  // ── Render helpers ────────────────────────────────────────────────────────
  const headerBase = `sticky top-4 z-20 mx-4 flex w-[calc(100%-2rem)] items-center justify-between rounded-full border px-4 py-3 transition-all duration-300 sm:top-5 sm:mx-6 sm:w-[calc(100%-3rem)] sm:px-6 lg:mx-10 lg:w-[calc(100%-5rem)] lg:px-8`
  const isLandingPage = page === 'welcome'
  const landingHeaderBase = 'fixed left-1/2 top-3 z-50 w-[calc(100%-1rem)] max-w-7xl -translate-x-1/2 rounded-full border border-white/25 bg-[#0b253b]/32 shadow-[0_10px_32px_rgba(4,21,34,0.20)] backdrop-blur-xl backdrop-saturate-150 sm:top-4 sm:w-[calc(100%-2rem)]'
  const headerScroll = isLandingPage
    ? isScrolled
      ? 'border-white/35 bg-white/50 shadow-[0_8px_24px_rgba(14,42,66,0.08)] backdrop-blur-xl backdrop-saturate-150'
      : 'border-white/25 bg-white/35 shadow-[0_6px_20px_rgba(14,42,66,0.06)] backdrop-blur-xl backdrop-saturate-150'
    : isScrolled
      ? 'border-[#d2d8de] bg-white/95 shadow-[0_12px_30px_rgba(36,51,45,0.1)] backdrop-blur-md'
      : 'border-[#dfe3e6] bg-white/90 shadow-[0_8px_24px_rgba(36,51,45,0.06)] backdrop-blur-md'
  const menuSurface = isLandingPage
    ? 'border-white/35 bg-white/45 shadow-[0_16px_38px_rgba(14,42,66,0.12)] backdrop-blur-xl backdrop-saturate-150'
    : 'border-[#dbdfe3] bg-white shadow-[0_18px_35px_rgba(36,51,45,0.1)]'
  const dropdownSurface = isLandingPage
    ? 'border-white/35 bg-white/65 shadow-[0_22px_55px_rgba(14,42,66,0.14)] backdrop-blur-xl backdrop-saturate-150'
    : 'border-[#dbdfe3] bg-white/95 shadow-[0_22px_55px_rgba(36,51,45,0.14)] backdrop-blur-md'

  // ---------------------------------------------------------------------------
  // ── ATTENDANCE AREA ─────────────────────────────────────────────────────────
  // ---------------------------------------------------------------------------
  if (area === 'attendance') {
    return (
      <main className="min-h-screen overflow-hidden bg-[#f3f4f6] text-[#222c35]">
        <ToastViewport />
        {splashVisible && <div aria-hidden="true" className="initial-splash"><img alt="Pelindo Regional 1 Dumai" height={108} src="/pelindo-logo.webp" width={324} /></div>}
        {(page !== 'attendance-login' && attendanceAuthenticated) && (
          <header className={`${headerBase} ${headerScroll}`}>
            <BrandMark />
            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1.5 rounded-full border border-[#c8d8e4] bg-[#e8f1f8] px-3 py-1.5 text-xs font-bold text-[#2f5a84] sm:inline-flex">
                <ClipboardCheck size={13} /> Absensi
              </span>
              <button
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce4eb] bg-white px-3 py-2 text-xs font-bold text-[#556d84] transition hover:border-[#f8c4bb] hover:bg-[#fff5f3] hover:text-[#b34d3b]"
                onClick={logoutAttendance}
                type="button"
              >
                <LogOut size={14} /> Keluar
              </button>
            </div>
          </header>
        )}

        <Suspense fallback={<PageLoadingFallback />}>
        {(page === 'attendance-login' || !attendanceAuthenticated) && (
          <AdminLogin
            accentFrom="#0f3d5c"
            accentTo="#1a6b5a"
            eyebrow="Area Absensi"
            title="Login Absensi"
            description="Masuk untuk memindai QR dan mencatat kehadiran peserta."
            submitLabel="Masuk ke Absensi"
            onBack={() => {
              window.history.pushState({}, '', '/')
              setAreaAndPage('participant', 'welcome')
            }}
            onLogin={loginAttendance}
          />
        )}

        {page === 'attendance-scan' && attendanceAuthenticated && (
          <section className="page-shell max-w-7xl">
            <AttendancePage onBack={logoutAttendance} participants={participants} />
          </section>
        )}
        </Suspense>

        {page !== 'attendance-login' && attendanceAuthenticated && <footer className="mx-auto flex w-full max-w-7xl justify-between border-t border-[#dbdfe3] px-6 py-5 text-xs text-[#626c75] lg:px-10">
          <span>© 2024 Pelindo Internship</span>
          <span>Data kamu kami jaga.</span>
        </footer>}
      </main>
    )
  }

  // ---------------------------------------------------------------------------
  // ── ADMIN AREA ──────────────────────────────────────────────────────────────
  // ---------------------------------------------------------------------------
  if (area === 'admin') {
    return (
      <main className={`min-h-screen overflow-hidden text-[#222c35] ${adminAuthenticated ? 'admin-area-shell' : 'bg-[#f3f4f6]'}`}>
        <ToastViewport />
        {splashVisible && <div aria-hidden="true" className="initial-splash"><img alt="Pelindo Regional 1 Dumai" height={108} src="/pelindo-logo.webp" width={324} /></div>}
        {(page !== 'admin-login' && adminAuthenticated) && (
          <header className={`${headerBase} admin-area-header`}>
            <BrandMark />
            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1.5 rounded-full border border-[#c8d8e4] bg-[#e8f1f8] px-3 py-1.5 text-xs font-bold text-[#2f5a84] sm:inline-flex">
                <Users size={13} /> Admin
              </span>
              <button
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce4eb] bg-white px-3 py-2 text-xs font-bold text-[#556d84] transition hover:border-[#f8c4bb] hover:bg-[#fff5f3] hover:text-[#b34d3b]"
                onClick={logoutAdmin}
                type="button"
              >
                <LogOut size={14} /> Keluar
              </button>
            </div>
          </header>
        )}

        <Suspense fallback={<PageLoadingFallback />}>
        {(page === 'admin-login' || !adminAuthenticated) && (
          <AdminLogin
            onBack={() => {
              window.history.pushState({}, '', '/')
              setAreaAndPage('participant', 'welcome')
            }}
            onLogin={loginAdmin}
          />
        )}

        {page === 'admin-dashboard' && adminAuthenticated && (
          <AdminPage
            participants={participants}
            onBack={logoutAdmin}
            onOpenParticipants={() => setPage('participants')}
            onUpdateParticipant={updateParticipant}
            onAdd={() => {
              // Navigating to form is a participant-area action
              window.history.pushState({}, '', '/')
              setAreaAndPage('participant', 'form')
            }}
            onLogout={logoutAdmin}
          />
        )}

        {page === 'participants' && adminAuthenticated && (
          <ParticipantsPage
            participants={participants}
          onBack={() => setPage('admin-dashboard')}
            onAdd={() => {
              window.history.pushState({}, '', '/')
              setAreaAndPage('participant', 'form')
            }}
            onEdit={updateParticipant}
            onSelect={(p) => { setSelectedParticipant(p); setPage('detail') }}
            onViewIdCard={openIdCard}
          />
        )}

        {page === 'detail' && selectedParticipant && adminAuthenticated && (
          <ParticipantDetail
            onBack={() => setPage('participants')}
            onViewCertificate={(p) => openCertificate(p, 'detail')}
            participant={selectedParticipant}
          />
        )}

        {page === 'certificate' && selectedParticipant && adminAuthenticated && (
          <CertificatePage
            autoPrint={certificateAutoPrint}
            participant={selectedParticipant}
            onBack={() => setPage(certificateReturnPage)}
          />
        )}
        </Suspense>

        {page !== 'admin-login' && adminAuthenticated && <footer className="mx-auto flex w-full max-w-7xl justify-between border-t border-[#dbdfe3] px-6 py-5 text-xs text-[#626c75] lg:px-10">
          <span>© 2024 Pelindo Internship</span>
          <span>Data kamu kami jaga.</span>
        </footer>}
      </main>
    )
  }

  // ---------------------------------------------------------------------------
  // ── PARTICIPANT AREA (default) ───────────────────────────────────────────────
  // ---------------------------------------------------------------------------
  return (
    <main className={page === 'welcome' ? 'landing-app-shell' : 'relative min-h-screen overflow-hidden bg-[#f3f4f6] text-[#222c35]'}>
      <ToastViewport />
      {splashVisible && <div aria-hidden="true" className="initial-splash"><img alt="Pelindo Regional 1 Dumai" height={108} src="/pelindo-logo.webp" width={324} /></div>}
      {page !== 'participant-login' && page !== 'participant-register' && page !== 'participant-activation' && page !== 'participant-profile' && page !== 'participant' && (isLandingPage ? (
      <header className={landingHeaderBase}>
        <div className="relative mx-auto grid h-16 grid-cols-[1fr_auto] items-center gap-3 px-3 sm:px-6 lg:h-[4.5rem] lg:grid-cols-[1fr_auto_1fr] lg:px-7">
          <button aria-label="Kembali ke beranda" className="flex w-fit items-center gap-2.5 rounded-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" onClick={navigateToHome} type="button">
            <span className="rounded-md bg-white px-2 py-1.5">
              <img alt="Pelindo Regional 1 Dumai" className="block h-6 w-auto object-contain" height={108} src="/pelindo-logo.webp" width={324} />
            </span>
          </button>
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 rounded-full border border-white/30 bg-[#17384f]/45 p-1.5 shadow-[0_8px_24px_rgba(4,21,34,.16),inset_0_1px_0_rgba(255,255,255,.2)] backdrop-blur-xl backdrop-saturate-150 lg:flex">
            {landingSections.map((section) => {
              const isActive = activeLandingSection === section.id
              return <button aria-current={isActive ? 'location' : undefined} className={`relative rounded-full px-4 py-2 text-xs font-bold transition-colors duration-200 ${isActive ? 'text-white' : 'text-white/90 hover:bg-white/10 hover:text-white'}`} key={section.id} onClick={() => {
                if (section.id === 'absensi') { openAttendancePortal(); return }
                pendingLandingSection.current = section.id
                setActiveLandingSection(section.id)
                scrollToHomeSection(section.id)
              }} type="button">{isActive && <motion.span className="absolute inset-0 z-0 rounded-full bg-[#16466b] shadow-[0_3px_10px_rgba(5,24,39,.2)]" layoutId="landing-nav-active" transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 340, damping: 32, mass: .8 }} />}<span className="relative z-10">{section.label}</span></button>
            })}
          </nav>
          <div className="hidden items-center justify-self-end gap-4 lg:flex">
            <button className="rounded-full px-3 py-2 text-sm font-bold text-white/90 transition hover:text-white" onClick={openParticipantLogin} type="button">Portal Peserta</button>
            <button className="rounded-full bg-[#10293b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#16466b]" onClick={openParticipantRegistration} type="button">Buat akun peserta</button>
          </div>
          <button aria-expanded={mobileMenuOpen} aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'} className="grid h-10 w-10 place-items-center justify-self-end rounded-md border border-white/35 bg-white/12 text-white backdrop-blur-md lg:hidden" onClick={() => setMobileMenuOpen((open) => !open)} type="button">{mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}</button>
          {mobileMenuOpen && <div className="absolute left-4 right-4 top-[calc(100%-1px)] z-50 rounded-b-xl border border-t-0 border-[#dfe3e7] bg-white p-3 text-[#222c35] shadow-lg lg:hidden"><nav aria-label="Navigasi mobile" className="flex flex-col">{landingSections.map((section) => <button className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#526779] hover:bg-[#f3f4f6]" key={section.id} onClick={() => section.id === 'absensi' ? openAttendancePortal() : scrollToHomeSection(section.id)} type="button">{section.label}</button>)}</nav><div className="mt-2 grid gap-2 border-t border-[#dfe3e7] pt-3"><button className="rounded-lg border border-[#dfe3e7] px-4 py-3 text-sm font-bold text-[#16466b]" onClick={() => { setMobileMenuOpen(false); openParticipantLogin() }} type="button">Portal Peserta</button><button className="rounded-lg bg-[#16466b] px-4 py-3 text-sm font-bold text-white" onClick={() => { setMobileMenuOpen(false); openParticipantRegistration() }} type="button">Buat akun peserta</button><button className="rounded-lg px-4 py-3 text-left text-sm font-semibold text-[#526779]" onClick={() => { setMobileMenuOpen(false); openParticipantActivation() }} type="button">Aktivasi akun lama</button></div></div>}
        </div>
      </header>
      ) : (
      <header className={`${headerBase} ${headerScroll}`}>
        <BrandMark />
        <button
          aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
          className="grid h-10 w-10 place-items-center rounded-xl text-[#556d84] transition hover:bg-white hover:text-[#222c35] sm:hidden"
          onClick={() => setMobileMenuOpen((o) => !o)}
          type="button"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className={`${mobileMenuOpen ? 'absolute left-4 right-4 top-[calc(100%-4px)] flex' : 'hidden'} flex-col gap-1 rounded-2xl border p-2 sm:static sm:flex sm:flex-row sm:items-center sm:gap-4 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none ${menuSurface}`}>

          {/* Beranda with section dropdown */}
          <div className="relative" ref={homeMenuRef}>
            <div className="flex items-center">
              <button
                aria-label="Kembali ke beranda"
                className="flex flex-1 items-center rounded-l-lg px-3 py-2 text-left text-xs font-bold text-[#556d84] transition hover:bg-[#dbe7f3] hover:text-[#222c35] sm:text-center"
                onClick={navigateToHome}
                type="button"
              >
                Beranda
              </button>
              <button
                aria-expanded={homeDropdownOpen}
                aria-haspopup="menu"
                aria-label="Buka menu bagian beranda"
                className="flex items-center rounded-r-lg px-2 py-2 text-xs font-bold text-[#556d84] transition hover:bg-[#dbe7f3] hover:text-[#222c35]"
                onClick={() => setHomeDropdownOpen((o) => !o)}
                type="button"
              >
                <ChevronDown className={`transition-transform duration-200 ${homeDropdownOpen ? 'rotate-180' : ''}`} size={15} />
              </button>
            </div>
            <AnimatePresence>
              {homeDropdownOpen && (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  aria-label="Navigasi beranda"
                  className={`absolute left-0 top-[calc(100%+10px)] z-30 w-[min(350px,calc(100vw-2rem))] rounded-[24px] border p-2 sm:left-1/2 sm:-translate-x-1/2 ${dropdownSurface}`}
                  exit={{ opacity: 0, y: -8 }}
                  initial={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {homeSections.map((section) => (
                    <button
                      className="group flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-bold text-[#303e4c] transition hover:bg-[#dbe7f3] hover:text-[#222c35]"
                      key={section.id}
                      onClick={() => scrollToHomeSection(section.id)}
                      role="menuitem"
                      type="button"
                    >
                      <span className="transition-transform duration-200 group-hover:translate-x-1">{section.label}</span>
                      <ArrowRight className="text-[#5c8ab7] opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100" size={16} />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Peserta login/portal */}
          <button
            aria-label="Masuk sebagai peserta"
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition sm:text-center ${isLandingPage ? 'border border-[#16466b] bg-[#16466b] text-white hover:bg-[#103b5b]' : 'border border-[#dce4eb] bg-white text-[#2f5a84] hover:border-[#b8ccdd] hover:bg-[#eaf2f8]'}`}
            onClick={() => { setMobileMenuOpen(false); setHomeDropdownOpen(false); openParticipantLogin() }}
            type="button"
          >
            <Users size={15} /> Masuk
          </button>
        </div>
      </header>
      ))}

      {/* ── Page content ── */}
      <Suspense fallback={<PageLoadingFallback />}>
      {page === 'welcome' && <LandingHome onAdmin={() => { window.history.pushState({}, '', '/admin'); setAreaAndPage('admin', 'admin-login') }} onPortal={openParticipantLogin} onStart={openParticipantRegistration} participants={participants} />}

      {(page === 'participant-login' || page === 'participant-register' || page === 'participant-activation') && (
        <ParticipantLogin
          key={page}
          initialMode={page === 'participant-register' ? 'register' : page === 'participant-activation' ? 'activate' : 'login'}
          onAdminLogin={() => {
            window.history.pushState({}, '', '/admin')
            setAreaAndPage('admin', 'admin-login')
          }}
          onBack={navigateToHome}
          onLogin={startParticipantSession}
          onRequestActivation={openParticipantActivation}
          onRequestRegistration={openParticipantRegistration}
          onSwitchToLogin={openParticipantLogin}
          participants={participants}
        />
      )}

      {page === 'participant' && (
        activeParticipant
          ? <ParticipantPage onLogout={logoutParticipant} participant={activeParticipant} participantId={participantSession.participantId} />
          : (
            <ParticipantLogin
              initialMode="login"
              onAdminLogin={() => {
                window.history.pushState({}, '', '/admin')
                setAreaAndPage('admin', 'admin-login')
              }}
              onBack={navigateToHome}
              onLogin={startParticipantSession}
              participants={participants}
            />
          )
      )}

      {page === 'participant-profile' && participantSession?.userId && (
        <section className="page-shell max-w-3xl">
          <button
            className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-[#737a81] transition hover:text-[#222c35]"
            onClick={logoutParticipant}
            type="button"
          >
            <LogOut size={16} /> Keluar
          </button>
          <div className="mb-9 flex items-end justify-between gap-6">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#2f5a84]">
                <ClipboardList size={15} /> Tahap 2 dari 2
              </div>
              <h1 className="text-3xl font-extrabold tracking-[-0.05em] text-[#222c35]">Lengkapi data peserta</h1>
              <p className="mt-3 text-base text-[#757c83]">Akun {participantAccount?.email} berhasil dibuat. Lengkapi profil agar dapat menggunakan Portal Peserta.</p>
            </div>
            <div className="hidden items-center gap-2 text-right text-xs font-bold text-[#2f5a84] sm:flex">
              <CheckCircle2 size={17} /> Akun siap
            </div>
          </div>
          <InternshipForm initialEmail={participantAccount?.email || ''} onSubmit={handleCompleteProfile} />
        </section>
      )}

      {page === 'success' && (
        <SuccessState
          onBack={goToParticipantArea}
          onViewIdCard={() => openIdCard(selectedParticipant)}
          participant={selectedParticipant}
        />
      )}

      {page === 'id-card' && selectedParticipant && (
        <IdCardPage
          onBack={() => { window.history.pushState({}, '', '/'); setSelectedParticipant(null); setPage('welcome') }}
          onFinish={() => { window.history.pushState({}, '', '/'); setSelectedParticipant(null); setPage('welcome') }}
          participant={selectedParticipant}
        />
      )}

      {page === 'id-card-not-found' && selectedParticipant && (
        <section className="page-shell max-w-xl pt-20 text-center">
          <h1 className="text-4xl font-extrabold tracking-[-0.05em] text-[#1f2830]">ID Card tidak ditemukan.</h1>
          <p className="mt-4 text-base text-[#757c83]">Kode yang diminta tidak terdaftar dalam data peserta saat ini.</p>
          <button
            className="mt-8 inline-flex items-center justify-center rounded-xl bg-[#222c35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#303e4c]"
            onClick={() => { window.history.pushState({}, '', '/'); setPage('welcome') }}
            type="button"
          >
            Kembali ke beranda
          </button>
        </section>
      )}

      {page === 'certificate' && selectedParticipant && (
        <CertificatePage
          autoPrint={certificateAutoPrint}
          participant={selectedParticipant}
          onBack={() => setPage(certificateReturnPage)}
        />
      )}

      {page === 'certificates' && (
        <CertificateDirectory
          onBack={() => { window.history.pushState({}, '', '/'); setPage('welcome') }}
          participants={participants}
          onPreview={(p) => openCertificate(p, 'certificates')}
          onPrint={(p) => openCertificate(p, 'certificates', true)}
        />
      )}
      </Suspense>

      {page === 'welcome' ? <footer className="border-t border-[#dfe3e7] bg-white" id="kontak">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-8 md:grid-cols-[1fr_auto] md:items-center lg:px-10">
          <div><p className="text-lg font-extrabold tracking-[-0.04em] text-[#222c35]">PINTAR</p><p className="mt-2 max-w-lg text-sm leading-6 text-[#626c75]">Pelindo Internship &amp; Talent Administration Resource untuk pendataan dan administrasi peserta magang.</p></div>
          <nav aria-label="Navigasi footer" className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-[#526779]"><button className="hover:text-[#16466b]" onClick={openParticipantRegistration} type="button">Buat akun peserta</button><button className="hover:text-[#16466b]" onClick={openParticipantActivation} type="button">Aktivasi akun lama</button><button className="hover:text-[#16466b]" onClick={openParticipantLogin} type="button">Portal Peserta</button><button className="hover:text-[#16466b]" onClick={() => { window.history.pushState({}, '', '/admin'); setAreaAndPage('admin', 'admin-login') }} type="button">Admin</button><button className="hover:text-[#16466b]" onClick={openAttendancePortal} type="button">Absensi</button></nav>
          <div className="flex justify-between border-t border-[#dfe3e7] pt-4 text-xs text-[#626c75] md:col-span-2"><span>© 2026 Pelindo Internship</span><span>Data kamu kami jaga.</span></div>
        </div>
      </footer> : page !== 'participant-login' && page !== 'participant-register' && page !== 'participant-activation' && page !== 'participant-profile' && <footer className="mx-auto flex w-full max-w-7xl justify-between border-t border-[#dbdfe3] px-6 py-5 text-xs text-[#626c75] lg:px-10" id="kontak">
        <span>© 2024 Pelindo Internship</span>
        <span>Data kamu kami jaga.</span>
      </footer>}
    </main>
  )
}

export default App
