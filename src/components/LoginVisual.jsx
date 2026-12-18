import { ArrowLeft } from 'lucide-react'

export function LoginVisual({
  eyebrow,
  title,
  description,
  onBack,
  children,
}) {
  return (
    <section className="min-h-screen min-h-[100dvh] bg-[#f3f4f6] px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:grid sm:place-items-center sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[960px] overflow-hidden rounded-[22px] border border-[#dfe3e7] bg-white shadow-[0_20px_50px_rgba(15,38,60,0.10)] lg:grid lg:min-h-[560px] lg:grid-cols-[42%_58%]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#071c2c] p-8 text-white lg:flex">
          <img
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center"
            src="/pelindo-port-background.webp"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#071c2c]/85 via-[#0b2940]/70 to-[#071c2c]/92"
          />

          <div className="relative z-10">
            {onBack && (
              <button
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white/90 backdrop-blur-sm transition hover:bg-white/20 hover:text-white"
                onClick={onBack}
                type="button"
              >
                <ArrowLeft size={15} /> Kembali ke beranda
              </button>
            )}
          </div>

          <div className="relative z-10 mt-auto">
            <h2 className="text-[28px] font-extrabold leading-[1.18] tracking-[-0.02em] text-white">
              Administrasi magang dalam satu portal.
            </h2>
            <p className="mt-3 text-sm font-medium text-white/80">
              Pelindo Regional 1 Dumai
            </p>
          </div>
        </aside>

        <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
          <div className="mx-auto w-full max-w-[380px]">
            {onBack && (
              <button
                className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-[#526779] transition hover:text-[#16466b] lg:hidden"
                onClick={onBack}
                type="button"
              >
                <ArrowLeft size={15} /> Kembali ke beranda
              </button>
            )}

            <div className="mb-5 flex items-center gap-2.5">
              <img
                alt="Logo Pelindo Regional 1 Dumai"
                className="h-7 w-auto object-contain"
                height={108}
                src="/pelindo-logo.webp"
                width={324}
              />
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#16466b]">
                PINTAR
              </span>
            </div>

            <div className="mb-5">
              {eyebrow && (
                <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#497aa2]">
                  {eyebrow}
                </p>
              )}
              <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-[#183b5b] sm:text-[28px]">
                {title}
              </h1>
              {description && (
                <p className="mt-1.5 text-sm leading-5 text-[#526779]">
                  {description}
                </p>
              )}
            </div>

            {children}
          </div>
        </div>
      </div>
    </section>
  )
}
