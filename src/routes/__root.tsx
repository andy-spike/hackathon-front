import {
  HeadContent,
  Link,
  Scripts,
  createRootRouteWithContext,
  useRouterState,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { useStore } from '@tanstack/react-store'
import { Pause, Play, Plus } from 'lucide-react'

import TanStackQueryDevtools from '../integrations/tanstack-query/devtools'
import appCss from '../styles.css?url'
import { cn } from '#/lib/utils.ts'
import { Led, useSimClock } from '#/components/bench.tsx'
import { clockLabel, setPlaying, setSpeed, simStore  } from '#/lib/sim.ts'
import type {Speed} from '#/lib/sim.ts';

import type { QueryClient } from '@tanstack/react-query'

interface MyRouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'color-scheme', content: 'dark' },
      { title: 'Syndicate — Signal Bench' },
      {
        name: 'description',
        content:
          'Syndicate turns an investment philosophy into an AI agent that reasons out loud and trades a simulated portfolio.',
      },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
})

const NAV = [
  { to: '/', label: 'Bench' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/market', label: 'Market' },
  { to: '/settings', label: 'Settings' },
] as const

const SPEEDS: Array<Speed> = [1, 10, 100]

function Transport() {
  const playing = useStore(simStore, (s) => s.playing)
  const speed = useStore(simStore, (s) => s.speed)
  const clock = useStore(simStore, (s) => s.clock)

  return (
    <div className="flex items-center gap-2">
      <div className="hidden items-center gap-2 sm:flex">
        <span className="engraved">Sim clock</span>
        <span className="readout num text-[13px] leading-none">{clockLabel(clock)}</span>
      </div>

      <div className="bay flex items-center gap-1 p-1">
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          aria-pressed={playing}
          aria-label={playing ? 'Pause simulation' : 'Play simulation'}
          className={cn(
            'flex h-6 w-8 items-center justify-center rounded-[3px] transition-all',
            playing ? 'key-lit text-signal-hot' : 'key text-ink-2 hover:text-ink',
          )}
        >
          {playing ? (
            <Pause className="size-3 fill-current" />
          ) : (
            <Play className="size-3 fill-current" />
          )}
        </button>
        <span className="mx-0.5 h-5 w-px bg-black/70 shadow-[1px_0_0_rgba(255,255,255,0.05)]" />
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSpeed(s)}
            aria-pressed={speed === s}
            className={cn(
              'num h-6 rounded-[3px] px-2 text-[11px] leading-none transition-all',
              speed === s ? 'key-lit text-signal-hot' : 'key text-ink-3 hover:text-ink',
            )}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  )
}

function Chassis({ children }: { children: React.ReactNode }) {
  useSimClock()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const playing = useStore(simStore, (s) => s.playing)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-rule bg-chassis/88 backdrop-blur-[6px]">
        <div className="flex h-12 items-center gap-4 px-3 sm:px-4">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <span
              aria-hidden
              className="grid size-6 place-items-center rounded-[3px] border border-signal/45 bg-signal/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
            >
              <span className="block h-2.5 w-px bg-signal shadow-[0_0_6px_var(--signal)]" />
            </span>
            <span className="wordmark text-[13px] text-ink transition-colors group-hover:text-signal-hot">
              Syndicate
            </span>
          </Link>

          <span className="score-x hidden h-5 w-px lg:block" />

          <nav className="hidden items-center gap-px lg:flex">
            {NAV.map((item) => {
              const active =
                item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'relative flex h-12 items-center px-3 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors',
                    active ? 'text-ink' : 'text-ink-3 hover:text-ink-2',
                  )}
                >
                  {item.label}
                  <span
                    aria-hidden
                    className={cn(
                      'absolute inset-x-2 bottom-0 h-px transition-opacity',
                      active
                        ? 'bg-signal opacity-100 shadow-[0_0_8px_var(--signal)]'
                        : 'opacity-0',
                    )}
                  />
                </Link>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-[2px] border border-rule bg-white/3 px-2 py-1 md:inline-flex">
              <Led state={playing ? 'live' : 'idle'} />
              <span className="engraved !text-ink-2">Simulated · no real money</span>
            </span>
            <Transport />
            <Link
              to="/agents/new"
              className="inline-flex h-7 items-center gap-1.5 rounded-[3px] border border-signal/50 bg-signal/12 px-2.5 text-[11px] font-semibold tracking-[0.1em] text-signal-hot uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:bg-signal/20 hover:text-ink"
            >
              <Plus className="size-3" />
              <span className="hidden sm:inline">New agent</span>
            </Link>
          </div>
        </div>
        <nav className="flex items-center gap-px overflow-x-auto border-t border-rule px-1 lg:hidden">
          {NAV.map((item) => {
            const active = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'relative flex h-9 shrink-0 items-center px-3 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors',
                  active ? 'text-ink' : 'text-ink-3 hover:text-ink-2',
                )}
              >
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-2 bottom-0 h-px transition-opacity',
                    active ? 'bg-signal opacity-100 shadow-[0_0_8px_var(--signal)]' : 'opacity-0',
                  )}
                />
              </Link>
            )
          })}
        </nav>
      </header>

      <main className="min-h-0 flex-1">{children}</main>

      <footer className="border-t border-rule px-4 py-2.5">
        <p className="engraved dim">
          Syndicate · simulated portfolio · synthetic prices and reasoning · no broker, no real
          orders
        </p>
      </footer>
    </div>
  )
}

const DIRECTION_CONTRACT = `<!--\nTHESIS: Syndicate is a bench of instruments, not a dashboard of cards. It refuses the\nfintech card grid and the hero-metric template; the portfolio reads off a meter bridge\nand every agent occupies a channel on the same chassis.\nOWN-WORLD: Anodized graphite plates on a cold chassis, hairline engraved rules, recessed\nscreen wells with an etched measurement grid, amber tabular readouts, one hot orange\ntrace. No green: losses read cold steel. Archivo engraved caps, Azeret Mono for every\nnumber.\nSTORY: A philosophy in plain words becomes a channel on the bench that reasons out loud\nand trades. The user watches, then builds another.\nFIRST VIEWPORT: Chassis header with a transport seated in a milled bay, then the meter\nbridge across the full width with the scope running edge to edge beneath its readouts,\nthen the bench: channel rail left, live feed centre, allocation right. The scope sits in\nthe bridge rather than over the feed because the bridge is the portfolio's instrument and\nthe trace is its needle; splitting them would give the composite a column's width instead\nof the chassis's. The primary action, NEW AGENT, sits at the top-right of the chassis.\nFORM: Instrument bench / signal analyser. No seed key: the world was not rolled here. ADR\n0003 pins it and records the hand — Bloomberg-style dark terminal, tote board, Factory\nRecords catalogue sleeve, green phosphor scope — with green phosphor rejected by the user\nas contrived and the instrument bench chosen.\nFINISH: unreviewed and undocumented is unfinished; this build ends with the finish\nreview, the verdict, DESIGN.md, and every shipping raster carrying its provenance.\n-->`

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {/* Direction contract. An HTML comment, not a JSX one: a JSX comment is
            stripped at compile time and a contract the build erases is a contract
            nobody can audit. */}
        <div hidden dangerouslySetInnerHTML={{ __html: DIRECTION_CONTRACT }} />
        <Chassis>{children}</Chassis>
        <TanStackDevtools
          config={{ position: 'bottom-right' }}
          plugins={[
            { name: 'Tanstack Router', render: <TanStackRouterDevtoolsPanel /> },
            TanStackQueryDevtools,
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
