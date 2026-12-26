import { useEffect, useRef } from 'react'
import { Trash2, X } from 'lucide-react'
import './ConfirmDialog.css'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    cancelRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) {
        event.preventDefault()
        onCancel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, busy, onCancel])

  if (!open) return null

  return (
    <div
      className="bibble-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onCancel()
        }
      }}
    >
      <section
        className="bibble-dialog-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="bibble-confirm-title"
        aria-describedby="bibble-confirm-desc"
      >
        <div className="bibble-dialog-header">
          <span className="bibble-dialog-icon" aria-hidden="true">
            <Trash2 size={18} />
          </span>

          <button
            type="button"
            className="bibble-dialog-close"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <h2 id="bibble-confirm-title" className="bibble-dialog-title">
          {title}
        </h2>
        <p id="bibble-confirm-desc" className="bibble-dialog-description">
          {description}
        </p>

        <div className="bibble-dialog-actions">
          <button
            ref={cancelRef}
            type="button"
            className="bibble-dialog-cancel"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="bibble-dialog-confirm"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
