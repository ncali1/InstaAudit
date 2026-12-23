import { useCallback, useEffect, useRef, useState, type JSX } from 'react'
import type encodeQR from 'qr'
import type { Snapshot } from '@shared/types'
import { packHistory, unpackHistory } from '@shared/bundle'
import { createReceiver, createSender, type FrameSender } from '@shared/frames'
import { watchForCodes } from '../camera'
import { isPhone, shouldMoveToHomeScreen } from '../device'
import { LockIcon } from './icons'
import QrCanvas from './QrCanvas'
import Sheet from './Sheet'

export type CopyWay = 'send' | 'receive'

interface Props {
  /** Null while the sheet is closed. */
  way: CopyWay | null
  onWay: (way: CopyWay | null) => void
  snapshots: Snapshot[]
  /** Takes the text of a history file. Throws if there is something wrong with it. */
  onReceive: (history: string) => void
  /** Opening this address on the other device goes straight to receiving. */
  address: string
}

/** Two ways of cutting the lists up. The plain one has larger squares for a camera that can't
 *  make out the fine one. It also changes slowly: larger squares flicker more visibly, and under
 *  six changes a second they stay below the three flashes that WCAG 2.3.1 allows. */
const FINE = { blockSize: 676, rate: 10 }
const PLAIN = { blockSize: 244, rate: 5 }

const HOW_TO_EXPORT =
  'You can also use Export history on the other device, send yourself the file, and add it here.'

function message(err: unknown): string {
  if (err instanceof DOMException && err.name === 'NotAllowedError') {
    return `The camera is blocked for this site. Allow it in your browser’s settings and try again. ${HOW_TO_EXPORT}`
  }
  if (err instanceof DOMException && err.name === 'NotFoundError') {
    return `There is no camera here. ${HOW_TO_EXPORT}`
  }
  if (!navigator.mediaDevices || typeof DecompressionStream === 'undefined') {
    return `This browser is too old to copy with the camera. ${HOW_TO_EXPORT}`
  }
  const detail = err instanceof Error ? err.message : String(err)
  return detail || `The camera could not be started. ${HOW_TO_EXPORT}`
}

/** Rounded the way people say it, with room for a few codes the camera misses. */
function duration(codes: number, rate: number): string {
  const seconds = Math.max(2, Math.ceil(((codes + 2) / rate) * 1.4))
  if (seconds < 10) return `about ${seconds} seconds`
  if (seconds < 55) return `about ${Math.ceil(seconds / 5) * 5} seconds`
  const minutes = Math.ceil(seconds / 60)
  return minutes === 1 ? 'about a minute' : `about ${minutes} minutes`
}

/** Copies the whole history to another device without a server in between: one screen shows it as
 *  a run of QR codes, the other device's camera reads them. */
function CopySheet({ way, onWay, snapshots, onReceive, address }: Props): JSX.Element {
  const there = isPhone() ? 'computer' : 'phone'
  const close = useCallback(() => onWay(null), [onWay])
  return (
    <Sheet
      open={way !== null}
      onClose={close}
      title={way === 'receive' ? `Copy from your ${there}` : `Copy to your ${there}`}
      place="centre"
      className="copy"
    >
      {way === 'send' && <Send snapshots={snapshots} there={there} address={address} />}
      {way === 'receive' && <Receive there={there} onReceive={onReceive} />}
      <footer className="copy-footer">
        <p className="privacy">
          <LockIcon />
          The lists go from screen to camera. Nothing goes over the internet.
        </p>
        {way === 'send' && (
          <button className="ghost" onClick={() => onWay('receive')}>
            Copy from your {there} instead
          </button>
        )}
        {way === 'receive' && snapshots.length > 0 && (
          <button className="ghost" onClick={() => onWay('send')}>
            Copy to your {there} instead
          </button>
        )}
      </footer>
    </Sheet>
  )
}

interface SendProps {
  snapshots: Snapshot[]
  there: string
  address: string
}

