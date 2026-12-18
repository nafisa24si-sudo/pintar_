import { useState } from 'react'
import { Eye, EyeOff, KeyRound, LogIn } from 'lucide-react'
import {
  loginParticipantAccount,
  registerParticipantAccount,
  requestPasswordReset,
  resetPassword,
} from '../../services/pintarApi'
import { LoginVisual } from '../../components/LoginVisual'
import { showToast } from '../../components/toastEvents'
import { getPasswordValidationError } from './passwordPolicy'

const fieldClass = 'mt-2 w-full rounded-full border border-[#dfe3e7] bg-[#f9fbfc] px-5 py-3.5 text-sm text-[#222c35] outline-none transition-colors duration-150 focus:border-[#4f7dab] focus:bg-white focus:ring-2 focus:ring-[#4f7dab]/20'

export function ParticipantLogin({ participants, onLogin, onBack, initialMode = 'login', onRequestActivation, onRequestRegistration, onSwitchToLogin }) {
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get('token') || '')

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (mode === 'forgot') {
      setBusy(true)
      try {
        await requestPasswordReset(email)
        setError('')
        showToast('Jika email terdaftar, instruksi pemulihan akan dikirimkan.', 'success')
        setMode('login')
      } catch (submitError) {
        setError(submitError instanceof Error ? submitError.message : 'Permintaan pemulihan gagal.')
      } finally {
        setBusy(false)
      }
      return
    }
    if (mode === 'reset') {
      setBusy(true)
      try {
        await resetPassword({ email, token: resetToken, password, passwordConfirmation })
        setError('')
        showToast('Kata sandi berhasil diatur ulang. Silakan masuk.', 'success')
        setMode('login')
        setPassword('')
        setPasswordConfirmation('')
      } catch (submitError) {
        setError(submitError instanceof Error ? submitError.message : 'Kata sandi gagal diatur ulang.')
      } finally {
        setBusy(false)
      }
      return
    }
    if (mode === 'register') {
      const passwordError = getPasswordValidationError(password)
      if (passwordError) {
        setError(passwordError)
        return
      }
      if (password !== passwordConfirmation) {
        setError('Konfirmasi kata sandi tidak sama.')
        return
      }
    }
    setBusy(true)
    try {
      let account
      if (mode === 'register') {
        account = await registerParticipantAccount({ email, password, passwordConfirmation })
      } else {
        if (mode === 'activate') throw new Error('Aktivasi akun lama dinonaktifkan karena PINTAR menggunakan database baru yang kosong. Buat akun baru untuk melanjutkan.')
        account = await loginParticipantAccount({ email, password })
      }

      onLogin(account)
      showToast(mode === 'register'
        ? 'Akun berhasil dibuat. Lengkapi data peserta untuk melanjutkan.'
        : mode === 'activate'
          ? 'Akun lama berhasil diaktifkan.'
          : 'Berhasil masuk ke Portal Peserta.', 'success')
      setPassword('')
      setPasswordConfirmation('')
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : 'Proses akun gagal. Coba kembali.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <LoginVisual
      accentFrom="#123c63"
      accentTo="#2f6d9d"
      description={mode === 'login'
        ? 'Masuk menggunakan akun peserta yang sudah dibuat.'
        : mode === 'register'
          ? 'Buat akun terlebih dahulu, lalu lengkapi data peserta di tahap berikutnya.'
          : 'Tautkan akun lama ke data peserta yang sudah tercatat.'}
      eyebrow="Portal peserta magang"
      mode="participant"
      participants={participants}
      onBack={onBack}
      title={mode === 'login' ? 'Selamat datang kembali' : mode === 'register' ? 'Buat Akun Peserta' : mode === 'forgot' ? 'Lupa Kata Sandi' : mode === 'reset' ? 'Atur Ulang Kata Sandi' : 'Aktivasi Akun Lama'}
      flow={mode}
    >
      <form className="login-form" onSubmit={submit}>
        <div className="login-fields">
          {mode !== 'forgot' && mode !== 'reset' && <label className="block text-sm font-bold text-[#344a5f]">
            Email peserta
            <input
              autoComplete="email"
              className={fieldClass}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
              type="email"
              value={email}
            />
          </label>}
          <label className="block text-sm font-bold text-[#344a5f]">
            {mode === 'register' ? 'Buat kata sandi' : mode === 'activate' ? 'Buat kata sandi baru' : 'Kata sandi'}
            <span className="relative block">
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className={`${fieldClass} pr-12`}
                minLength={8}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#526779] transition hover:bg-[#e8f1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f7dab]" onClick={() => setShowPassword((visible) => !visible)} type="button">
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
          {(mode === 'register' || mode === 'reset') && (
            <label className="block text-sm font-bold text-[#344a5f]">
              Ulangi kata sandi
              <input
                autoComplete="new-password"
                className={fieldClass}
                minLength={8}
                onChange={(event) => setPasswordConfirmation(event.target.value)}
                placeholder="Masukkan ulang kata sandi"
                required
                type={showPassword ? 'text' : 'password'}
                value={passwordConfirmation}
              />
            </label>
          )}
        </div>

        {mode === 'register' && <p className="rounded-xl border border-[#dfe3e7] bg-[#f9fbfc] px-4 py-3 text-xs leading-5 text-[#526779]" role="note">Akun dibuat dan disimpan oleh server PINTAR. Setelah berhasil, kamu akan diarahkan untuk melengkapi data peserta.</p>}
        {mode === 'activate' && <p className="rounded-xl border border-[#dfe3e7] bg-[#f9fbfc] px-4 py-3 text-xs leading-5 text-[#526779]" role="note">Gunakan aktivasi ini hanya untuk data peserta lama yang sudah tersimpan. Akun baru dibuat melalui halaman Buat Akun.</p>}

        {error && <p className="login-error" role="alert">{error}</p>}

        <button className="login-submit" disabled={busy} type="submit">
          {mode === 'login' ? <LogIn size={17} /> : <KeyRound size={17} />}
          {busy ? 'Memproses...' : mode === 'login' ? 'Masuk ke Portal Peserta' : mode === 'register' ? 'Buat Akun & Lanjutkan' : mode === 'forgot' ? 'Kirim Instruksi Pemulihan' : mode === 'reset' ? 'Simpan Kata Sandi Baru' : 'Aktifkan Akun Lama'}
        </button>
        {mode === 'login' && <button className="login-secondary" onClick={() => { setError(''); setMode('forgot') }} type="button">Lupa kata sandi?</button>}

        <button
          className="login-secondary"
          onClick={() => {
            setError('')
            setPassword('')
            setPasswordConfirmation('')
            if (mode === 'login' && onRequestRegistration) onRequestRegistration()
            if (mode !== 'login' && onSwitchToLogin) onSwitchToLogin()
            if (mode === 'login') setMode('register')
            else setMode('login')
          }}
          type="button"
        >
          {mode === 'login' ? 'Belum punya akun? Buat Akun' : 'Sudah punya akun? Masuk'}
        </button>
        {mode === 'login' && <button className="login-secondary" onClick={onRequestActivation} type="button">Aktivasi akun lama</button>}
      </form>
    </LoginVisual>
  )
}
