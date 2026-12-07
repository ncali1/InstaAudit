import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent
} from 'react'
import type { Account, CompareResult, Snapshot } from '@shared/types'
import { createCopier, writeClipboard, type CopyState } from '@shared/copier'
import { toCsv } from '@shared/csv'
import { identicon } from '@shared/field'
import { profileUrl } from '@shared/profile'
import type { Delta } from '@shared/trend'
import { downloadFile } from '../history'
import { formatDay } from './HistoryPanel'
import RouteMap from './RouteMap'
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon, ExternalIcon, SearchIcon } from './icons'

interface Props {
  result: CompareResult
  a: Snapshot
  b: Snapshot
  /** Every snapshot, oldest first, for the chart. */
  snapshots: Snapshot[]
  deltas: Map<string, Delta>
  onSelectPair: (aId: string, bId: string) => void
}

type Tab = 'missing' | 'renamed' | 'added'

const TABS: { id: Tab; label: string }[] = [
  { id: 'missing', label: 'Not in B' },
  { id: 'renamed', label: 'Renamed' },
  { id: 'added', label: 'New in B' }
]

function matches(account: Account, query: string): boolean {
  return (
    account.username.toLowerCase().includes(query) ||
    (account.fullName?.toLowerCase().includes(query) ?? false)
  )
}

/** A pattern drawn from the handle itself: Instagram is never contacted for a picture. */
function Avatar({ username }: { username: string }): JSX.Element {
  return (
    <svg className="avatar" viewBox="-1 -1 7 7" aria-hidden="true">
      {identicon(username).map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
      ))}
    </svg>
  )
}

/** Key of the "Copy list" button. Rows use `row:` keys, so the two cannot clash. */
const LIST_KEY = 'list'

/** Copies one username; the icon turns into a check, or a cross if the browser refused, for a
 *  moment. */
function CopyButton({
  username,
  rowKey,
  copied,
  onCopy
}: {
  username: string
  rowKey: string
  copied: CopyState | null
  onCopy: (key: string, text: string) => void
}): JSX.Element {
  const key = `row:${rowKey}`
  const ok = copied?.key === key ? copied.ok : null
  return (
    <button
      className="icon-button row-icon"
      aria-label={`Copy @${username}`}
      title={ok === null ? 'Copy username' : ok ? 'Copied' : 'Copy failed'}
      onClick={() => onCopy(key, username)}
    >
      <span className={`swap${ok === null ? '' : ok ? ' is-done' : ' is-done is-failed'}`}>
        <CopyIcon />
        {ok === false ? <CloseIcon /> : <CheckIcon />}
      </span>
    </button>
  )
}

