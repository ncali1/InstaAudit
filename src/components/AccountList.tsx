import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent
} from 'react'
import type { Account, CompareResult, Snapshot } from '@shared/types'
import { describeAttendance } from '@shared/attendance'
import { createCopier, writeClipboard, type CopyState } from '@shared/copier'
import { toCsv } from '@shared/csv'
import { matchesQuery } from '@shared/match'
import { profileUrl } from '@shared/profile'
import { seatOf, SeatState, type Seating } from '@shared/seating'
import { downloadFile } from '../history'
import SeatKey from './SeatKey'
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon, ExternalIcon, SearchIcon } from './icons'

export type Tab = 'gone' | 'new' | 'renamed' | 'kept'

const TABS: { id: Tab; label: string; state: SeatState }[] = [
  { id: 'gone', label: 'Gone', state: SeatState.Gone },
  { id: 'new', label: 'New', state: SeatState.New },
  { id: 'renamed', label: 'Renamed', state: SeatState.Renamed },
  { id: 'kept', label: 'Still here', state: SeatState.Kept }
]

const HINTS: Record<Tab, string> = {
  gone:
    'They left, or their account was deactivated, deleted or banned. The lists can’t tell which, ' +
    'so open the profile to check.',
  new: 'In your newer list, but not in the older one.',
  renamed: 'The same account under a new @handle. None of these count as gone.',
  kept: 'In both lists, under the same @handle.'
}

const NOBODY: Record<Tab, string> = {
  gone: 'Nobody left between these two lists.',
  new: 'Nobody new between these two lists.',
  renamed: 'Nobody changed their @handle between these two lists.',
  kept: 'These two lists have nobody in common.'
}

/** How many rows to show before asking. Long lists are nearly always filtered, not scrolled. */
const PAGE = 120

interface Entry {
  account: Account
  /** The handle it had in the older list, when that was a different one. */
  was?: string
  /** Set when a different account now has this handle. */
  handleTaken: boolean
  seat: number | undefined
}

interface Props {
  result: CompareResult
  a: Snapshot
  b: Snapshot
  aIndex: number
  bIndex: number
  /** Every snapshot, oldest first. */
  snapshots: Snapshot[]
  seating: Seating
  tab: Tab
  onTab: (tab: Tab) => void
  query: string
  onQuery: (query: string) => void
  /** The seat last picked in the house; its row is shown and marked. */
  picked: number | null
  /** Lights a seat in the house while its row is pointed at or focused. */
  onSpot: (seat: number | null) => void
  /** Made-up accounts have no profile to open. */
  demo: boolean
}

/** Which lists an account was in, oldest on the left, as a row of small seats. */
function Attendance({ present }: { present: Uint8Array }): JSX.Element {
  const n = present.length
  const gap = n > 16 ? 0 : 2
  const width = 64
  const cell = Math.min(8, (width - gap * (n - 1)) / n)
  return (
    <svg className="attendance" width={width} height="10" aria-hidden="true">
      {Array.from(present, (here, i) => (
        <rect
          key={i}
          className={here ? 'here' : undefined}
          x={width - (n - i) * (cell + gap) + gap}
          y={here ? 0 : 7}
          width={cell}
          height={here ? 10 : 3}
          rx={gap ? 1.5 : 0}
        />
      ))}
    </svg>
  )
}

const LIST_KEY = 'list'

/** Copies one username; the icon turns into a check, or a cross if the browser refused, for a
 *  moment. */
