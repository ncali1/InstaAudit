import { useEffect, useState, type JSX } from 'react'
import script from 'virtual:console-script'
import { createCopier, writeClipboard, type CopyState } from '@shared/copier'
import Sheet from './Sheet'

interface Props {
  open: boolean
  onClose: () => void
}

/** How to get a followers list out of Instagram, with the console script one click away. */
function ScriptPanel({ open, onClose }: Props): JSX.Element {
  const [copied, setCopied] = useState<CopyState | null>(null)
  const [copier] = useState(() => createCopier(writeClipboard, setCopied, 2500))
  useEffect(() => copier.cancel, [copier])

  return (
    <Sheet open={open} onClose={onClose} title="How to get your followers list" place="centre">
      <ol className="steps">
        <li>
          <span className="step-number">1</span>
          <div>
            <p className="step-title">Copy the script</p>
            <button className="primary" onClick={() => copier.copy('script', script)}>
              {copied === null ? 'Copy script' : copied.ok ? 'Copied' : 'Copy failed'}
            </button>
          </div>
        </li>
        <li>
          <span className="step-number">2</span>
          <div>
            <p className="step-title">Run it on Instagram</p>
            <p className="meta">
              Open{' '}
              <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
                instagram.com
              </a>{' '}
              while logged in, open the DevTools console, paste the script and press Enter.
            </p>
          </div>
        </li>
        <li>
          <span className="step-number">3</span>
          <div>
            <p className="step-title">Bring the list back</p>
            <p className="meta">
              Press <strong>Copy</strong> in the box that appears on the Instagram page, then
              press <strong>Paste</strong> here.
            </p>
          </div>
        </li>
      </ol>

      <div className="script-auto">
        <div>
          <p className="step-title">Or have it done for you every week</p>
          <p className="meta">
            Install the{' '}
            <a href="https://www.tampermonkey.net/" target="_blank" rel="noreferrer">
              Tampermonkey
            </a>{' '}
            browser extension, then install the userscript. Whenever you open Instagram and the
            last scan is 7 or more days old, it saves{' '}
            <code>instagram-followers-YYYY-MM-DD.json</code> to your Downloads. Drop that file
            anywhere on this page.
          </p>
        </div>
        <a className="button" href="./instaaudit.user.js" target="_blank" rel="noreferrer">
          Install userscript
        </a>
      </div>

      <p className="meta script-note">
        The script only reads your followers list. It runs in your own Instagram tab; this site
        never contacts Instagram.
      </p>
    </Sheet>
  )
}

export default ScriptPanel
