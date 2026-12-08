import { useState } from 'react'
import { Eye, EyeOff, KeyRound, LogIn } from 'lucide-react'
import { activateParticipantAccount, authenticateParticipant } from './participantAuth'
import {
  loginParticipantAccount,
  migrateLegacyParticipantAccount,
  registerParticipantAccount,
} from '../../services/pintarApi'
import { LoginVisual } from '../../components/LoginVisual'
import { showToast } from '../../components/toastEvents'

const fieldClass = 'mt-2 w-full rounded-full border border-[#dfe3e7] bg-[#f9fbfc] px-5 py-3.5 text-sm text-[#222c35] outline-none transition-colors duration-150 focus:border-[#4f7dab] focus:bg-white focus:ring-2 focus:ring-[#4f7dab]/20'

export function ParticipantLogin({ participants, onLogin, onBack, onAdminLogin, initialMode = 'login', onRequestActivation, onRequestRegistration, onSwitchToLogin }) {
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      let account
      if (mode === 'register') {
        account = await registerParticipantAccount({ email, password, passwordConfirmation })
      } else if (mode === 'activate') {
        await activateParticipantAccount(participants, { email, password })
        account = await migrateLegacyParticipantAccount({ email, password })
      } else {
        try {
          account = await loginParticipantAccount({ email, password })
        } catch (loginError) {
          if (loginError?.reason !== 'invalid-credentials') throw loginError
          await authenticateParticipant(participants, { email, password })
          account = await migrateLegacyParticipantAccount({ email, password })
        }
      }

      onLogin(account)
      showToast(mode === 'register'
        ? 'Akun berhasil dibuat. Lengkapi data peserta untuk melanjutkan.'
        : mode === 'activate'
          ? 'Akun lama berhasil diaktifkan dan ditautkan ke data peserta.'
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
      title={mode === 'login' ? 'Selamat datang kembali' : mode === 'register' ? 'Buat Akun Peserta' : 'Aktivasi Akun Lama'}
      flow={mode}
    >
      <form className="login-form" onSubmit={submit}>
        <div className="login-fields">
          <label className="block text-sm font-bold text-[#344a5f]">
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
          </label>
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
          {mode === 'register' && (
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
          {busy ? 'Memproses...' : mode === 'login' ? 'Masuk ke Portal Peserta' : mode === 'register' ? 'Buat Akun & Lanjutkan' : 'Aktifkan Akun Lama'}
        </button>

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
        <p className="text-center text-xs leading-5 text-[#526779]">Mengelola data magang sebagai admin? <button className="font-bold text-[#16466b] underline decoration-[#b4c7d7] underline-offset-2 hover:text-[#103b5b]" onClick={onAdminLogin} type="button">Masuk Admin</button></p>
      </form>
    </LoginVisual>
  )
}
