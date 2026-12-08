export function showToast(message, type = 'success') {
  if (typeof window === 'undefined' || !message) return
  window.dispatchEvent(new CustomEvent('pintar:toast', { detail: { message, type } }))
}
