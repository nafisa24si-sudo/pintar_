import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'

const icons = { success: CheckCircle2, error: CircleAlert, info: Info }

export function ToastViewport() {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Set())
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const activeTimers = timers.current
    const handleToast = (event) => {
      const id = `${Date.now()}-${Math.random()}`
      const toast = { id, message: event.detail?.message || '', type: event.detail?.type || 'success' }
      setToasts((current) => [...current.slice(-2), toast])
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== id))
        activeTimers.delete(timer)
      }, 3800)
      activeTimers.add(timer)
    }
    window.addEventListener('pintar:toast', handleToast)
    return () => {
      window.removeEventListener('pintar:toast', handleToast)
      activeTimers.forEach((timer) => window.clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 top-4 z-[120] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 sm:right-6 sm:top-6" role="status">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = icons[toast.type] || Info
          return <motion.div animate={{ opacity: 1, y: 0, scale: 1 }} className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#dfe3e7] bg-white/95 p-4 text-sm text-[#222c35] shadow-[0_16px_40px_rgba(24,48,67,.16)] backdrop-blur-xl" exit={{ opacity: 0, y: reduceMotion ? 0 : -8, scale: .98 }} initial={{ opacity: 0, y: reduceMotion ? 0 : -10, scale: .98 }} key={toast.id} role={toast.type === 'error' ? 'alert' : undefined} transition={{ duration: reduceMotion ? 0 : .2 }}>
            <Icon className={toast.type === 'error' ? 'mt-0.5 shrink-0 text-[#b44f3c]' : 'mt-0.5 shrink-0 text-[#287453]'} size={18} />
            <span className="flex-1 font-semibold leading-5">{toast.message}</span>
            <button aria-label="Tutup notifikasi" className="-mr-1 -mt-1 rounded-lg p-1 text-[#71808d] transition hover:bg-[#f0f3f5]" onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))} type="button"><X size={16} /></button>
          </motion.div>
        })}
      </AnimatePresence>
    </div>
  )
}
