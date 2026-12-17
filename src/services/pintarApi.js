const apiHost = typeof window !== 'undefined' && window.location.hostname
  ? window.location.hostname
  : '127.0.0.1'
const apiBaseUrl = (import.meta.env?.VITE_API_BASE_URL || `http://${apiHost}:8000/api`).replace(/\/+$/, '')
let csrfCookieRequest

export class PintarApiError extends Error {
  constructor(message, { reason = '', status = 0 } = {}) {
    super(message)
    this.name = 'PintarApiError'
    this.reason = reason
    this.status = status
  }
}

function readXsrfToken() {
  if (typeof document === 'undefined') return ''
  const cookie = document.cookie.split('; ').find((value) => value.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : ''
}

async function ensureCsrfCookie() {
  if (!csrfCookieRequest) {
    csrfCookieRequest = fetch(`${apiBaseUrl}/auth/csrf-cookie`, {
      headers: { Accept: 'application/json' },
      credentials: 'include',
    }).then((response) => {
      if (!response.ok) {
        throw new PintarApiError('Token keamanan sesi tidak dapat disiapkan.', { status: response.status })
      }
    }).finally(() => {
      csrfCookieRequest = undefined
    })
  }

  return csrfCookieRequest
}

async function request(path, { method = 'GET', body, csrf = false } = {}) {
  let response
  try {
    if (csrf) await ensureCsrfCookie()
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(csrf && readXsrfToken() ? { 'X-XSRF-TOKEN': readXsrfToken() } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      credentials: 'include',
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch (error) {
    throw new PintarApiError(
      `API PINTAR tidak dapat dihubungi. Pastikan MySQL dan Laravel API berjalan. ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new PintarApiError('API PINTAR mengirim respons yang tidak dapat dibaca.', { status: response.status })
  }

  if (!response.ok) {
    const validationMessage = payload.errors
      ? Object.values(payload.errors).flat().find((message) => typeof message === 'string')
      : null
    throw new PintarApiError(payload.message || validationMessage || 'Permintaan ke API PINTAR gagal.', {
      reason: payload.reason || '',
      status: response.status,
    })
  }

  return payload
}

export function bootstrapPintarData() {
  return request('/bootstrap')
}

export function loginAdminAccount({ email, password }) {
  return request('/auth/admin-login', {
    method: 'POST',
    csrf: true,
    body: { email, password },
  })
}

export function registerParticipantAccount({ email, password, passwordConfirmation }) {
  return request('/auth/register', {
    method: 'POST',
    csrf: true,
    body: { email, password, password_confirmation: passwordConfirmation },
  })
}

export function loginParticipantAccount({ email, password }) {
  return request('/auth/login', {
    method: 'POST',
    csrf: true,
    body: { email, password },
  })
}

export function getCurrentParticipantAccount() {
  return request('/auth/me')
}

export function logoutParticipantAccount() {
  return request('/auth/logout', { method: 'POST', csrf: true })
}

export function logoutAdminAccount() {
  return request('/auth/logout', { method: 'POST', csrf: true })
}

export function completeParticipantProfile(participant) {
  return request('/auth/profile', {
    method: 'POST',
    csrf: true,
    body: { participant },
  })
}

export async function updateParticipant(participant) {
  const result = await request(`/participants/${encodeURIComponent(participant.id)}`, {
    method: 'PUT',
    body: { participant },
  })
  return result.participant
}

export function submitAttendanceScan(participantIdentifier, distanceMeters) {
  return request('/attendance/scan', {
    method: 'POST',
    body: { participantIdentifier, distanceMeters },
  })
}

export function getAttendanceRecords() {
  return request('/attendance')
}

export function getLeaveRequests() {
  return request('/leave-requests')
}

export function submitLeaveRequest(leaveRequest) {
  return request('/leave-requests', { method: 'POST', csrf: true, body: leaveRequest })
}

export function reviewLeaveRequest(requestId, status, reviewNote = '') {
  return request(`/leave-requests/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    csrf: true,
    body: { status, reviewNote },
  })
}
