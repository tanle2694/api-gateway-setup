import type { ReactNode } from 'react'

interface Props {
  title: string
  eyebrow?: string
  onClose: () => void
  footer?: ReactNode
  size?: 'default' | 'lg'
  children: ReactNode
}

export function Modal({ title, eyebrow, onClose, footer, size = 'default', children }: Props) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className={`modal${size === 'lg' ? ' modal-lg' : ''}`}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          {eyebrow && <p className="modal-eyebrow">{eyebrow}</p>}
          <h2 className="modal-title">{title}</h2>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}
