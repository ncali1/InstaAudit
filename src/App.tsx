import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type JSX,
  type ReactNode
} from 'react'
import type { Account, Snapshot } from '@shared/types'
import { describeAttendance } from '@shared/attendance'
import { compareLists } from '@shared/compare'
import { describeCopy } from '@shared/copied'
import { formatDay } from '@shared/dates'
import { demoSnapshots } from '@shared/demo'
import { createDragTracker, hasFiles } from '@shared/drag'
import { matchesQuery } from '@shared/match'
import { guessFormat } from '@shared/parse'
import { profileUrl } from '@shared/profile'
import { createQueue } from '@shared/queue'
import { buildSeating, seatOf, seatStates, SeatState } from '@shared/seating'
import { buildDeltas } from '@shared/trend'
import { mergeSnapshots, snapshotsFromFile } from '@shared/snapshot'
import { deleteSnapshot, exportHistory, loadSnapshots, saveSnapshots } from './history'
import { isPhone } from './device'
import AccountList, { type Tab } from './components/AccountList'
import CopySheet, { type CopyWay } from './components/CopySheet'
import House, { type HouseHandle } from './components/House'
import ListsSheet from './components/ListsSheet'
import ScriptPanel from './components/ScriptPanel'
import SeatKey from './components/SeatKey'
import Timeline from './components/Timeline'
import {
  HelpIcon,
  ListsIcon,
  LockIcon,
  Logo,
  PasteIcon,
  PhoneIcon,
  PlusIcon,
  UploadIcon
} from './components/icons'
import './App.css'

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/** The empty house on the welcome screen: just seats, nobody's data. */
const EMPTY_SEATS = 340
const EMPTY_HOUSE = new Uint8Array(EMPTY_SEATS).fill(SeatState.Away)

/** Opening the page with this at the end of its address shows the made-up audience. */
const DEMO_HASH = '#demo'
/** And with this, it is ready to take the lists from another device's screen. */
const COPY_HASH = '#copy'

const STATE_LABELS: Record<SeatState, string> = {
  [SeatState.Later]: '',
  [SeatState.Away]: '',
  [SeatState.Kept]: 'Still here',
  [SeatState.Renamed]: 'Renamed',
  [SeatState.New]: 'New',
  [SeatState.Gone]: 'Gone'
}

const STATE_TABS: Partial<Record<SeatState, Tab>> = {
  [SeatState.Kept]: 'kept',
  [SeatState.Renamed]: 'renamed',
  [SeatState.New]: 'new',
  [SeatState.Gone]: 'gone'
}

interface Selection {
  aId: string | null
  bId: string | null
}

/** The newest snapshot as B and the one before it as A. */
function latestPair(snapshots: Snapshot[]): Selection {
  return {
    aId: snapshots.length > 1 ? snapshots[snapshots.length - 2].id : null,
    bId: snapshots.length > 0 ? snapshots[snapshots.length - 1].id : null
  }
}

