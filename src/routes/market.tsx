import * as React from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { Search } from 'lucide-react'

import { Chip, Delta, Meter, Plate, Trace, Well } from '#/components/bench.tsx'
import { cn } from '#/lib/utils.ts'
import { INSTRUMENTS, MARKETS, simStore, usd  } from '#/lib/sim.ts'
import type {Market} from '#/lib/sim.ts';

export const Route = createFileRoute('/market')({ component: MarketBrowser })

function MarketBrowser() {
  const agents = useStore(simStore, (s) => s.agents)
  const [market, setMarket] = React.useState<Market | 'All'>('All')
  const [query, setQuery] = React.useState('')
  const [selected, setSelected] = React.useState(INSTRUMENTS[0].symbol)

  const q = query.trim().toLowerCase()
  const rows = INSTRUMENTS.filter(
    (i) =>
      (market === 'All' || i.market === market) &&
      (q === '' || i.symbol.toLowerCase().includes(q) || i.label.toLowerCase().includes(q)),
  )

  const instrument = INSTRUMENTS.find((i) => i.symbol === selected) ?? rows.at(0) ?? INSTRUMENTS[0]
  const holders = agents.filter((a) => a.positions.some((p) => p.symbol === instrument.symbol))
  const heldSymbols = new Set(agents.flatMap((a) => a.positions.map((p) => p.symbol)))

  return (
    <div className="grid min-h-[calc(100dvh-5.9rem)] gap-3 p-3 sm:p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      <Plate
        label={`Market · ${rows.length} instruments`}
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <div className="well flex items-center gap-1.5 rounded-[3px] px-2">
              <Search className="size-3 text-ink-3" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter"
                aria-label="Filter instruments"
                className="h-6 w-24 bg-transparent text-[11.5px] text-ink placeholder:text-ink-3 focus:outline-none sm:w-32"
              />
            </div>
            <div className="well flex gap-px rounded-[3px] p-px">
              {(['All', ...MARKETS] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMarket(m)}
                  aria-pressed={market === m}
                  className={cn(
                    'h-5 rounded-[2px] px-1.5 text-[9.5px] font-bold tracking-[0.12em] uppercase transition-colors',
                    market === m
                      ? 'bg-signal/18 text-signal shadow-[inset_0_0_0_1px_rgba(255,107,26,0.35)]'
                      : 'text-ink-3 hover:bg-white/6 hover:text-ink',
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        }
        bodyClassName="overflow-x-auto"
      >
        {rows.length === 0 ? (
          <p className="px-3 py-10 text-center text-[12px] text-ink-3">
            Nothing matches “{query}”. Clear the filter to see all {INSTRUMENTS.length} instruments.
          </p>
        ) : (
          <table className="stack-table w-full text-[12.5px] sm:min-w-[760px]">
            <thead>
              <tr className="border-b border-rule">
                {['Symbol', 'Market', 'Last', 'Session', 'Trace', 'On the bench'].map((h, i) => (
                  <th
                    key={h}
                    className={cn(
                      'engraved px-3 py-1.5',
                      i === 2 || i === 3 ? 'text-right' : 'text-left',
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/50">
              {rows.map((i) => (
                <tr
                  key={i.symbol}
                  onClick={() => setSelected(i.symbol)}
                  className={cn(
                    'cursor-pointer transition-colors hover:bg-white/[0.03]',
                    i.symbol === instrument.symbol && 'bg-signal/6',
                  )}
                >
                  <td data-label="" className="px-3 py-2">
                    <span className="num font-semibold text-amber">{i.symbol}</span>
                    <span className="ml-2 text-[11.5px] text-ink-3">{i.label}</span>
                  </td>
                  <td data-label="Market" className="px-3 py-2">
                    <Chip tone={i.market}>{i.market}</Chip>
                  </td>
                  <td data-label="Last" className="num px-3 py-2 text-right text-ink">
                    {usd(i.price, i.price > 1000 ? 0 : 2)}
                  </td>
                  <td data-label="Session" className="px-3 py-2 text-right">
                    <Delta value={i.changePct} />
                  </td>
                  <td data-label="Trace" data-role="wide" className="w-28 px-3 py-1.5">
                    <Well className="h-6">
                      <Trace
                        series={i.series.slice(-50)}
                        tone={i.changePct >= 0 ? 'signal' : 'steel'}
                        height={22}
                        strokeWidth={1.1}
                      />
                    </Well>
                  </td>
                  <td data-label="On the bench" className="px-3 py-2 text-[11.5px] text-ink-3">
                    {heldSymbols.has(i.symbol)
                      ? agents
                          .filter((a) => a.positions.some((p) => p.symbol === i.symbol))
                          .map((a) => a.name)
                          .join(', ')
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Plate>

      <div className="flex flex-col gap-3">
        <Plate label="Instrument">
          <div className="p-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="num text-[22px] leading-none font-semibold text-amber">
                {instrument.symbol}
              </span>
              <span className="text-[12.5px] text-ink-3">{instrument.label}</span>
              <Chip tone={instrument.market} className="ml-auto">
                {instrument.market}
              </Chip>
            </div>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="readout num text-[28px] leading-none">
                {usd(instrument.price, instrument.price > 1000 ? 0 : 2)}
              </span>
              <Delta value={instrument.changePct} className="text-[14px]" />
            </div>

            <Well className="mt-3 h-28" etched="coarse">
              <Trace
                series={instrument.series}
                tone={instrument.changePct >= 0 ? 'signal' : 'steel'}
                filled
                height={110}
                strokeWidth={1.5}
              />
            </Well>

            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
              {[
                ['Session high', usd(Math.max(...instrument.series), 2)],
                ['Session low', usd(Math.min(...instrument.series), 2)],
                [
                  'Range',
                  `${(
                    ((Math.max(...instrument.series) - Math.min(...instrument.series)) /
                      instrument.price) *
                    100
                  ).toFixed(1)}%`,
                ],
                ['Ticks', instrument.series.length.toString()],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="engraved">{k}</dt>
                  <dd className="num mt-0.5 text-[13px] text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Plate>

        <Plate
          label={`Held by · ${holders.length}`}
          className="flex-1"
          bodyClassName="divide-y divide-rule/60"
        >
          {holders.length === 0 ? (
            <p className="px-3 py-6 text-[12px] leading-relaxed text-ink-3">
              No agent on the bench holds {instrument.symbol}. An agent trading{' '}
              {instrument.market.toLowerCase()} could pick it up if its philosophy argues for it.
            </p>
          ) : (
            holders.map((agent) => {
              const p = agent.positions.find((x) => x.symbol === instrument.symbol)!
              const weight = (p.qty * p.last) / Math.max(1, agent.positions.reduce((s, x) => s + x.qty * x.last, 0))
              return (
                <Link
                  key={agent.id}
                  to="/agents/$agentId"
                  params={{ agentId: agent.id }}
                  className="block px-3 py-2.5 transition-colors hover:bg-white/[0.03]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-ink">{agent.name}</span>
                    <span className="num text-[12px] text-ink-2">
                      {p.qty.toLocaleString('en-US', { maximumFractionDigits: 2 })} @ {usd(p.entry)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="engraved dim">
                      {(weight * 100).toFixed(1)}% of its book
                    </span>
                    <Delta value={(p.last / p.entry - 1) * 100} className="text-[11.5px]" />
                  </div>
                  <Meter pct={weight * 100} className="mt-1.5" />
                </Link>
              )
            })
          )}
        </Plate>
      </div>
    </div>
  )
}
