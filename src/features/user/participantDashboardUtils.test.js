import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  computeInternshipProgress,
  computeParticipantStats,
  getLatestLeaveRequest,
  getRecentAttendance,
} from './participantDashboardUtils.js'

describe('participantDashboardUtils', () => {
  it('computes internship progress for not-started, ongoing, completed, and invalid dates', () => {
    const notStarted = computeInternshipProgress('2026-12-20', '2026-12-30', new Date('2026-12-18T08:00:00+07:00'))
    assert.equal(notStarted.status, 'not-started')
    assert.equal(notStarted.percent, 0)

    const ongoing = computeInternshipProgress('2026-12-01', '2026-12-10', new Date('2026-12-05T08:00:00+07:00'))
    assert.equal(ongoing.status, 'ongoing')
    assert.equal(ongoing.percent, 50)
    assert.equal(ongoing.remainingDays, 5)

    const completed = computeInternshipProgress('2026-11-01', '2026-11-30', new Date('2026-12-18T08:00:00+07:00'))
    assert.equal(completed.status, 'completed')
    assert.equal(completed.percent, 100)
    assert.equal(completed.remainingDays, 0)

    const invalid = computeInternshipProgress('', '2026-11-30', new Date('2026-12-18T08:00:00+07:00'))
    assert.equal(invalid.status, 'invalid')
    assert.equal(invalid.remainingDays, null)
  })

  it('isolates participant stats and counts unique attendance dates', () => {
    const participant = { id: 'p-1', participantCode: 'P-001', startDate: '2026-12-01', endDate: '2026-12-31' }
    const records = [
      { participantId: 'p-1', date: '2026-12-10', type: 'check-in', status: 'hadir-tepat-waktu' },
      { participantId: 'p-1', date: '2026-12-10', type: 'check-out', status: 'selesai' },
      { participantId: 'p-2', date: '2026-12-11', type: 'check-in', status: 'hadir-tepat-waktu' },
    ]
    const requests = [
      { participantId: 'p-1', type: 'izin', status: 'approved', date: '2026-12-12' },
      { participantId: 'p-1', type: 'sakit', status: 'pending', date: '2026-12-13' },
      { participantId: 'p-2', type: 'sakit', status: 'approved', date: '2026-12-14' },
    ]

    const stats = computeParticipantStats({
      participant,
      records,
      requests,
      now: new Date('2026-12-18T08:00:00+07:00'),
    })
    assert.equal(stats.totalHadir, 1)
    assert.equal(stats.totalIzin, 1)
    assert.equal(stats.totalSakit, 0)
    assert.equal(stats.remainingDays, 13)
  })

  it('returns recent attendance sorted newest first and latest leave request', () => {
    const participant = { id: 'p-1' }
    const recent = getRecentAttendance([
      { participantId: 'p-1', date: '2026-12-01', type: 'check-in', recordedAt: '2026-12-01T07:30:00+07:00' },
      { participantId: 'p-1', date: '2026-12-03', type: 'check-in', recordedAt: '2026-12-03T07:35:00+07:00' },
    ], participant, 5)
    assert.equal(recent.length, 2)
    assert.equal(recent[0].date, '2026-12-03')

    const latest = getLatestLeaveRequest([
      { participantId: 'p-1', type: 'izin', status: 'approved', submittedAt: '2026-12-01T09:00:00Z' },
      { participantId: 'p-1', type: 'sakit', status: 'pending', submittedAt: '2026-12-05T09:00:00Z' },
    ], participant)
    assert.equal(latest?.type, 'sakit')
  })
})
