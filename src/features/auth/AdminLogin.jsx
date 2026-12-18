import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useState } from 'react'
import { LoginVisual } from '../../components/LoginVisual'
import { showToast } from '../../components/toastEvents'
import { loginAdminAccount, verifyMfaLogin } from '../../services/pintarApi'

/**
 * Login form dipakai di area Admin dan area Absensi.
 *
 * Props:
 *   onBack        – tombol kembali
 *   onLogin       – dipanggil saat login berhasil
 *   title         – judul halaman (default: 'Masuk sebagai Admin')
 *   description   – subjudul (default: '...')
 *   eyebrow       – label kecil di atas judul (default: 'Area Admin')
 *   submitLabel   – teks tombol submit (default: 'Masuk')
 *   accentFrom    – warna gradient dari (default: '#123c63')
 *   accentTo      – warna gradient ke (default: '#1e5c8a')
 */
export function AdminLogin({
  onBack,
  onLogin,
  title = 'Masuk sebagai Admin',
  description = 'Gunakan akun admin untuk mengakses dashboard.',
  eyebrow = 'Area Admin',
  submitLabel = 'Masuk',
  accentFrom = '#123c63',
  accentTo = '#1e5c8a',
}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [mfaRequired, setMfaRequired] = useState(false)
  const [mfaCode, setMfaCode] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      if (mfaRequired) {
        await verifyMfaLogin(mfaCode.trim())
      } else {
        await loginAdminAccount({ email: username.trim(), password })
      }
      setError('')
      onLogin()
    } catch (loginError) {
      if (loginError?.reason === 'mfa-required') {
        setMfaRequired(true)
        setError('Masukkan kode dari aplikasi authenticator atau recovery code.')
        return
      }
      const message = loginError instanceof Error ? loginError.message : 'Email atau kata sandi tidak sesuai.'
      setError(message)
      showToast(message, 'error')
    }
  }

  return (
    <LoginVisual
      accentFrom={accentFrom}
      accentTo={accentTo}
      description={description}
      eyebrow={eyebrow}
      mode={eyebrow === 'Area Absensi' ? 'attendance' : 'admin'}
      onBack={onBack}
      title={title}
    >
      <form className="login-form" onSubmit={handleSubmit}>
        <div className="login-fields">
          {!mfaRequired && <label className="block text-sm font-bold text-[#344a5f]">
            Email
            <input
              autoComplete="email"
              className="mt-2 w-full rounded-full border border-[#dfe3e7] bg-[#f9fbfc] px-5 py-3.5 text-sm text-[#222c35] outline-none transition-colors duration-150 focus:border-[#4f7dab] focus:bg-white focus:ring-2 focus:ring-[#4f7dab]/20"
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin@pintar.local"
              required
              type="text"
              value={username}
            />
          </label>}
          {mfaRequired && <label className="block text-sm font-bold text-[#344a5f]">Kode MFA
            <input autoComplete="one-time-code" className="mt-2 w-full rounded-full border border-[#dfe3e7] bg-[#f9fbfc] px-5 py-3.5 text-sm tracking-[0.3em] text-[#222c35] outline-none focus:border-[#4f7dab] focus:bg-white focus:ring-2 focus:ring-[#4f7dab]/20" inputMode="numeric" onChange={(e) => setMfaCode(e.target.value)} placeholder="123456 atau recovery code" required value={mfaCode} />
          </label>}
          <label className="block text-sm font-bold text-[#344a5f]">
            Password
            <span className="relative block">
              <input
                autoComplete="current-password"
                className="mt-2 w-full rounded-full border border-[#dfe3e7] bg-[#f9fbfc] px-5 py-3.5 pr-12 text-sm text-[#222c35] outline-none transition-colors duration-150 focus:border-[#4f7dab] focus:bg-white focus:ring-2 focus:ring-[#4f7dab]/20"
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata sandi admin"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#526779] hover:bg-[#e8f1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f7dab]" onClick={() => setShowPassword((shown) => !shown)} type="button">
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
        </div>

        {error && (
          <p className="login-error" role="alert">{error}</p>
        )}

        {eyebrow === 'Area Admin' && !mfaRequired && <p className="rounded-xl border border-[#dfe3e7] bg-[#f9fbfc] px-4 py-3 text-xs leading-5 text-[#526779]" role="note">Gunakan email dan kata sandi akun administrator yang dibuat di server.</p>}

        <button className="login-submit" type="submit">
          <LogIn size={17} /> {mfaRequired ? 'Verifikasi MFA' : submitLabel}
        </button>
      </form>
    </LoginVisual>
  )
}
