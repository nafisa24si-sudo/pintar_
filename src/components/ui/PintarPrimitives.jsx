/**
 * Reusable UI primitives backed by PINTAR global design tokens in src/index.css.
 */

export function PintarCard({ className = '', children, ...props }) {
  return (
    <div className={`pintar-card ${className}`.trim()} {...props}>
      {children}
    </div>
  )
}

export function PintarButton({
  variant = 'primary',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const variantClass = variant === 'outline' ? 'pintar-btn-outline' : 'pintar-btn-primary'
  return (
    <button type={type} className={`pintar-btn ${variantClass} ${className}`.trim()} {...props}>
      {children}
    </button>
  )
}

export function PintarBadge({ tone = 'info', className = '', children, ...props }) {
  const toneMap = {
    success: 'pintar-badge-success',
    info: 'pintar-badge-info',
    warning: 'pintar-badge-warning',
    danger: 'pintar-badge-danger',
    pending: 'pintar-badge-pending',
  }
  const toneClass = toneMap[tone] || toneMap.info
  return (
    <span className={`pintar-badge ${toneClass} ${className}`.trim()} {...props}>
      {children}
    </span>
  )
}