function CopyButton({
  username,
  copied,
  onCopy
}: {
  username: string
  copied: CopyState | null
  onCopy: (key: string, text: string) => void
}): JSX.Element {
  const key = `row:${username}`
  const ok = copied?.key === key ? copied.ok : null
  return (
    <button
      className="icon-button"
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

/** Who is behind the picture: everyone gone, new, renamed or still here, as a list to act on. */
function AccountList({
  result,
  a,
  b,
  aIndex,
  bIndex,
  snapshots,
  seating,
  tab,
  onTab,
  query,
  onQuery,
  picked,
  onSpot,
  demo
}: Props): JSX.Element {
  const [copied, setCopied] = useState<CopyState | null>(null)
  const [copier] = useState(() => createCopier(writeClipboard, setCopied))
  const [showAll, setShowAll] = useState(false)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  /** Another pair, tab or filter is another list: back to its top, and no stale "Copied". */
  const view = `${a.id}:${b.id}:${tab}:${query}`
  const [shownView, setShownView] = useState(view)
  if (view !== shownView) {
    setShownView(view)
    setShowAll(false)
    setCopied(null)
  }
  // A copy still under way belongs to the list it was started from.
  useEffect(() => copier.cancel, [copier, view])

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

  const lists = useMemo((): Record<Tab, Entry[]> => {
    const inB = (account: Account): Entry => ({
      account,
      handleTaken: false,
      seat: seatOf(seating, b.id, account.username)
    })
    const added = new Set(result.added)
    const renamed = new Set(result.renamed.map((r) => r.after))
    return {
      gone: result.missing.map((account) => ({
        account,
        handleTaken: account.handleTakenBy !== undefined,
        seat: seatOf(seating, a.id, account.username)
      })),
      new: result.added.map(inB),
      renamed: result.renamed.map((r) => ({ ...inB(r.after), was: r.before.username })),
      kept: b.accounts
        .filter((x) => !added.has(x) && !renamed.has(x))
        .sort((x, y) => x.username.localeCompare(y.username))
        .map(inB)
    }
  }, [result, a, b, seating])

  const matching = useMemo(() => {
    const only = (entries: Entry[]): Entry[] =>
      query.trim() === ''
        ? entries
        : entries.filter((e) => matchesQuery(e.account, query, e.was))
    return {
      gone: only(lists.gone),
      new: only(lists.new),
      renamed: only(lists.renamed),
      kept: only(lists.kept)
    }
  }, [lists, query])

  const entries = matching[tab]
  const state = TABS.find((t) => t.id === tab)?.state ?? SeatState.Gone
  const filtered = query.trim() !== ''
  /** Where to look instead when this list is empty. With a filter that includes whoever is still
   *  here, so "no match" never reads as "gone". */
  const elsewhere = TABS.filter(
    (t) => t.id !== tab && matching[t.id].length > 0 && (filtered || t.id !== 'kept')
  )

  const pickedAt = picked === null ? -1 : entries.findIndex((e) => e.seat === picked)
  const rows = showAll || pickedAt >= PAGE ? entries : entries.slice(0, PAGE)

  // A seat picked in the house brings its row into view.
  useEffect(() => {
    if (pickedAt === -1) return
    listRef.current?.children[pickedAt]?.scrollIntoView({ block: 'center' })
  }, [picked, pickedAt])

  const copyText = entries
    .map((e) => (e.was === undefined ? e.account.username : `${e.was} -> ${e.account.username}`))
    .join('\n')
  const listCopied = copied?.key === LIST_KEY ? copied.ok : null

  /** Saves the list currently shown (after filtering) as a spreadsheet file. */
  const downloadCsv = (): void => {
    const row = ({ account }: Entry): (string | undefined)[] => [
      account.username,
      account.fullName,
      account.id,
      profileUrl(account.username)
    ]
    const csv =
      tab === 'renamed'
        ? toCsv(
            ['old_username', 'new_username', 'full_name', 'id', 'profile'],
            entries.map((e) => [e.was, ...row(e)])
          )
        : toCsv(['username', 'full_name', 'id', 'profile'], entries.map(row))
    const day = (iso: string): string => new Date(iso).toLocaleDateString('en-CA')
    const name = tab === 'kept' ? 'still-here' : tab
    downloadFile(`instaaudit-${name}-${day(a.loadedAt)}-to-${day(b.loadedAt)}.csv`, csv, 'text/csv')
  }

  /** Left and Right move between the tabs, as the tabs pattern expects. */
  const onTabKey = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const at = TABS.findIndex((t) => t.id === tab)
    const next = (at + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length
    onTab(TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <section className="people" aria-label="Accounts">
      <div className="people-bar">
        <div className="tabs" role="tablist" aria-label="Which accounts to show">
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
              onClick={() => onTab(t.id)}
              onKeyDown={onTabKey}
            >
              <span className="tab-count">{matching[t.id].length.toLocaleString()}</span>
              <span className="tab-label">
                <SeatKey kind={t.id} />
                {t.label}
              </span>
            </button>
          ))}
        </div>

        <div className="tools">
          <label className="search">
            <SearchIcon />
            <span className="visually-hidden">Find someone by username or name</span>
            <input
              ref={searchRef}
              type="search"
              placeholder="Find someone"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onQuery('')
              }}
            />
            <kbd aria-hidden="true">/</kbd>
          </label>
          <button
            disabled={entries.length === 0}
            title="Copy every username in this list"
            onClick={() => copier.copy(LIST_KEY, copyText)}
          >
            {listCopied === null ? <CopyIcon /> : listCopied ? <CheckIcon /> : <CloseIcon />}
            {listCopied === null ? 'Copy' : listCopied ? 'Copied' : 'Failed'}
          </button>
          <button
            disabled={entries.length === 0}
            title="Download this list as a spreadsheet"
            onClick={downloadCsv}
          >
            <DownloadIcon />
            CSV
          </button>
        </div>
      </div>

      <p className="visually-hidden" role="status">
        {copied !== null &&
          (copied.ok ? 'Copied' : 'Copy failed. Allow clipboard access for this site and try again.')}
      </p>

      <div id="account-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {!result.canDetectRenames && (
          <p className="notice">
            At least one of these lists has no account ids, so a changed @handle can’t be
            recognised. That account shows up twice instead: once under Gone and once under New.
          </p>
        )}

        {entries.length > 0 ? (
          <>
            <p className="hint">{HINTS[tab]}</p>
            <ul ref={listRef} className="rows" onPointerLeave={() => onSpot(null)}>
              {rows.map((entry, i) => {
                const { account, seat, was, handleTaken } = entry
                return (
                  <li
                    key={account.id ?? account.username}
                    className={i === pickedAt ? 'is-picked' : undefined}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') onSpot(seat ?? null)
                    }}
                    onFocus={() => onSpot(seat ?? null)}
                    onBlur={() => onSpot(null)}
                  >
                    <div className="who">
                      <p className="who-name">
                        <span className="handle-text">@{account.username}</span>
                        {was !== undefined ? (
                          <span className="who-was">
                            was <del>@{was}</del>
                          </span>
                        ) : (
                          <span className="who-full">{account.fullName}</span>
                        )}
                      </p>
                      <p className="who-note">
                        {seat !== undefined &&
                          describeAttendance(seating.seats[seat], state, snapshots, aIndex, bIndex)}
                        {handleTaken && '. A different account has this handle now'}
                      </p>
                    </div>
                    {seat !== undefined && snapshots.length > 2 && (
                      <Attendance present={seating.seats[seat].present} />
                    )}
                    <div className="who-actions">
                      <CopyButton
                        username={account.username}
                        copied={copied}
                        onCopy={copier.copy}
                      />
                      {!demo && (
                        <a
                          className="icon-button"
                          href={profileUrl(account.username)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open @${account.username} on Instagram`}
                          title="Open profile"
                        >
                          <ExternalIcon />
                        </a>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            {rows.length < entries.length && (
              <button className="more" onClick={() => setShowAll(true)}>
                Show all {entries.length.toLocaleString()}
              </button>
            )}
          </>
        ) : (
          <div className="nobody">
            <p>{filtered ? `Nobody here matches “${query.trim()}”.` : NOBODY[tab]}</p>
            {elsewhere.map((t) => (
              <button key={t.id} onClick={() => onTab(t.id)}>
                <SeatKey kind={t.id} />
                {matching[t.id].length.toLocaleString()} under {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default AccountList
