import {ArrowUpRight, ChevronDown, Clock3, Radio, Timer, X} from 'lucide-react'
import {useEffect, useMemo, useState} from 'react'
import {getExtensionSnapshot} from '../lib/storage'
import {clampDurationToWindow, formatDayLabel, formatDuration, getDayWindow, overlapsWindow} from '../lib/time'
import type {ExtensionSnapshot} from '../types/meeting'
import {ActiveSessionCard} from './components/active-session-card'
import {getDemoSnapshot} from './demo-data'
import {TimelineItem} from './components/timeline-item'

const GITHUB_URL = 'https://github.com/HichemTab-tech/gmeet-time'
const PRIVACY_POLICY_URL = 'https://github.com/HichemTab-tech/gmeet-time/blob/master/PRIVACY.md'
const BRAND_NAME = 'HichemTab-tech'
const DAY_OPTIONS = ['Today', 'Yesterday'] as const
const IS_POPUP_PREVIEW = import.meta.env.DEV && import.meta.env.MODE === 'popup-preview'

const EMPTY_SNAPSHOT: ExtensionSnapshot = {
    sessions: [],
    activeSessions: [],
}

function App() {
    const [snapshot, setSnapshot] = useState<ExtensionSnapshot>(EMPTY_SNAPSHOT)
    const [loading, setLoading] = useState(!IS_POPUP_PREVIEW)
    const [now, setNow] = useState(() => Date.now())
    const [aboutOpen, setAboutOpen] = useState(false)
    const [selectedDay, setSelectedDay] = useState<(typeof DAY_OPTIONS)[number]>('Today')

    useEffect(() => {
        if (IS_POPUP_PREVIEW) {
            return
        }

        let mounted = true

        async function loadSnapshot() {
            const nextSnapshot = await getExtensionSnapshot()

            if (!mounted) {
                return
            }

            setSnapshot(nextSnapshot)
            setLoading(false)
        }

        void loadSnapshot()

        const handleStorageChange = (
            _: Record<string, chrome.storage.StorageChange>,
            areaName: string,
        ) => {
            if (areaName === 'local' || areaName === 'session') {
                void loadSnapshot()
            }
        }

        chrome.storage.onChanged.addListener(handleStorageChange)

        return () => {
            mounted = false
            chrome.storage.onChanged.removeListener(handleStorageChange)
        }
    }, [])

    useEffect(() => {
        const timer = window.setInterval(() => {
            setNow(Date.now())
        }, 1000)

        return () => {
            window.clearInterval(timer)
        }
    }, [])

    const shouldUseDevelopmentSnapshot =
        import.meta.env.DEV &&
        snapshot.sessions.length === 0 &&
        snapshot.activeSessions.length === 0

    const effectiveSnapshot = useMemo(() => {
        return shouldUseDevelopmentSnapshot ? getDemoSnapshot(now) : snapshot
    }, [now, shouldUseDevelopmentSnapshot, snapshot])

    const isToday = selectedDay === 'Today'
    const day = useMemo(() => {
        const dayWindow = getDayWindow(now, isToday ? 0 : -1)
        const completed = effectiveSnapshot.sessions.filter((session) =>
            overlapsWindow(session.startedAt, session.endedAt, dayWindow.start, dayWindow.end),
        )
        const active = effectiveSnapshot.activeSessions.filter((session) =>
            overlapsWindow(session.startedAt, now, dayWindow.start, dayWindow.end),
        )

        const sessions = [...completed, ...active.map((session) => ({...session, endedAt: now}))]
        const durations = sessions.map((session) =>
            clampDurationToWindow(
                session.startedAt,
                session.endedAt,
                dayWindow.start,
                dayWindow.end,
            ),
        )

        const timeline = isToday ? completed : sessions
            .sort((left, right) => right.startedAt - left.startedAt)
            .map((session) => ({
                ...session,
                startedAt: Math.max(session.startedAt, dayWindow.start),
                endedAt: Math.min(session.endedAt, dayWindow.end),
            }))

        return {
            timeline,
            active,
            totalMeetingMs: durations.reduce((sum, value) => sum + value, 0),
            meetingCount: sessions.length,
            longestSessionMs: durations.length > 0 ? Math.max(...durations) : 0,
            label: formatDayLabel(dayWindow.start),
        }
    }, [effectiveSnapshot, isToday, now])

    return (
        <main className="min-h-screen bg-[#f3f1ec] px-2.5 py-2.5 text-slate-900">
            <div className="rounded-[18px] border border-[#ddd8cf] bg-[#f7f5f0] p-2.5 shadow-[0_10px_24px_rgba(60,46,26,0.08)]">
                <header className="mb-3 flex items-start justify-between gap-3">
                    <div>
                        <h1 className="text-[21px] font-medium tracking-tighter text-slate-950">
                            gmeet-time
                        </h1>
                        <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                            {day.label}
                        </p>
                    </div>
                    <details className="group relative">
                        <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-[10px] border border-[#d9d3c8] bg-white px-3 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-700 shadow-[0_1px_0_rgba(255,255,255,0.6)] transition hover:bg-[#fbfaf8]">
                            More
                            <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180"/>
                        </summary>
                        <div className="absolute right-0 z-10 mt-2 w-56 rounded-xl border border-[#d9d3c8] bg-white p-2 shadow-[0_12px_28px_rgba(60,46,26,0.12)]">
                            <a
                                className="flex items-center justify-between rounded-[10px] px-3 py-2 text-xs font-medium uppercase tracking-[0.14em] text-slate-600 transition hover:bg-[#f6f3ee] hover:text-slate-950"
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <span>Repository</span>
                                <ArrowUpRight className="h-3.5 w-3.5"/>
                            </a>
                            <button
                                type="button"
                                className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-xs font-medium uppercase tracking-[0.14em] text-slate-600 transition hover:bg-[#f6f3ee] hover:text-slate-950"
                                onClick={() => setAboutOpen((current) => !current)}
                            >
                                <span>About</span>
                                <ChevronDown className={`h-3.5 w-3.5 transition ${aboutOpen ? 'rotate-180' : ''}`}/>
                            </button>
                            <a
                                className="flex items-center justify-between rounded-[10px] px-3 py-2 text-xs font-medium uppercase tracking-[0.14em] text-slate-600 transition hover:bg-[#f6f3ee] hover:text-slate-950"
                                href={PRIVACY_POLICY_URL}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <span>Privacy policy</span>
                                <ArrowUpRight className="h-3.5 w-3.5"/>
                            </a>
                        </div>
                    </details>
                </header>

                <div
                    role="group"
                    aria-label="Meeting day"
                    className="mb-3 grid grid-cols-2 gap-1 rounded-[10px] border border-[#ddd7cd] bg-[#ebe7df] p-1"
                >
                    {DAY_OPTIONS.map((option) => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={selectedDay === option}
                            className={`cursor-pointer rounded-md px-3 py-1.5 text-[13px] font-medium transition ${
                                selectedDay === option
                                    ? 'bg-white text-slate-950 shadow-sm'
                                    : 'text-slate-600 hover:bg-[#f7f5f0] hover:text-slate-950'
                            }`}
                            onClick={() => setSelectedDay(option)}
                        >
                            {option}
                        </button>
                    ))}
                </div>

                {aboutOpen ? (
                    <section className="mb-4 rounded-xl border border-[#ddd7cd] bg-[#ebe7df] px-4 py-3.5">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="text-[13px] font-medium text-slate-950">
                                    About gmeet-time
                                </div>
                                <p className="mt-1.5 text-[13px] leading-5 text-slate-700">
                                    This extension automatically detects and tracks the time spent in active Google Meet
                                    sessions, building a daily timeline. No data is sent to external servers.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rounded-full p-1 text-slate-500 transition hover:text-slate-950"
                                onClick={() => setAboutOpen(false)}
                                aria-label="Close about panel"
                            >
                                <X className="h-3.5 w-3.5"/>
                            </button>
                        </div>
                    </section>
                ) : null}

                {isToday && (day.active.length > 0 ? (
                    <section className="mb-5 space-y-3">
                        {day.active.map((session) => (
                            <ActiveSessionCard key={session.id} session={session} now={now}/>
                        ))}
                    </section>
                ) : (
                    <section className="mb-5 rounded-xl border border-[#ddd7cd] bg-white px-4 py-4 shadow-[0_1px_0_rgba(255,255,255,0.7)]">
                        <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                            Current meet
                        </div>
                        <div className="mt-2 text-sm text-slate-700">
                            No active meeting detected right now.
                        </div>
                    </section>
                ))}

                <section className="mb-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <h2 className="text-[15px] font-medium tracking-[-0.03em] text-slate-950">Timeline</h2>
                        <div className="font-mono text-xs text-slate-500">{day.timeline.length} items</div>
                    </div>

                    {loading ? (
                        <div
                            className="rounded-xl border border-dashed border-[#d3cdc3] bg-white/75 px-4 py-8 text-center text-sm text-slate-500">
                            Loading timeline…
                        </div>
                    ) : day.timeline.length > 0 ? (
                        <div className="space-y-3">
                            {day.timeline.map((session) => (
                                <TimelineItem key={session.id} session={session}/>
                            ))}
                        </div>
                    ) : (
                        <div
                            className="rounded-xl border border-dashed border-[#d3cdc3] bg-white/75 px-4 py-8 text-center text-sm text-slate-500">
                            {isToday
                                ? 'No completed Meet sessions yet today. Join a meeting and the timeline will populate automatically.'
                                : 'No Meet sessions yesterday.'}
                        </div>
                    )}
                </section>

                <section className="mb-4 grid grid-cols-3 gap-2.5">
                    <div className="rounded-[10px] border border-[#d9d3c8] bg-white px-3 py-2.5 shadow-[0_1px_0_rgba(255,255,255,0.7)]">
                        <div className="flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-slate-500">
                            <Timer className="h-3.5 w-3.5"/>
                            Total
                        </div>
                        <div className="font-mono mt-1.5 text-center text-[15px] text-slate-950">{formatDuration(day.totalMeetingMs)}</div>
                    </div>
                    <div className="rounded-[10px] border border-[#d9d3c8] bg-white px-3 py-2.5 shadow-[0_1px_0_rgba(255,255,255,0.7)]">
                        <div className="flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-slate-500">
                            <Radio className="h-3.5 w-3.5"/>
                            Count
                        </div>
                        <div className="font-mono mt-1.5 text-center text-[15px] text-slate-950">{day.meetingCount}</div>
                    </div>
                    <div className="rounded-[10px] border border-[#d9d3c8] bg-white px-3 py-2.5 shadow-[0_1px_0_rgba(255,255,255,0.7)]">
                        <div className="flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-slate-500">
                            <Clock3 className="h-3.5 w-3.5"/>
                            Longest
                        </div>
                        <div className="font-mono mt-1.5 text-center text-[15px] text-slate-950">{formatDuration(day.longestSessionMs)}</div>
                    </div>
                </section>

                <footer className="px-0.5 pt-1">
                    <div className="flex items-center justify-between gap-3 text-[12px] text-slate-600">
                        <span>Built by {BRAND_NAME}</span>
                        <a
                            className="inline-flex items-center gap-1.5 transition hover:text-slate-950"
                            href={GITHUB_URL}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <ArrowUpRight className="h-3.5 w-3.5"/>
                            GitHub
                        </a>
                    </div>
                </footer>
            </div>
        </main>
    )
}

export default App
