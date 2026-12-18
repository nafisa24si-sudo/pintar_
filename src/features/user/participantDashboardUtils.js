const JAKARTA_TZ = 'Asia/Jakarta'

export function toJakartaDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return `${map.year}-${map.month}-${map.day}`
}

function parseYmdUtc(ymd) {
  if (typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null
  const [y, m, d] = ymd.split('-').map(Number)
  const ms = Date.UTC(y, m - 1, d)
  const check = new Date(ms)
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null
  return ms
}

export function computeInternshipProgress(startDate, endDate, now = new Date()) {
  const startMs = parseYmdUtc(startDate)
  const endMs = parseYmdUtc(endDate)
  const todayYmd = toJakartaDateString(now)
  const todayMs = parseYmdUtc(todayYmd)

  if (startMs === null || endMs === null || todayMs === null || endMs < startMs) {
    return { percent: 0, status: 'invalid', label: 'Periode belum tersedia', remainingDays: null }
  }

  const dayMs = 86_400_000
  if (todayMs < startMs) {
    const remainingDays = Math.ceil((endMs - startMs) / dayMs) + 1
    return { percent: 0, status: 'not-started', label: 'Belum dimulai', remainingDays }
  }
  if (todayMs > endMs) {
    return { percent: 100, status: 'completed', label: 'Selesai', remainingDays: 0 }
  }

  const totalDays = Math.max(1, Math.round((endMs - startMs) / dayMs) + 1)
  const elapsedDays = Math.round((todayMs - startMs) / dayMs) + 1
  const percent = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)))
  const remainingDays = Math.max(0, Math.round((endMs - todayMs) / dayMs))

  return { percent, status: 'ongoing', label: 'Sedang berlangsung', remainingDays }
}

function belongsToParticipant(record, participant) {
  if (!participant) return false
  const pid = participant.id ? String(participant.id) : ''
  const pcode = participant.participantCode ? String(participant.participantCode) : ''
  const rpid = record.participantId ? String(record.participantId) : ''
  const rident = record.participantIdentifier ? String(record.participantIdentifier) : ''
  return (pid && (rpid === pid || rident === pid)) || (pcode && rident === pcode)
}

export function computeParticipantStats({ participant, records = [], requests = [], now = new Date() }) {
  const ownRecords = records.filter((r) => belongsToParticipant(r, participant))
  const validDates = new Set(
    ownRecords
      .filter((r) => r.date && r.status !== 'cabut' && r.status !== 'tidak-hadir')
      .map((r) => r.date),
  )

  const ownRequests = requests.filter((req) => belongsToParticipant(req, participant))
  const totalIzin = ownRequests.filter((req) => req.status === 'approved' && req.type === 'izin').length
  const totalSakit = ownRequests.filter((req) => req.status === 'approved' && req.type === 'sakit').length

  const progress = computeInternshipProgress(participant?.startDate, participant?.endDate, now)

  return {
    totalHadir: validDates.size,
    totalIzin,
    totalSakit,
    remainingDays: progress.remainingDays,
    progress,
  }
}

export function getRecentAttendance(records = [], participant, limit = 5) {
  const ownRecords = records.filter((r) => belongsToParticipant(r, participant) && r.date)
  const byDate = new Map()

  for (const rec of ownRecords) {
    const existing = byDate.get(rec.date) || {
      date: rec.date,
      checkInAt: null,
      checkOutAt: null,
      status: rec.status || null,
    }
    if (rec.type === 'check-in' || rec.checkInAt) {
      existing.checkInAt = rec.recordedAt || rec.checkInAt || existing.checkInAt
    }
    if (rec.type === 'check-out' || rec.checkOutAt) {
      existing.checkOutAt = rec.recordedAt || rec.checkOutAt || existing.checkOutAt
    }
    if (rec.status) {
      existing.status = rec.status
    }
    byDate.set(rec.date, existing)
  }

  return Array.from(byDate.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
}

export function getLatestLeaveRequest(requests = [], participant) {
  const own = requests.filter((req) => belongsToParticipant(req, participant))
  if (!own.length) return null
  return [...own].sort((a, b) => String(b.submittedAt || b.date || '').localeCompare(String(a.submittedAt || a.date || '')))[0]
}
