import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ATTENDANCE_STORAGE_KEY,
  evaluateAttendanceRecords,
  getParticipantAttendanceSummary,
  getParticipantDayAttendance,
  isAttendanceCheckOutAvailable,
  readAttendanceRecords,
  recordAttendance,
  replaceAttendanceRecords,
} from '../src/components/attendanceUtils.js'

const participant = { id: 'participant-1', participantCode: 'MAGANG-001', name: 'Peserta Uji' }

function atWib(date, time) {
  return new Date(`${date}T${time}:00+07:00`)
}

function createStorage(records = []) {
  const values = new Map([[ATTENDANCE_STORAGE_KEY, JSON.stringify(records)]])
  return {
    getItem(key) {
      return values.get(key) ?? null
    },
    setItem(key, value) {
      values.set(key, value)
    },
  }
}

function checkIn(storage, date, time) {
  return recordAttendance(participant, {
    type: 'check-in',
    timestamp: atWib(date, time),
    storage,
  })
}

describe('attendance schedule boundaries in WIB', () => {
  it('replaces attendance cache only with a valid record list', () => {
    const storage = createStorage()
    const records = [{ id: 'server-record', type: 'check-in' }]

    assert.deepEqual(replaceAttendanceRecords(records, storage), { ok: true })
    assert.deepEqual(JSON.parse(storage.getItem(ATTENDANCE_STORAGE_KEY)), records)
    assert.deepEqual(replaceAttendanceRecords(null, storage), { ok: false, reason: 'invalid-records' })
  })

  it('1. Monday 07:44 records Hadir', () => {
    const result = checkIn(createStorage(), '2026-02-02', '07:44')
    assert.equal(result.ok, true)
    assert.equal(result.record.status, 'on-time')
  })

  it('2. Monday 07:45 records Hadir at the exact boundary', () => {
    const result = checkIn(createStorage(), '2026-02-02', '07:45')
    assert.equal(result.ok, true)
    assert.equal(result.record.status, 'on-time')
  })

  it('3. Monday 07:46 records Terlambat', () => {
    const result = checkIn(createStorage(), '2026-02-02', '07:46')
    assert.equal(result.ok, true)
    assert.equal(result.record.status, 'late')
  })

  it('4. Thursday 17:02 rejects Check-out', () => {
    const storage = createStorage()
    checkIn(storage, '2026-02-05', '07:44')
    const result = recordAttendance(participant, {
      type: 'check-out',
      timestamp: atWib('2026-02-05', '17:02'),
      storage,
    })
    assert.equal(result.ok, false)
    assert.equal(result.reason, 'checkout-not-open')
  })

  it('5. Thursday 17:03 enables Check-out', () => {
    assert.equal(isAttendanceCheckOutAvailable(atWib('2026-02-05', '17:03')), true)
  })

  it('6. Friday 07:30 records Hadir', () => {
    const result = checkIn(createStorage(), '2026-02-06', '07:30')
    assert.equal(result.ok, true)
    assert.equal(result.record.status, 'on-time')
  })

  it('7. Friday 07:31 records Terlambat', () => {
    const result = checkIn(createStorage(), '2026-02-06', '07:31')
    assert.equal(result.ok, true)
    assert.equal(result.record.status, 'late')
  })

  it('8. Friday 16:29 keeps Check-out unavailable', () => {
    assert.equal(isAttendanceCheckOutAvailable(atWib('2026-02-06', '16:29')), false)
  })

  it('9. Friday 16:30 enables Check-out', () => {
    assert.equal(isAttendanceCheckOutAvailable(atWib('2026-02-06', '16:30')), true)
  })

  it('10. A checked-in participant remains pending before Check-out time', () => {
    const storage = createStorage()
    checkIn(storage, '2026-02-05', '07:44')
    const now = atWib('2026-02-05', '17:02')
    const day = getParticipantDayAttendance(
      participant,
      readAttendanceRecords(storage),
      now,
      now,
    )
    assert.equal(day.finalStatus, 'pending')
    assert.equal(day.canCheckOut, false)
  })

  it('11. Check-out sets Selesai without changing the original Check-in status', () => {
    const storage = createStorage()
    const checkInResult = checkIn(storage, '2026-02-05', '07:44')
    const result = recordAttendance(participant, {
      type: 'check-out',
      timestamp: atWib('2026-02-05', '17:03'),
      storage,
    })
    const records = readAttendanceRecords(storage)
    const day = getParticipantDayAttendance(participant, records, atWib('2026-02-05', '18:00'), atWib('2026-02-05', '18:00'))
    assert.equal(result.ok, true)
    assert.equal(day.finalStatus, 'selesai')
    assert.equal(records.find((record) => record.id === checkInResult.record.id).status, 'on-time')
    assert.equal(records.find((record) => record.type === 'check-in').finalStatus, 'selesai')
  })

  it('12. No Check-out is marked Cabut only at midnight WIB the following day', () => {
    const storage = createStorage()
    checkIn(storage, '2026-02-05', '07:46')
    const beforeCutoff = atWib('2026-02-05', '23:59')
    const pending = getParticipantDayAttendance(
      participant,
      readAttendanceRecords(storage),
      atWib('2026-02-05', '12:00'),
      beforeCutoff,
    )
    assert.equal(pending.finalStatus, 'pending')

    const cutoff = atWib('2026-02-06', '00:00')
    const evaluation = evaluateAttendanceRecords(cutoff, storage)
    assert.equal(evaluation.ok, true)
    assert.equal(evaluation.records[0].finalStatus, 'cabut')
    assert.equal(evaluation.records[0].status, 'late')
  })

  it('13. Reopening with persisted records keeps the evaluated final status', () => {
    const storage = createStorage([{
      id: 'legacy-check-in',
      participantId: participant.id,
      participantIdentifier: participant.participantCode,
      participantCode: participant.participantCode,
      date: '2026-02-05',
      scannedAt: atWib('2026-02-05', '07:46').toISOString(),
      type: 'check-in',
      status: 'recorded',
    }])
    evaluateAttendanceRecords(atWib('2026-02-06', '00:00'), storage)
    const reopenedRecords = readAttendanceRecords(storage)
    const day = getParticipantDayAttendance(
      participant,
      reopenedRecords,
      atWib('2026-02-05', '12:00'),
      atWib('2026-02-06', '08:00'),
    )
    assert.equal(day.finalStatus, 'cabut')
    assert.equal(day.checkInStatus, 'late')
    assert.equal(reopenedRecords[0].finalStatus, 'cabut')
  })

  it('14. Duplicate Check-in and Check-out attempts are rejected', () => {
    const storage = createStorage()
    assert.equal(checkIn(storage, '2026-02-05', '07:44').ok, true)
    const duplicateCheckIn = recordAttendance(participant, {
      type: 'check-in',
      timestamp: atWib('2026-02-05', '07:45'),
      storage,
    })
    assert.equal(duplicateCheckIn.reason, 'duplicate')

    assert.equal(recordAttendance(participant, {
      type: 'check-out',
      timestamp: atWib('2026-02-05', '17:03'),
      storage,
    }).ok, true)
    const duplicateCheckOut = recordAttendance(participant, {
      type: 'check-out',
      timestamp: atWib('2026-02-05', '17:04'),
      storage,
    })
    assert.equal(duplicateCheckOut.reason, 'duplicate')
  })

  it('15. Saturday and Sunday have no attendance schedule or records', () => {
    const storage = createStorage()
    for (const date of ['2026-02-07', '2026-02-08']) {
      const result = checkIn(storage, date, '08:00')
      assert.equal(result.ok, false)
      assert.equal(result.reason, 'non-working-day')
    }
    assert.equal(readAttendanceRecords(storage).length, 0)
  })

  it('16. Check-out records do not inflate participant attendance totals', () => {
    const storage = createStorage()
    checkIn(storage, '2026-02-05', '07:44')
    recordAttendance(participant, {
      type: 'check-out',
      timestamp: atWib('2026-02-05', '17:03'),
      storage,
    })
    const summary = getParticipantAttendanceSummary({
      ...participant,
      startDate: '2026-02-05',
      endDate: '2026-02-05',
    }, readAttendanceRecords(storage), [], atWib('2026-02-05', '18:00'))
    assert.equal(summary.attendedDays, 1)
    assert.equal(summary.onTime, 1)
    assert.equal(summary.late, 0)
  })
})
