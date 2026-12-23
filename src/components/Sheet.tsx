import { useEffect, useRef, type JSX, type ReactNode } from 'react'
import { CloseIcon } from './icons'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  /** `side` slides in from the right over the list of people; `centre` floats in the middle. */
  place: 'side' | 'centre'
  className?: string
  children: ReactNode
}

/** A native modal <dialog>: the browser traps focus inside it, closes it on Escape and returns
 *  focus to the button that opened it, so none of that is rebuilt here. */
function Sheet({ open, onClose, title, place, className = '', children }: Props): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`sheet is-${place} ${className}`}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself, outside its panel.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="sheet-panel">
        <header className="sheet-header">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export default Sheet
