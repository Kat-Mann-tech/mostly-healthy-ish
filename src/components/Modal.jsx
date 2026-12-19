import { useEffect, useRef, useId } from 'react'
import { X } from 'lucide-react'

import styles from './AddFoodModal.module.css'

function Modal({
  title,
  subtitle,
  closeLabel = 'Close dialog',
  onClose,
  saving = false,
  error = '',
  children
}) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    const previousOverflow = document.body.style.overflow

    dialog.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])

  function handleCancel(event) {
    event.preventDefault()

    if (!saving) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby={titleId}
      onCancel={handleCancel}
    >
      <div className={styles.modalContent}>
        <header className={styles.header}>
          <div>
            <h2 id={titleId}>{title}</h2>

            {subtitle && <p>{subtitle}</p>}
          </div>

          <button
            type="button"
            className={styles.closeButton}
            aria-label={closeLabel}
            onClick={onClose}
            disabled={saving}
          >
            <X size={23} />
          </button>
        </header>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        {children}
      </div>
    </dialog>
  )
}

export default Modal