function App(): JSX.Element {
  const [saved, setSaved] = useState<Snapshot[]>([])
  const [selection, setSelection] = useState<Selection>({ aId: null, bId: null })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [howToOpen, setHowToOpen] = useState(false)
  const [listsOpen, setListsOpen] = useState(false)
  const [copying, setCopying] = useState<CopyWay | null>(null)
  /** Good news: what the last copy from another device brought. */
  const [note, setNote] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  /** False until the browser has said what is saved, so the welcome never flashes past. */
  const [loaded, setLoaded] = useState(false)
  /** The made-up audience, while it is being looked at. It is never saved. */
  const [demo, setDemo] = useState<Snapshot[] | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [drag] = useState(createDragTracker)
  /** Files can be dropped while others are still being read, so batches wait their turn. Errors
   *  clear when a run of batches starts, not between them, so no batch hides another's error. */
  const [enqueue] = useState(() =>
    createQueue((working) => {
      setBusy(working)
      if (!working) return
      setError(null)
      setNote(null)
    })
  )

  const openDemo = useCallback(() => {
    const lists = demoSnapshots(new Date())
    setDemo(lists)
    setSelection(latestPair(lists))
  }, [])

  const closeDemo = (): void => {
    setDemo(null)
    setSelection(latestPair(saved))
    if (location.hash === DEMO_HASH) history.replaceState(null, '', location.pathname)
  }

  useEffect(() => {
    if (location.hash === DEMO_HASH) openDemo()
    if (location.hash === COPY_HASH) {
      setCopying('receive')
      history.replaceState(null, '', location.pathname)
    }
    loadSnapshots()
      .then((lists) => {
        setSaved(lists)
        if (location.hash !== DEMO_HASH) setSelection(latestPair(lists))
      })
      .catch(() => {
        // Nothing of the demo is ever saved, so a browser that can't save is no news there.
        if (location.hash === DEMO_HASH) return
        setError(
          'This browser would not open your saved lists. You can still add lists, but they ' +
            'will be gone when you close the page.'
        )
      })
      .finally(() => setLoaded(true))
  }, [openDemo])

  /** Parses the sources (nothing leaves the browser), adds what they hold to the history and
   *  selects the newest two lists. A source that fails is reported; the rest still load. */
  const add = useCallback(
    (sources: (() => Promise<Snapshot[]>)[]) =>
      enqueue(async () => {
        const incoming: Snapshot[] = []
        const problems: string[] = []
        for (const read of sources) {
          try {
            incoming.push(...(await read()))
          } catch (err) {
            problems.push(errorMessage(err))
          }
        }
        if (incoming.length > 0) {
          try {
            await saveSnapshots(incoming)
          } catch {
            problems.push(
              'The new lists are loaded, but this browser would not save them, so they will be ' +
                'gone when you close the page.'
            )
          }
          setDemo(null)
          setSaved((current) => {
            const merged = mergeSnapshots(current, incoming)
            setSelection(latestPair(merged))
            return merged
          })
        }
        if (problems.length > 0) {
          setError((current) => [...(current ? [current] : []), ...problems].join(' '))
        }
      }),
    [enqueue]
  )

  const handleFiles = useCallback(
    (files: File[]) =>
      add(
        files.map(
          (file) => async () =>
            snapshotsFromFile(
              file.name,
              await file.text(),
              new Date(file.lastModified || Date.now())
            )
        )
      ),
    [add]
  )

  const handlePaste = useCallback(
    () =>
      add([
        async () => {
          let content: string
          try {
            content = await navigator.clipboard.readText()
          } catch {
            throw new Error(
              'Could not read the clipboard. Allow clipboard access for this site, or save the ' +
                'list as a file and choose that instead.'
            )
          }
          if (!content.trim()) throw new Error('The clipboard is empty.')
          return snapshotsFromFile(`Pasted list.${guessFormat(content)}`, content, new Date())
        }
      ]),
    [add]
  )

  /** Lists read off another device's screen. The ones already here are left as they are. */
  const handleReceive = (content: string): void => {
    const lists = snapshotsFromFile('history.json', content, new Date())
    const fresh = lists.filter((list) => !saved.some((s) => s.id === list.id))
    setCopying(null)
    add([async () => fresh]).then(() => setNote(describeCopy(lists.length, fresh.length)))
  }

  const handleDelete = useCallback(async (id: string) => {
    setError(null)
    try {
      await deleteSnapshot(id)
    } catch {
      setError('This browser would not delete that list.')
      return
    }
    setSaved((current) => {
      const remaining = current.filter((s) => s.id !== id)
      setSelection((sel) => (sel.aId === id || sel.bId === id ? latestPair(remaining) : sel))
      return remaining
    })
  }, [])

  const snapshots = demo ?? saved
  const deltas = useMemo(() => buildDeltas(snapshots), [snapshots])
  const seating = useMemo(() => buildSeating(snapshots), [snapshots])

  const aIndex = snapshots.findIndex((s) => s.id === selection.aId)
  const bIndex = snapshots.findIndex((s) => s.id === selection.bId)
  const a = snapshots[aIndex] ?? null
  const b = snapshots[bIndex] ?? null
  const result = useMemo(() => (a && b ? compareLists(a.accounts, b.accounts) : null), [a, b])
  const selectIndexes = useCallback(
    (from: number, to: number) =>
      setSelection({ aId: snapshots[from].id, bId: snapshots[to].id }),
    [snapshots]
  )

  const states = useMemo(
    () => (b ? seatStates(seating, snapshots, a, b, result) : null),
    [seating, snapshots, a, b, result]
  )
  /** The house as it was at the older list, which it shows for a moment before anyone leaves. */
  const olderHouse = useMemo(
    () => (a && b ? seatStates(seating, snapshots, null, a, null) : null),
    [seating, snapshots, a, b]
  )
  /** Who sits in each seat, under the name they had in the lists being compared. */
  const faces = useMemo(() => {
    const accounts: Account[] = seating.seats.map((seat) => seat.account)
    for (const list of [a, b]) {
      for (const account of list?.accounts ?? []) {
        const seat = list && seatOf(seating, list.id, account.username)
        if (seat !== null && seat !== undefined) accounts[seat] = account
      }
    }
    return accounts
  }, [seating, a, b])
  const formerNames = useMemo(() => {
    const names = new Map<number, string>()
    for (const { before, after } of result?.renamed ?? []) {
      const seat = b && seatOf(seating, b.id, after.username)
      if (seat !== null && seat !== undefined) names.set(seat, before.username)
    }
    return names
  }, [seating, b, result])

  const [tab, setTab] = useState<Tab>('gone')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<number | null>(null)
  const houseRef = useRef<HouseHandle>(null)
  const spot = useCallback((seat: number | null) => houseRef.current?.spotlight(seat), [])

  /** Another set of lists starts fresh. Another pair of the same ones keeps the tab and filter,
   *  so dragging through time can follow one person or one kind of change. */
  const [shownSnapshots, setShownSnapshots] = useState(snapshots)
  if (snapshots !== shownSnapshots) {
    setShownSnapshots(snapshots)
    setTab('gone')
    setQuery('')
  }
  const [shownResult, setShownResult] = useState(result)
  if (result !== shownResult) {
    setShownResult(result)
    setPicked(null)
  }

  const lit = useMemo(() => {
    if (!states || query.trim() === '') return null
    return Uint8Array.from(states, (state, i) =>
      state !== SeatState.Later && matchesQuery(faces[i], query, formerNames.get(i)) ? 1 : 0
    )
  }, [states, faces, formerNames, query])

  /** Shows a seat's row in the list, where the two stand side by side. On a phone the list is
   *  further down the page: its tab would change out of sight, and the name plate says it all. */
  const pickSeat = (seat: number): void => {
    const next = states && STATE_TABS[states[seat] as SeatState]
    if (!next || !result || !window.matchMedia('(min-width: 1000px)').matches) return
    setTab(next)
    setQuery('')
    setPicked(seat)
  }

  const plate = (seat: number, pinned: boolean): ReactNode => {
    if (!states) return null
    const state = states[seat] as SeatState
    const { username } = faces[seat]
    const former = formerNames.get(seat)
    // With one list there is nothing to say about anyone but their name.
    const note = a
      ? describeAttendance(seating.seats[seat], state, snapshots, aIndex, bIndex)
      : null
    return (
      <>
        <strong className="handle-text">@{username}</strong>
        {former !== undefined && <span className="handle-text">was @{former}</span>}
        {a && STATE_LABELS[state] && <span className="plate-state">{STATE_LABELS[state]}</span>}
        {note && <span>{note}</span>}
        {pinned && !demo && (
          <a href={profileUrl(username)} target="_blank" rel="noreferrer">
            Open profile
          </a>
        )}
      </>
    )
  }

  const pickFiles = (): void => inputRef.current?.click()
  const dragsFiles = (e: DragEvent): boolean => hasFiles(e.dataTransfer.types)

  const phone = isPhone()
  const addList = (main: boolean): JSX.Element => (
    <button className={main ? 'primary' : ''} disabled={busy} onClick={pickFiles}>
      <PlusIcon />
      {busy ? 'Adding…' : 'Add list'}
    </button>
  )
  const pasteButton = (
    <button disabled={busy} onClick={handlePaste}>
      <PasteIcon />
      Paste
    </button>
  )
  const copyButton = (
    <button className={phone ? 'primary' : ''} onClick={() => setCopying('receive')}>
      <PhoneIcon />
      Copy from your {phone ? 'computer' : 'phone'}
    </button>
  )
  const privacy = (
    <p className="privacy">
      <LockIcon />
      Runs in your browser. Nothing is uploaded.
    </p>
  )

  const gone = result?.missing.length ?? 0
  const anyAway = states?.includes(SeatState.Away) ?? false
  const people = (n: number): string => n.toLocaleString()

  let headline = 'Nobody’s seated yet'
  let sub: ReactNode = null
  if (b && !result) {
    headline = `${people(b.accounts.length)} seated`
    sub =
      `That’s everyone in your ${formatDay(b.loadedAt)} list. Add another in a week or two to ` +
      'see whose seat is empty.'
  } else if (a && b) {
    const from = formatDay(a.loadedAt)
    const to = formatDay(b.loadedAt)
    headline = gone === 0 ? 'Full house' : `${people(gone)} empty ${gone === 1 ? 'seat' : 'seats'}`
    sub =
      gone === 0
        ? `Everyone in your ${from} list is still in your ${to} list.`
        : `${people(gone)} ${gone === 1 ? 'account' : 'accounts'} in your ${from} list ` +
          `${gone === 1 ? 'is' : 'are'} missing from your ${to} list.`
  }

  return (
    <div
      className={`app${result ? ' has-list' : ''}`}
      onDragEnter={(e) => {
        if (!dragsFiles(e)) return
        setDragging(drag.enter())
      }}
      onDragOver={(e) => {
        if (dragsFiles(e)) e.preventDefault()
      }}
      onDragLeave={(e) => {
        if (!dragsFiles(e)) return
        setDragging(drag.leave())
      }}
      onDrop={(e) => {
        if (!dragsFiles(e)) return
        e.preventDefault()
        setDragging(drag.drop())
        const files = [...e.dataTransfer.files]
        if (files.length > 0) handleFiles(files)
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".json,.csv,.txt"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          // Reset so choosing the same file again still fires a change event.
          e.target.value = ''
          if (files.length > 0) handleFiles(files)
        }}
      />

      <main className="room">
        <header className="topbar">
          <p className="brand">
            <Logo />
            InstaAudit
          </p>
          <div className="topbar-actions">
            <button className="ghost" onClick={() => setHowToOpen(true)}>
              <HelpIcon />
              <span>How to get your list</span>
            </button>
            {snapshots.length > 0 && (
              <div className="topbar-lists">
                <button onClick={() => setListsOpen(true)}>
                  <ListsIcon />
                  Your lists
                </button>
                {pasteButton}
                {addList(true)}
              </div>
            )}
          </div>
        </header>

        {demo && (
          <p className="demo-note">
            This audience is made up, so you can look around.
            <button onClick={closeDemo}>Close it</button>
          </p>
        )}
        {note && (
          <p className="demo-note" role="status">
            {note}
            <button onClick={() => setNote(null)}>OK</button>
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {b && states ? (
          <>
            <div className="statement">
              <h1>{headline}</h1>
              <p>{sub}</p>
            </div>
            <House
              key={demo ? 'demo' : 'saved'}
              ref={houseRef}
              opening={seating.opening}
              states={states}
              arriving={olderHouse}
              lit={lit}
              label={
                result
                  ? `An auditorium with a seat for every follower: ${people(gone)} gone, ` +
                    `${people(result.added.length)} new, ${people(result.renamed.length)} renamed, ` +
                    `${people(result.inBoth - result.renamed.length)} still here.`
                  : `An auditorium with ${people(b.accounts.length)} followers seated.`
              }
              plate={plate}
              onPick={pickSeat}
            />
            {result && (
              <>
                <ul className="keys" aria-label="What the seats mean">
                  <li>
                    <SeatKey kind="gone" /> Gone
                  </li>
                  <li>
                    <SeatKey kind="new" /> New
                  </li>
                  <li>
                    <SeatKey kind="renamed" /> Renamed
                  </li>
                  <li>
                    <SeatKey kind="kept" /> Still here
                  </li>
                  {anyAway && (
                    <li>
                      <SeatKey kind="away" /> Left earlier
                    </li>
                  )}
                  {seating.seats.length > seating.opening && (
                    <li>
                      <span className="rail-key" /> Behind the rail: joined after{' '}
                      {formatDay(snapshots[0].loadedAt)}
                    </li>
                  )}
                </ul>
                <Timeline
                  snapshots={snapshots}
                  deltas={deltas}
                  aIndex={aIndex}
                  bIndex={bIndex}
                  onChange={selectIndexes}
                >
                  {privacy}
                </Timeline>
              </>
            )}
            {!result && privacy}
          </>
        ) : loaded ? (
          <div className="welcome">
            <div className="statement">
              <h1>{headline}</h1>
              <p>
                Add your followers list and everyone in it takes a seat. Add another in a week or
                two, and you’ll see who got up and left, who just sat down, and who came back under
                a new @handle.
              </p>
            </div>
            <div className="welcome-actions">
              {/* The scan scripts need a computer, so a phone's lists come from there. */}
              {phone && copyButton}
              {addList(!phone)}
              {pasteButton}
              {!phone && copyButton}
              <button className="ghost look-around" onClick={openDemo}>
                Look around with a made-up audience
              </button>
            </div>
            <House
              opening={EMPTY_SEATS}
              states={EMPTY_HOUSE}
              label="An empty auditorium, seen from the stage."
            />
            {privacy}
          </div>
        ) : null}
      </main>

      {result && a && b && (
        <AccountList
          result={result}
          a={a}
          b={b}
          aIndex={aIndex}
          bIndex={bIndex}
          snapshots={snapshots}
          seating={seating}
          tab={tab}
          onTab={(next) => {
            setTab(next)
            setPicked(null)
          }}
          query={query}
          onQuery={setQuery}
          picked={picked}
          onSpot={spot}
          demo={demo !== null}
        />
      )}

      {snapshots.length > 0 && (
        <nav className="dock" aria-label="Your lists">
          <button onClick={() => setListsOpen(true)}>
            <ListsIcon />
            Your lists
          </button>
          {pasteButton}
          {addList(true)}
        </nav>
      )}

      {dragging && (
        <div className="drop-overlay" aria-hidden="true">
          <div className="drop-target">
            <UploadIcon />
            <p>{busy ? 'Drop to add these lists next' : 'Drop to add these lists'}</p>
          </div>
        </div>
      )}

      <ListsSheet
        open={listsOpen}
        snapshots={snapshots}
        deltas={deltas}
        demo={demo !== null}
        busy={busy}
        onClose={() => setListsOpen(false)}
        onCompare={(index) => {
          selectIndexes(index - 1, index)
          setListsOpen(false)
        }}
        onDelete={handleDelete}
        onExport={() => exportHistory(saved)}
        onCopy={() => {
          setListsOpen(false)
          setCopying(phone ? 'receive' : 'send')
        }}
      />
      <CopySheet
        way={copying}
        onWay={setCopying}
        snapshots={saved}
        onReceive={handleReceive}
        address={`${location.origin}${location.pathname}${COPY_HASH}`}
      />
      <ScriptPanel open={howToOpen} onClose={() => setHowToOpen(false)} />
    </div>
  )
}

export default App