function OpenLink({ account }: { account: Account }): JSX.Element {
  return (
    <a
      className="icon-button row-icon"
      href={profileUrl(account.username)}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open @${account.username} on Instagram`}
      title="Open profile"
    >
      <ExternalIcon />
    </a>
  )
}

/** The first list that has anyone in it, so a comparison never opens on an empty tab while
 *  another holds the news. */
function firstNonEmptyTab(result: CompareResult): Tab {
  if (result.missing.length > 0) return 'missing'
  if (result.renamed.length > 0) return 'renamed'
  if (result.added.length > 0) return 'added'
  return 'missing'
}

/** Picking another pair starts fresh: first non-empty tab, no filter. */
function ResultsPanel({ result, a, b, snapshots, deltas, onSelectPair }: Props): JSX.Element {
  const [tab, setTab] = useState<Tab>(() => firstNonEmptyTab(result))
  /** True when the last tab change came from the keyboard: the indicator jumps instead of
   *  sliding, because motion on a key press makes it feel slower than the key. */
  const [instant, setInstant] = useState(false)
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState<CopyState | null>(null)
  const [copier] = useState(() => createCopier(writeClipboard, setCopied))
  /** Reset here rather than with a key per pair: a key would remount the chart, and a keyboard
   *  user choosing a point on it would lose their place. */
  const pair = `${a.id}:${b.id}`
  const [shownPair, setShownPair] = useState(pair)
  if (pair !== shownPair) {
    setShownPair(pair)
    setTab(firstNonEmptyTab(result))
    setInstant(true)
    setQuery('')
    setCopied(null)
  }
  // A copy still under way belongs to the pair it was started from.
  useEffect(() => copier.cancel, [copier, pair])
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const searchRef = useRef<HTMLInputElement>(null)

  /** "/" jumps to the filter, unless the key is being typed into something or a dialog is open. */
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent): void => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest('input, textarea, dialog')) return
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const q = query.trim().toLowerCase()
  const missing = useMemo(() => result.missing.filter((a) => matches(a, q)), [result, q])
  const added = useMemo(() => result.added.filter((a) => matches(a, q)), [result, q])
  const renamed = useMemo(
    () => result.renamed.filter((r) => matches(r.before, q) || matches(r.after, q)),
    [result, q]
  )

  const counts: Record<Tab, number> = {
    missing: result.missing.length,
    renamed: result.renamed.length,
    added: result.added.length
  }
  const tabIndex = TABS.findIndex((t) => t.id === tab)

  const visibleUsernames =
    tab === 'missing'
      ? missing.map((a) => a.username)
      : tab === 'added'
        ? added.map((a) => a.username)
        : renamed.map((r) => `${r.before.username} -> ${r.after.username}`)

  /** Saves the list currently shown (after filtering) as a spreadsheet file. */
  const downloadCsv = (): void => {
    const accountRow = (x: Account): (string | undefined)[] => [
      x.username,
      x.fullName,
      x.id,
      profileUrl(x.username)
    ]
    const csv =
      tab === 'renamed'
        ? toCsv(
            ['old_username', 'new_username', 'full_name', 'id', 'profile'],
            renamed.map((r) => [r.before.username, ...accountRow(r.after)])
          )
        : toCsv(
            ['username', 'full_name', 'id', 'profile'],
            (tab === 'missing' ? missing : added).map(accountRow)
          )
    const day = (iso: string): string => new Date(iso).toLocaleDateString('en-CA')
    const name = { missing: 'not-in-b', renamed: 'renamed', added: 'new-in-b' }[tab]
    downloadFile(`instaaudit-${name}-${day(a.loadedAt)}-to-${day(b.loadedAt)}.csv`, csv, 'text/csv')
  }

  const selectTab = (next: Tab, fromKeyboard: boolean): void => {
    setInstant(fromKeyboard)
    setTab(next)
  }

  /** Left and Right move between the tabs, as the tabs pattern expects. */
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next = (tabIndex + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length
    selectTab(TABS[next].id, true)
    tabRefs.current[next]?.focus()
  }

  // Rounded down, so a list that lost even one account never reads as 100%.
  const kept =
    a.accounts.length === 0
      ? '—'
      : `${(Math.floor((result.inBoth / a.accounts.length) * 1000) / 10).toLocaleString()}%`

  const listCopied = copied?.key === LIST_KEY ? copied.ok : null
  const rows = tab === 'missing' ? missing : tab === 'added' ? added : null

  return (
    <div className="results">
      <RouteMap
        snapshots={snapshots}
        deltas={deltas}
        aId={a.id}
        bId={b.id}
        onSelectPair={onSelectPair}
      />

      <section className="panel journey" aria-labelledby="journey-title">
        <p className="journey-route">
          <span className="journey-stop">
            <span className="slot-tag">A</span>
            {formatDay(a.loadedAt)}
          </span>
          <span className="journey-track" aria-hidden="true" />
          <span className="journey-stop">
            <span className="slot-tag">B</span>
            {formatDay(b.loadedAt)}
          </span>
        </p>
        <h2 id="journey-title" className="headline">
          {counts.missing === 0 ? (
            <span className="headline-calm">No one left between these two lists</span>
          ) : (
            <>
              <span className="headline-number">{counts.missing.toLocaleString()}</span>
              <span className="headline-words">
                {counts.missing === 1 ? 'account' : 'accounts'} no longer in your list
              </span>
            </>
          )}
        </h2>
        <div className="readouts">
          {(['added', 'renamed'] as const).map((kind) => (
            <button
              key={kind}
              className={`readout tone-${kind}${tab === kind ? ' is-current' : ''}`}
              onClick={() => selectTab(kind, false)}
            >
              <span className="readout-label">{kind === 'added' ? 'New in B' : 'Renamed'}</span>
              <span className="readout-value">{counts[kind].toLocaleString()}</span>
            </button>
          ))}
          <div className="readout tone-kept">
            <span className="readout-label">Kept</span>
            <span className="readout-value">{kept}</span>
          </div>
        </div>
        <p className="journey-sub">
          {result.inBoth.toLocaleString()} in both · A had {a.accounts.length.toLocaleString()},
          B has {b.accounts.length.toLocaleString()}
        </p>
      </section>

      {!result.canDetectRenames && (
        <div className="notice">
          At least one of these files has no account ids, so matching fell back to usernames where
          needed. An account that changed its @handle between A and B will show up under “Not in B”
          (and again under “New in B”) instead of “Renamed”.
        </div>
      )}

      <section className="panel list-card" aria-label="Accounts">
        <div className="list-toolbar">
          <div
            className={`segmented${instant ? ' is-instant' : ''}`}
            role="tablist"
            aria-label="Which accounts to show"
            style={{ '--index': tabIndex } as CSSProperties}
          >
            <span className="segmented-indicator" aria-hidden="true" />
            {TABS.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[i] = el
                }}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="account-panel"
                tabIndex={tab === t.id ? 0 : -1}
                className={`segment tone-${t.id}`}
                onClick={() => selectTab(t.id, false)}
                onKeyDown={onTabKey}
              >
                <span className="segment-label">{t.label}</span>
                <span className="segment-count">{counts[t.id].toLocaleString()}</span>
              </button>
            ))}
          </div>

          <label className="search">
            <SearchIcon />
            <span className="visually-hidden">Filter by username or name</span>
            <input
              ref={searchRef}
              type="search"
              placeholder="Filter by username or name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <kbd aria-hidden="true">/</kbd>
          </label>

          <div className="list-actions">
            <button
              disabled={visibleUsernames.length === 0}
              onClick={() => copier.copy(LIST_KEY, visibleUsernames.join('\n'))}
            >
              {listCopied === null ? <CopyIcon /> : listCopied ? <CheckIcon /> : <CloseIcon />}
              {listCopied === null ? 'Copy list' : listCopied ? 'Copied' : 'Copy failed'}
            </button>
            <button disabled={visibleUsernames.length === 0} onClick={downloadCsv}>
              <DownloadIcon />
              CSV
            </button>
          </div>
        </div>

        <p className="visually-hidden" role="status">
          {copied !== null &&
            (copied.ok
              ? 'Copied'
              : 'Copy failed. Allow clipboard access for this site and try again.')}
        </p>

        <div id="account-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          <p className="tab-hint">
            {tab === 'missing' &&
              'In A but gone from B. That means they either left the list or their account was ' +
                'deactivated, deleted or banned — the files can’t tell these apart, so open the ' +
                'profile to check.'}
            {tab === 'renamed' &&
              'Same account in both files, just under a new @handle. These are not counted as missing.'}
            {tab === 'added' && 'In B but not in A.'}
          </p>

          {rows !== null ? (
            rows.length === 0 ? (
              <p className="empty">{q ? 'No accounts match that filter.' : 'Nothing here.'}</p>
            ) : (
              <ul className="account-rows">
                {rows.map((acc) => {
                  const rowKey = acc.id ?? acc.username
                  const note =
                    'handleTakenBy' in acc && acc.handleTakenBy
                      ? 'Original account gone — this handle now belongs to a different account'
                      : null
                  return (
                    <li key={rowKey}>
                      <Avatar username={acc.username} />
                      <span className="row-main">
                        <span className="username">@{acc.username}</span>
                        {note && <span className="row-note">{note}</span>}
                      </span>
                      <span className="full-name">{acc.fullName ?? ''}</span>
                      <span className="row-actions">
                        <CopyButton
                          username={acc.username}
                          rowKey={rowKey}
                          copied={copied}
                          onCopy={copier.copy}
                        />
                        <OpenLink account={acc} />
                      </span>
                    </li>
                  )
                })}
              </ul>
            )
          ) : renamed.length === 0 ? (
            <p className="empty">{q ? 'No accounts match that filter.' : 'Nothing here.'}</p>
          ) : (
            <ul className="account-rows">
              {renamed.map((r) => {
                const rowKey = r.before.id ?? r.before.username
                return (
                  <li key={rowKey}>
                    <Avatar username={r.after.username} />
                    <span className="row-main">
                      <span className="old-handle">@{r.before.username}</span>
                      <span className="rename-arrow" aria-hidden="true">
                        →
                      </span>
                      <span className="visually-hidden">renamed to</span>
                      <span className="username">@{r.after.username}</span>
                    </span>
                    <span className="full-name">{r.after.fullName ?? ''}</span>
                    <span className="row-actions">
                      <CopyButton
                        username={r.after.username}
                        rowKey={rowKey}
                        copied={copied}
                        onCopy={copier.copy}
                      />
                      <OpenLink account={r.after} />
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

export default ResultsPanel