function Send({ snapshots, there, address }: SendProps): JSX.Element {
  const [encode, setEncode] = useState<{ qr: typeof encodeQR } | null>(null)
  const [showing, setShowing] = useState(false)
  const [plain, setPlain] = useState(false)
  const [sender, setSender] = useState<FrameSender | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const { blockSize, rate } = plain ? PLAIN : FINE

  useEffect(() => {
    import('qr').then(({ default: qr }) => setEncode({ qr })).catch((e) => setProblem(message(e)))
  }, [])

  useEffect(() => {
    let current = true
    packHistory(snapshots)
      .then((bytes) => createSender(bytes, blockSize))
      .then((next) => current && setSender(next))
      .catch((err) => current && setProblem(message(err)))
    return () => {
      current = false
    }
  }, [snapshots, blockSize])

  const addressText = useCallback(() => address, [address])
  const count = snapshots.length

  if (problem) return <p className="error">{problem}</p>
  if (!encode || !sender) return <p className="meta">Getting your lists ready…</p>

  if (!showing) {
    return (
      <div className="copy-step">
        {there === 'phone' && (
          <QrCanvas
            encode={encode.qr}
            text={addressText}
            rate={0}
            label="A QR code with the address of InstaAudit"
          />
        )}
        <div className="copy-words">
          {there === 'phone' ? (
            <>
              <p className="step-title">Open InstaAudit on your phone</p>
              <p className="meta">Point the phone’s camera at this code and follow the link.</p>
              <p className="meta">
                On an iPhone, choose <strong>Add to Home Screen</strong> from the Share menu and
                open it from there. Safari can clear saved lists after a week without a visit.
              </p>
            </>
          ) : (
            <>
              <p className="step-title">Open InstaAudit on your computer</p>
              <p className="meta">
                There, press <strong>Copy from your phone</strong>. It needs a webcam.
              </p>
            </>
          )}
          <button className="primary" onClick={() => setShowing(true)}>
            It’s open, show the lists
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="copy-step is-showing">
      <QrCanvas
        encode={encode.qr}
        text={sender.frame}
        rate={rate}
        label="Your lists as a run of QR codes, for the other device’s camera"
      />
      <div className="copy-words">
        <p className="step-title">
          {there === 'phone'
            ? 'On your phone, press Copy from your computer and point it here'
            : 'On your computer, press Copy from your phone and hold this up to the webcam'}
        </p>
        <p className="meta">
          {count === 1 ? 'One list' : `${count.toLocaleString()} lists`},{' '}
          {duration(sender.count, rate)}. Your {there} opens them as soon as it has them all.
        </p>
        <p className="meta">
          {plain
            ? 'Slower, but easier for a camera to make out.'
            : 'If nothing happens, move closer until it fills the picture, or use larger squares.'}
        </p>
        <button onClick={() => setPlain(!plain)}>
          {plain ? 'Use smaller squares' : 'Use larger squares'}
        </button>
      </div>
    </div>
  )
}

interface ReceiveProps {
  there: string
  onReceive: (history: string) => void
}

function Receive({ there, onReceive }: ReceiveProps): JSX.Element {
  const [explain, setExplain] = useState(shouldMoveToHomeScreen)
  const [camera, setCamera] = useState(false)
  const [progress, setProgress] = useState(0)
  const [problem, setProblem] = useState<string | null>(null)
  const video = useRef<HTMLVideoElement>(null)
  const deliver = useRef(onReceive)
  useEffect(() => {
    deliver.current = onReceive
  }, [onReceive])

  useEffect(() => {
    if (!camera || !video.current) return
    const stop = new AbortController()
    const receiver = createReceiver()
    const fail = (err: unknown): void => {
      if (stop.signal.aborted) return
      setProblem(message(err))
      setCamera(false)
    }
    const read = async (text: string): Promise<void> => {
      const bytes = await receiver.accept(text)
      if (stop.signal.aborted) return
      setProgress(receiver.progress())
      if (!bytes) return
      const history = await unpackHistory(bytes)
      if (stop.signal.aborted) return
      deliver.current(history)
    }
    watchForCodes(video.current, (text) => void read(text).catch(fail), stop.signal).catch(fail)
    return () => stop.abort()
  }, [camera])

  if (explain) {
    return (
      <div className="copy-words">
        <p className="step-title">First, put InstaAudit on your Home Screen</p>
        <p className="meta">
          Choose <strong>Add to Home Screen</strong> from the Share menu, open InstaAudit from
          there, and copy your lists into that one.
        </p>
        <p className="meta">
          In the browser they may not last: an iPhone can clear what a site has saved after a week
          without a visit. The one on your Home Screen keeps its own.
        </p>
        <button onClick={() => setExplain(false)}>Copy them here anyway</button>
      </div>
    )
  }

  if (!camera) {
    return (
      <div className="copy-words">
        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
        <p className="meta">
          On your {there}, open <strong>Your lists</strong> and press{' '}
          <strong>Copy to your {there === 'phone' ? 'computer' : 'phone'}</strong>. When a moving
          code appears there, start the camera here.
        </p>
        <button
          className="primary"
          onClick={() => {
            setProblem(null)
            setProgress(0)
            setCamera(true)
          }}
        >
          Start the camera
        </button>
      </div>
    )
  }

  const percent = Math.floor(progress * 100)
  return (
    <div className="copy-camera">
      <div className="finder">
        <video ref={video} muted playsInline aria-label="What the camera sees" />
      </div>
      <progress max={100} value={percent} aria-label="Copied so far" />
      <p className="meta">
        {progress === 0
          ? `Fill the square with the moving code on your ${there}.`
          : `${percent}% copied. Keep it in view.`}
      </p>
    </div>
  )
}

export default CopySheet
