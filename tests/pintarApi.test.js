import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import {
  bootstrapPintarData,
  completeParticipantProfile,
  getCurrentParticipantAccount,
  loginParticipantAccount,
  PintarApiError,
  registerParticipantAccount,
  submitAttendanceScan,
} from '../src/services/pintarApi.js'
import { getPasswordValidationError } from '../src/features/auth/passwordPolicy.js'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('password policy', () => {
  it('accepts passwords of at least eight characters and longer values', () => {
    assert.equal(getPasswordValidationError('Pintar8!'), '')
    assert.equal(getPasswordValidationError('A much longer passphrase!'), '')
  })

  it('rejects short and common passwords without case sensitivity', () => {
    assert.equal(getPasswordValidationError('abc123'), 'Kata sandi minimal 8 karakter.')
    assert.equal(getPasswordValidationError('PASSWORD'), 'Kata sandi terlalu umum. Pilih kata sandi yang tidak mudah ditebak.')
  })
})

describe('PINTAR API client', () => {
  it('reads the API bootstrap without sending browser cache data', async () => {
    const responseData = { participants: [], authenticated: false, role: null }
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'http://127.0.0.1:8000/api/bootstrap')
      assert.equal(options.method, 'GET')
      assert.equal(options.body, undefined)
      return new Response(JSON.stringify(responseData), { status: 200 })
    }

    assert.deepEqual(
      await bootstrapPintarData(),
      responseData,
    )
  })

  it('preserves server attendance rejection reason and message', async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
      message: 'Absensi pulang baru tersedia setelah pukul 17:03 WIB.',
      reason: 'checkout-not-open',
    }), { status: 422 })

    await assert.rejects(
      submitAttendanceScan('MAGANG-001', 12),
      (error) => {
        assert.ok(error instanceof PintarApiError)
        assert.equal(error.reason, 'checkout-not-open')
        assert.equal(error.status, 422)
        assert.match(error.message, /17:03 WIB/)
        return true
      },
    )
  })

  it('reports an unavailable API instead of returning a success-shaped fallback', async () => {
    globalThis.fetch = async () => { throw new Error('connection refused') }

    await assert.rejects(
      bootstrapPintarData(),
      (error) => {
        assert.ok(error instanceof PintarApiError)
        assert.match(error.message, /MySQL dan Laravel API berjalan/)
        return true
      },
    )
  })

  it('creates an account before requesting the authenticated participant profile', async () => {
    const calls = []
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options })
      if (url.endsWith('/auth/csrf-cookie')) return new Response(null, { status: 204 })
      if (url.endsWith('/auth/register')) {
        return new Response(JSON.stringify({ user: { id: '1', email: 'peserta@example.test' }, participant: null }), { status: 201 })
      }
      if (url.endsWith('/auth/profile')) {
        return new Response(JSON.stringify({ user: { id: '1', email: 'peserta@example.test' }, participant: { id: 'participant-1' } }), { status: 201 })
      }
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: { id: '1', email: 'peserta@example.test' }, participant: null }), { status: 200 })
      }
      throw new Error(`Unexpected request: ${url}`)
    }

    await registerParticipantAccount({
      email: 'peserta@example.test',
      password: 'SandiPeserta123!',
      passwordConfirmation: 'SandiPeserta123!',
    })
    await completeParticipantProfile({ name: 'Peserta Uji' })
    const account = await getCurrentParticipantAccount()

    assert.equal(calls[0].url, 'http://127.0.0.1:8000/api/auth/csrf-cookie')
    assert.equal(calls[1].url, 'http://127.0.0.1:8000/api/auth/register')
    assert.equal(calls[1].options.credentials, 'include')
    assert.equal(JSON.parse(calls[1].options.body).password_confirmation, 'SandiPeserta123!')
    assert.equal(calls[2].url, 'http://127.0.0.1:8000/api/auth/csrf-cookie')
    assert.equal(calls[3].url, 'http://127.0.0.1:8000/api/auth/profile')
    assert.equal(calls[4].url, 'http://127.0.0.1:8000/api/auth/me')
    assert.equal(account.user.email, 'peserta@example.test')
  })

  it('exposes an invalid server login reason for legacy account transition', async () => {
    globalThis.fetch = async (url) => {
      if (url.endsWith('/auth/csrf-cookie')) return new Response(null, { status: 204 })
      if (url.endsWith('/auth/login')) {
        return new Response(JSON.stringify({
          message: 'Email atau kata sandi tidak sesuai.',
          reason: 'invalid-credentials',
        }), { status: 422 })
      }
      throw new Error(`Unexpected request: ${url}`)
    }

    await assert.rejects(
      loginParticipantAccount({ email: 'peserta@example.test', password: 'SandiLama123!' }),
      (error) => {
        assert.ok(error instanceof PintarApiError)
        assert.equal(error.reason, 'invalid-credentials')
        return true
      },
    )
  })
})
