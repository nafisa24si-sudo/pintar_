const isLocalBrowser = typeof window !== 'undefined'
  && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
const defaultApiBaseUrl = isLocalBrowser
  ? `http://${window.location.hostname}:8000/api`
  : (typeof window !== 'undefined' ? `${window.location.origin}/api` : 'http://127.0.0.1:8000/api')
const apiBaseUrl = (import.meta.env?.VITE_API_BASE_URL || defaultApiBaseUrl).replace(/\/+$/, '')
const READ_RETRY_LIMIT = 2
const REQUEST_TIMEOUT_MS = 15_000
const runtimeSetTimeout = typeof window !== 'undefined' ? window.setTimeout.bind(window) : setTimeout
const runtimeClearTimeout = typeof window !== 'undefined' ? window.clearTimeout.bind(window) : clearTimeout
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
  const canRetry = method === 'GET'
  let response
  let lastError
  for (let attempt = 0; attempt < (canRetry ? READ_RETRY_LIMIT : 1); attempt += 1) {
    const controller = new AbortController()
    const timeoutId = runtimeSetTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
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
        signal: controller.signal,
        ...(body ? { body: JSON.stringify(body) } : {}),
      })
      if (response.ok || !canRetry || ![408, 425, 429, 500, 502, 503, 504].includes(response.status)) break
    } catch (error) {
      lastError = error
      if (!canRetry || attempt === READ_RETRY_LIMIT - 1) break
    } finally {
      runtimeClearTimeout(timeoutId)
    }
    await new Promise((resolve) => runtimeSetTimeout(resolve, 400 * (attempt + 1)))
  }
  if (!response) {
    throw new PintarApiError(
      `API PINTAR tidak dapat dihubungi. Pastikan MySQL dan Laravel API berjalan. ${lastError instanceof Error ? lastError.message : String(lastError || '')}`,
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

export function requestPasswordReset(email) {
  return request('/auth/forgot-password', {
    method: 'POST',
    csrf: true,
    body: { email },
  })
}

export function changePassword({ currentPassword, password, passwordConfirmation }) {
  return request('/auth/password', {
    method: 'POST',
    csrf: true,
    body: { current_password: currentPassword, password, password_confirmation: passwordConfirmation },
  })
}

export function resetPassword({ email, token, password, passwordConfirmation }) {
  return request('/auth/reset-password', {
    method: 'POST',
    csrf: true,
    body: { email, token, password, password_confirmation: passwordConfirmation },
  })
}

export function verifyMfaLogin(code) {
  return request('/auth/mfa/login', { method: 'POST', csrf: true, body: { code } })
}

export function startMfaEnrollment() {
  return request('/auth/mfa/enroll/start', { method: 'POST', csrf: true })
}

export function confirmMfaEnrollment(code) {
  return request('/auth/mfa/enroll/confirm', { method: 'POST', csrf: true, body: { code } })
}

export function disableMfa({ currentPassword, code }) {
  return request('/auth/mfa/disable', { method: 'POST', csrf: true, body: { current_password: currentPassword, code } })
}

export function regenerateMfaRecoveryCodes({ currentPassword, code }) {
  return request('/auth/mfa/recovery-codes', { method: 'POST', csrf: true, body: { current_password: currentPassword, code } })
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
    csrf: true,
    body: { participant },
  })
  return result.participant
}

export function submitAttendanceScan(participantIdentifier, location) {
  return request('/attendance/scan', {
    method: 'POST',
    csrf: true,
    body: {
      participantIdentifier,
      latitude: location.latitude,
      longitude: location.longitude,
      accuracyMeters: location.accuracyMeters,
    },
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
