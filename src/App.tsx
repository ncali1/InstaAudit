import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type JSX } from 'react'
import type { CompareResult, Slot, Snapshot } from '@shared/types'
import { compareLists } from '@shared/compare'
import { createDragTracker, hasFiles } from '@shared/drag'
import { guessFormat } from '@shared/parse'
import { createQueue } from '@shared/queue'
import { buildDeltas } from '@shared/trend'
import { mergeSnapshots, snapshotsFromFile } from '@shared/snapshot'
import { deleteSnapshot, exportHistory, loadSnapshots, saveSnapshots } from './history'
import HistoryPanel from './components/HistoryPanel'
import ResultsPanel from './components/ResultsPanel'
import ScriptPanel from './components/ScriptPanel'
import SignalField from './components/SignalField'
import TrendChart from './components/TrendChart'
import {
  CompareIcon,
  DownloadIcon,
  HelpIcon,
  LockIcon,
  Logo,
  PasteIcon,
  PlusIcon,
  UploadIcon
} from './components/icons'
import './App.css'

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/** A made-up comparison for the welcome screen's background. It is never shown as data. */
const DEMO: CompareResult = (() => {
  const accounts = (n: number): { username: string; href: string }[] =>
    Array.from({ length: n }, (_, i) => ({ username: String(i), href: '' }))
  return {
    missing: accounts(16),
    renamed: accounts(7).map((x) => ({ before: x, after: x })),
    added: accounts(22),
    inBoth: 640,
    canDetectRenames: true
  }
})()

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
      className="shell"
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

      <aside className="sidebar">
        <div className="brand">
          <Logo />
          <div>
            <h1>InstaAudit</h1>
            <p className="brand-tagline">Who stopped following you</p>
          </div>
        </div>

        <div className="sidebar-add">{addButtons}</div>

        <section className="sidebar-section" aria-labelledby="snapshots-title">
          <h2 id="snapshots-title" className="sidebar-label">
            Snapshots
            {snapshots.length > 0 && <span className="sidebar-count">{snapshots.length}</span>}
          </h2>
          <HistoryPanel
            snapshots={snapshots}
            deltas={deltas}
            aId={selection.aId}
            bId={selection.bId}
            onSelect={handleSelect}
            onSelectPair={selectPair}
            onDelete={handleDelete}
          />
        </section>

        <footer className="sidebar-footer">
          <button className="ghost" onClick={() => setHowToOpen(true)}>
            <HelpIcon />
            How to get your list
          </button>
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
            <SignalField result={DEMO} active={null} decorative />
            <h2 id="welcome-title">Start your follower history</h2>
            <p className="welcome-lead">
              Add a followers list now and another one later. InstaAudit shows who left, who
              joined and who changed their handle in between. Drop .json, .csv or .txt files
              anywhere on this page.
            </p>
            <div className="welcome-actions">
              {addButtons}
              <button className="ghost" onClick={() => setHowToOpen(true)}>
                <HelpIcon />
                How to get your list
              </button>
            </div>
          </section>
        ) : (
          <div className="results">
            {snapshots.length === 1 && (
              <TrendChart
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
                {snapshots.length === 1 ? 'One more to go' : 'Pick two snapshots'}
              </p>
              <p>
                {snapshots.length === 1
                  ? 'Add a second list to see who left and who joined between the two.'
                  : 'Choose an A and a B in the snapshot timeline to compare them.'}
              </p>
            </div>
          </div>
        )}
      </main>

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
