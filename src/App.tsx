import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type JSX } from 'react'
import type { Slot, Snapshot } from '@shared/types'
import { compareLists } from '@shared/compare'
import { createDragTracker, hasFiles } from '@shared/drag'
import { guessFormat } from '@shared/parse'
import { createQueue } from '@shared/queue'
import { buildDeltas } from '@shared/trend'
import { mergeSnapshots, snapshotsFromFile } from '@shared/snapshot'
import { deleteSnapshot, exportHistory, loadSnapshots, saveSnapshots } from './history'
import HistoryPanel from './components/HistoryPanel'
import ResultsPanel from './components/ResultsPanel'
import RouteMap from './components/RouteMap'
import ScriptPanel from './components/ScriptPanel'
import {
  CompareIcon,
  DownloadIcon,
  HelpIcon,
  LineIcon,
  LockIcon,
  Logo,
  PasteIcon,
  PlusIcon,
  StopsIcon,
  UploadIcon
} from './components/icons'
import './App.css'

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/** The welcome screen's picture: a line that has not been built yet, its stops still to come.
 *  Decoration only; it shows no data. */
function PlannedLine(): JSX.Element {
  const stops = ['Today', 'Next week', 'In a month']
  return (
    <svg className="planned-line" viewBox="0 0 520 120" aria-hidden="true">
      <path className="planned-track" d="M40 70 H180 L220 30 H480" />
      <path className="planned-branch" d="M330 30 L360 60 H410" />
      {[40, 220, 480].map((x, i) => (
        <g key={x}>
          <circle
            className={i === 0 ? 'planned-stop is-first' : 'planned-stop'}
            cx={x}
            cy={i === 0 ? 70 : 30}
            r={i === 0 ? 9 : 6}
          />
          <text className="planned-label" x={x} y={i === 0 ? 104 : 14}>
            {stops[i]}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** Which half of the app a phone shows. A wide screen shows both side by side. */
type View = 'compare' | 'snapshots'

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
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [selection, setSelection] = useState<Selection>({ aId: null, bId: null })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [howToOpen, setHowToOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [view, setView] = useState<View>('compare')
  const inputRef = useRef<HTMLInputElement>(null)
  const [drag] = useState(createDragTracker)
  /** Files can be dropped while others are still being read, so batches wait their turn. Errors
   *  clear when a run of batches starts, not between them, so no batch hides another's error. */
  const [enqueue] = useState(() =>
    createQueue((working) => {
      setBusy(working)
      if (working) setError(null)
    })
  )

  useEffect(() => {
    loadSnapshots()
      .then((saved) => {
        setSnapshots(saved)
        setSelection(latestPair(saved))
      })
      .catch(() =>
        setError(
          'This browser would not open its saved snapshots. You can still add lists, but they ' +
            'will be gone when you close the page.'
        )
      )
  }, [])

  /** Parses the sources (nothing leaves the browser), adds what they hold to the history and
   *  selects the newest two snapshots. A source that fails is reported; the rest still load. */
  const add = useCallback(
    (sources: (() => Promise<{ fileName: string; content: string; date: Date }>)[]) =>
      enqueue(async () => {
        const incoming: Snapshot[] = []
        const problems: string[] = []
        for (const read of sources) {
          try {
            const { fileName, content, date } = await read()
            incoming.push(...snapshotsFromFile(fileName, content, date))
          } catch (err) {
            problems.push(errorMessage(err))
          }
        }
        if (incoming.length > 0) {
          try {
            await saveSnapshots(incoming)
          } catch {
            problems.push(
              'The new snapshots are loaded, but this browser would not save them, so they will ' +
                'be gone when you close the page.'
            )
          }
          setSnapshots((current) => {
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
        files.map((file) => async () => ({
          fileName: file.name,
          content: await file.text(),
          date: new Date(file.lastModified || Date.now())
        }))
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
          return { fileName: `Pasted list.${guessFormat(content)}`, content, date: new Date() }
        }
      ]),
    [add]
  )

  /** Picking the snapshot that is already on the other side swaps the two. */
  const handleSelect = useCallback((slot: Slot, id: string) => {
    setSelection(({ aId, bId }) =>
      slot === 'a'
        ? { aId: id, bId: id === bId ? aId : bId }
        : { aId: id === aId ? bId : aId, bId: id }
    )
  }, [])

  const handleDelete = useCallback(async (id: string) => {
    setError(null)
    try {
      await deleteSnapshot(id)
    } catch {
      setError('This browser would not delete the saved snapshot.')
      return
    }
    setSnapshots((current) => {
      const remaining = current.filter((s) => s.id !== id)
      setSelection((sel) => (sel.aId === id || sel.bId === id ? latestPair(remaining) : sel))
      return remaining
    })
  }, [])

  const a = snapshots.find((s) => s.id === selection.aId) ?? null
  const b = snapshots.find((s) => s.id === selection.bId) ?? null
  const result = useMemo(() => (a && b ? compareLists(a.accounts, b.accounts) : null), [a, b])

  const deltas = useMemo(() => buildDeltas(snapshots), [snapshots])
  const selectPair = useCallback((aId: string, bId: string) => setSelection({ aId, bId }), [])
  /** On a phone, picking a pair from the snapshots list goes straight to the comparison. */
  const selectPairAndShow = useCallback(
    (aId: string, bId: string) => {
      selectPair(aId, bId)
      setView('compare')
    },
    [selectPair]
  )

  const pickFiles = (): void => inputRef.current?.click()
  const dragsFiles = (e: DragEvent): boolean => hasFiles(e.dataTransfer.types)

  const addButtons = (
    <>
      <button className="primary" disabled={busy} onClick={pickFiles}>
        <PlusIcon />
        {busy ? 'Adding…' : 'Add list'}
      </button>
      <button disabled={busy} onClick={handlePaste}>
        <PasteIcon />
        Paste
      </button>
    </>
  )

  return (
    <div
      className={`shell view-${view}`}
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

      <header className="topbar">
        <div className="brand">
          <Logo />
          <div>
            <h1>InstaAudit</h1>
            <p className="brand-tagline">Who stopped following you</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="ghost topbar-help" onClick={() => setHowToOpen(true)}>
            <HelpIcon />
            How to get your list
          </button>
          {addButtons}
        </div>
      </header>

      <aside className="rail" aria-labelledby="snapshots-title">
        <h2 id="snapshots-title" className="sign-label rail-title">
          Snapshots
          {snapshots.length > 0 && <span className="rail-count">{snapshots.length}</span>}
        </h2>
        <HistoryPanel
          snapshots={snapshots}
          deltas={deltas}
          aId={selection.aId}
          bId={selection.bId}
          onSelect={handleSelect}
          onSelectPair={selectPairAndShow}
          onDelete={handleDelete}
        />

        <footer className="rail-footer">
          {snapshots.length > 0 && (
            <button
              className="ghost"
              disabled={busy}
              title="Download every snapshot as one file, to add on another computer"
              onClick={() => exportHistory(snapshots)}
            >
              <DownloadIcon />
              Export history
            </button>
          )}
          <p className="privacy" title="Your lists are read in this browser and never uploaded">
            <LockIcon />
            Runs in your browser. Nothing is uploaded.
          </p>
        </footer>
      </aside>

      <main className="main">
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        {result && a && b ? (
          <ResultsPanel
            result={result}
            a={a}
            b={b}
            snapshots={snapshots}
            deltas={deltas}
            onSelectPair={selectPair}
          />
        ) : snapshots.length === 0 ? (
          <section className="panel welcome" aria-labelledby="welcome-title">
            <PlannedLine />
            <h2 id="welcome-title">Start your follower line</h2>
            <p className="welcome-lead">
              Add your followers list now and another one later. Each list becomes a station, and
              InstaAudit shows who left, who joined and who changed their @handle between any two.
              Drop .json, .csv or .txt files anywhere on this page.
            </p>
            <div className="welcome-actions">
              {addButtons}
              <button className="ghost" onClick={() => setHowToOpen(true)}>
                <HelpIcon />
                How to get your list
              </button>
            </div>
            <p className="privacy welcome-privacy">
              <LockIcon />
              Runs in your browser. Nothing is uploaded.
            </p>
          </section>
        ) : (
          <div className="results">
            {snapshots.length === 1 && (
              <RouteMap
                snapshots={snapshots}
                deltas={deltas}
                aId={null}
                bId={null}
                onSelectPair={selectPair}
              />
            )}
            <div className="empty-state">
              <span className="empty-state-icon">
                <CompareIcon />
              </span>
              <p className="empty-state-title">
                {snapshots.length === 1 ? 'One more stop to go' : 'Pick two snapshots'}
              </p>
              <p>
                {snapshots.length === 1
                  ? 'Add a second list to see who left and who joined between the two.'
                  : 'Choose an A and a B in your snapshots to compare them.'}
              </p>
            </div>
          </div>
        )}
      </main>

      <nav className="tabbar" aria-label="Sections">
        <button
          className={view === 'compare' ? 'is-current' : ''}
          aria-current={view === 'compare' ? 'page' : undefined}
          onClick={() => setView('compare')}
        >
          <LineIcon />
          Compare
        </button>
        <button
          className={view === 'snapshots' ? 'is-current' : ''}
          aria-current={view === 'snapshots' ? 'page' : undefined}
          onClick={() => setView('snapshots')}
        >
          <StopsIcon />
          Snapshots
          {snapshots.length > 0 && <span className="tabbar-count">{snapshots.length}</span>}
        </button>
        <button disabled={busy} onClick={handlePaste}>
          <PasteIcon />
          Paste
        </button>
        <button className="tabbar-add" disabled={busy} onClick={pickFiles}>
          <PlusIcon />
          {busy ? 'Adding…' : 'Add list'}
        </button>
      </nav>

      {dragging && (
        <div className="drop-overlay" aria-hidden="true">
          <div className="drop-target">
            <UploadIcon />
            <p>{busy ? 'Drop to add these lists next' : 'Drop to add these lists'}</p>
          </div>
        </div>
      )}

      <ScriptPanel open={howToOpen} onClose={() => setHowToOpen(false)} />
    </div>
  )
}

export default App
