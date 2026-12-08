import { ArrowLeft, ClipboardCheck, MonitorUp, ShieldCheck, Sparkles, UserRound } from 'lucide-react'

export function LoginVisual({
  eyebrow,
  title,
  description,
  accentFrom = '#123c63',
  accentTo = '#2f6d9d',
  onBack,
  children,
  mode = 'login',
  flow = 'login',
  participants = [],
}) {
  const VisualIcon = mode === 'attendance'
    ? ClipboardCheck
    : mode === 'admin'
      ? ShieldCheck
      : UserRound

  return (
    <section className={`login-screen ${mode === 'participant' ? `login-screen--participant login-screen--participant-${flow}` : ''}`}>
      <div className="login-card">
        <aside
          className="login-visual"
          style={{ '--login-accent-from': accentFrom, '--login-accent-to': accentTo }}
        >
          <button className="login-back" onClick={onBack} type="button">
            <ArrowLeft size={16} /> Kembali
          </button>

          {mode === 'participant' && <div className="login-participant-proof" aria-label={`${participants.length} peserta terdata`}>
            <div className="login-participant-avatars" aria-hidden="true">
              {[...participants].slice(-3).reverse().map((participant) => participant.photo
                ? <img alt="" key={participant.id} src={participant.photo} />
                : <span key={participant.id}>{(participant.name || 'P').trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')}</span>)}
            </div>
            <strong>{participants.length.toLocaleString('id-ID')}</strong>
            <span>Peserta terdata</span>
          </div>}

          <div className="login-visual-copy">
            <span className="login-visual-eyebrow"><Sparkles size={14} /> PINTAR Pelindo</span>
            <h2>{mode === 'participant'
              ? flow === 'activate' ? 'Aktifkan akun peserta yang telah terdata.' : 'Akses informasi magang dalam satu portal.'
              : 'Pendataan peserta magang lebih mudah dan terhubung.'}</h2>
            <p>{description}</p>
          </div>

          <div className="login-illustration" aria-hidden="true">
            <div className="login-orbit login-orbit-one" />
            <div className="login-orbit login-orbit-two" />
            <div className="login-monitor">
              <div className="login-monitor-bar">
                <span />
                <span />
                <span />
              </div>
              <MonitorUp size={55} strokeWidth={1.35} />
            </div>
            <div className="login-person login-person-main">
              <span className="login-person-head" />
              <span className="login-person-body">
                <VisualIcon size={21} />
              </span>
            </div>
            <div className="login-person login-person-side">
              <span className="login-person-head" />
              <span className="login-person-body" />
            </div>
            <div className="login-card-floating login-card-floating-one"><ClipboardCheck size={16} /></div>
            <div className="login-card-floating login-card-floating-two"><ShieldCheck size={16} /></div>
          </div>
        </aside>

        <div className="login-form-panel">
          <div className="login-form-brand">
            <img alt="Logo Pelindo Regional 1 Dumai" height={108} src="/pelindo-logo.webp" width={324} />
            <span>PINTAR</span>
          </div>
          <div className="login-form-heading">
            <p>{eyebrow}</p>
            <h1>{title}</h1>
          <span>{flow === 'activate'
            ? 'Gunakan email yang sudah tercatat pada data peserta.'
            : flow === 'register'
              ? 'Akun lebih dahulu, lengkapi data peserta setelahnya.'
              : 'Masuk dengan akun peserta yang sudah dibuat.'}</span>
          </div>
          {children}
        </div>
      </div>
    </section>
  )
}
