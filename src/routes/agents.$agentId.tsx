import * as React from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { ArrowLeft, SendHorizontal } from 'lucide-react'

import { Cell, Chip, Delta, Led, Meter, Plate, Trace, Well } from '#/components/bench.tsx'
import { Feed } from '#/components/feed.tsx'
import { cn } from '#/lib/utils.ts'
import {
  agentBook,
  agentCash,
  agentInvested,
  agentPnlPct,
  modelById,
  positionBookValue,
  positionPnlPct,
  positionWeight,
  presetById,
  simStore,
  toggleAgent,
  usd
  
} from '#/lib/sim.ts'
import type {Agent} from '#/lib/sim.ts';

export const Route = createFileRoute('/agents/$agentId')({ component: AgentDetail })

/** Mock replies (ADR 0004). Keyed loosely so the answer tracks the question. */
function replyFor(agent: Agent, question: string) {
  const q = question.toLowerCase()
  const preset = presetById(agent.presetId)
  if (q.includes('sell') || q.includes('sold') || q.includes('cut') || q.includes('exit'))
    return `I cut it because the reason I owned it stopped being true, not because the price moved. My stop sits at ${agent.constraint.stopLoss}% and I do not argue with it once it is hit.`
  if (q.includes('why') || q.includes('reason') || q.includes('thesis'))
    return `${preset ? `${preset.tenets[0]}. ` : ''}${agent.philosophy.split('. ')[0]}. Everything I hold has to survive that sentence, and right now ${agent.positions[0]?.label ?? 'the book'} still does.`
  if (q.includes('cash'))
    return `I am capped at ${agent.constraint.maxCash}% cash. Holding more than that is a market call I was not hired to make, so anything above it gets put to work.`
  if (q.includes('risk') || q.includes('stop'))
    return `Risk profile is ${agent.risk.toLowerCase()} and the stop-loss is ${agent.constraint.stopLoss}%. That pair, not my conviction, decides how large I get and how fast I leave.`
  if (q.includes('buy') || q.includes('add'))
    return `I would add on weakness, not on strength. Give me a drawdown that does not change the story and I will use the ${agent.constraint.maxCash}% cash band I am carrying.`
  return `I trade ${agent.market.toLowerCase()} on one idea: ${agent.philosophy.split('. ')[0].toLowerCase()}. Ask me why I hold something and I will show you the sentence it has to satisfy.`
}

interface ChatTurn {
  id: number
  role: 'user' | 'agent'
  text: string
  revealed: number
}

function ChatBox({ agent }: { agent: Agent }) {
  const model = modelById(agent.modelId)
  const [turns, setTurns] = React.useState<Array<ChatTurn>>([])
  const [input, setInput] = React.useState('')
  const nextId = React.useRef(1)
  const scroller = React.useRef<HTMLDivElement>(null)

  // Type the agent's reply out, same as the feed. Mock, no model call.
  React.useEffect(() => {
    const last = turns.at(-1)
    if (!last || last.role !== 'agent' || last.revealed >= last.text.length) return
    const id = setTimeout(() => {
      setTurns((t) =>
        t.map((x) =>
          x.id === last.id ? { ...x, revealed: Math.min(x.text.length, x.revealed + 3) } : x,
        ),
      )
    }, 16)
    return () => clearTimeout(id)
  }, [turns])

  React.useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [turns])

  function send(text: string) {
    const q = text.trim()
    if (!q) return
    setTurns((t) => [
      ...t,
      { id: nextId.current++, role: 'user', text: q, revealed: q.length },
      { id: nextId.current++, role: 'agent', text: replyFor(agent, q), revealed: 0 },
    ])
    setInput('')
  }

  const prompts = ['Why are you holding this?', 'What would make you sell?', 'How much cash?']

  return (
    <Plate
      label={`Ask ${agent.name}`}
      aside={
        <span className="engraved dim hidden  sm:inline">{model.name} · simulated</span>
      }
      className="min-h-[320px] flex-1"
      bodyClassName="flex flex-col"
    >
      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {turns.length === 0 && (
          <div className="flex h-full flex-col items-start justify-center gap-2.5">
            <p className="max-w-[52ch] text-[12px] leading-relaxed text-ink-3">
              {agent.name} answers from its philosophy, not from a script you can move. Replies are
              mock text — no model is called.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {prompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => send(p)}
                  className="rounded-[2px] border border-rule bg-white/3 px-2 py-1 text-[11.5px] text-ink-2 transition-colors hover:border-signal/40 hover:text-ink"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn) =>
          turn.role === 'user' ? (
            <p
              key={turn.id}
              className="ml-auto max-w-[46ch] rounded-[3px] border border-rule bg-white/5 px-2.5 py-1.5 text-[12.5px] text-ink"
            >
              {turn.text}
            </p>
          ) : (
            <div key={turn.id} className="flex max-w-[62ch] gap-2">
              <Led state={turn.revealed < turn.text.length ? 'live' : 'idle'} className="mt-1.5" />
              <p
                className={cn(
                  'text-[12.5px] leading-[1.6]',
                  turn.revealed < turn.text.length ? 'text-ink caret' : 'text-ink-2',
                )}
              >
                {turn.text.slice(0, turn.revealed)}
              </p>
            </div>
          ),
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
        className="flex items-center gap-2 border-t border-rule p-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask ${agent.name} about its book…`}
          aria-label={`Ask ${agent.name}`}
          className="well h-8 flex-1 rounded-[3px] px-2.5 text-[12.5px] text-ink placeholder:text-ink-3 focus-visible:outline-signal"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="flex h-8 w-9 items-center justify-center rounded-[3px] border border-signal/50 bg-signal/14 text-signal-hot transition-colors hover:bg-signal/24 hover:text-ink disabled:border-rule disabled:bg-transparent disabled:text-ink-3"
        >
          <SendHorizontal className="size-3.5" />
        </button>
      </form>
    </Plate>
  )
}

function AgentDetail() {
  const { agentId } = Route.useParams()
  const state = useStore(simStore)
  const agent = state.agents.find((a) => a.id === agentId)
  const speaking = state.speakingId === agentId

  if (!agent) {
    return (
      <div className="p-4">
        <Plate label="Channel not found">
          <div className="space-y-3 p-6">
            <p className="text-[13px] text-ink-2">
              No agent runs under <span className="num text-amber">{agentId}</span>. It may have been
              removed from the bench.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[12px] text-signal-hot hover:text-ink"
            >
              <ArrowLeft className="size-3.5" />
              Back to the bench
            </Link>
          </div>
        </Plate>
      </div>
    )
  }

  const preset = presetById(agent.presetId)
  const model = modelById(agent.modelId)
  const pnl = agentPnlPct(agent)
  const book = agentBook(agent, state)
  const gross = agentInvested(agent, state)
  const worst = agent.positions.length
    ? Math.min(...agent.positions.map(positionPnlPct))
    : 0
  const stopHeadroom = agent.constraint.stopLoss + Math.min(0, worst)

  return (
    <div className="flex min-h-[calc(100dvh-5.9rem)] flex-col gap-3 p-3 sm:p-4">
      {/* channel head */}
      <Plate className="overflow-hidden" bodyClassName="grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.1fr)]">
        <div className="space-y-3 p-4">
          <Link
            to="/"
            className="engraved dim inline-flex items-center gap-1.5  hover:!text-signal-hot"
          >
            <ArrowLeft className="size-3" />
            Bench
          </Link>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="num text-[12px] text-ink-3">
              CH{String(agent.channel).padStart(2, '0')}
            </span>
            <h1 className="text-[26px] leading-none font-bold tracking-[-0.02em] text-ink">
              {agent.name}
            </h1>
            <Led state={speaking ? 'live' : agent.active ? 'idle' : 'off'} />
            <span className="engraved">
              {speaking ? 'On air' : agent.active ? 'Armed' : 'Muted'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone={agent.market}>{agent.market}</Chip>
            <Chip>{agent.risk}</Chip>
            <Chip>{preset ? `${preset.name} · ${preset.attribution}` : 'Custom philosophy'}</Chip>
            <span className="engraved dim">
              {model.lab} {model.name}
            </span>
          </div>

          <blockquote className="max-w-[68ch] border-l border-signal/50 pl-3 text-[12.5px] leading-[1.65] text-ink-2">
            {agent.philosophy}
          </blockquote>

          <button
            type="button"
            onClick={() => toggleAgent(agent.id)}
            className="engraved rounded-[2px] border border-rule bg-white/3 px-2 py-1 !text-ink-2 transition-colors hover:!text-ink"
          >
            {agent.active ? 'Mute channel' : 'Arm channel'}
          </button>
        </div>

        <span className="score-y hidden w-px xl:block" />

        <div className="flex flex-col justify-between gap-4 border-t border-rule p-4 xl:border-t-0">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Cell label="Book value">{usd(book, 0)}</Cell>
            <Cell label="Return">
              <Delta value={pnl} className="text-[15px]" />
            </Cell>
            <Cell label="Capital share">
              {agent.capitalShare}
              <span className="text-ink-3">%</span>
              <Meter pct={agent.capitalShare} className="mt-1.5" />
            </Cell>
            <Cell label="Stop headroom">
              {stopHeadroom.toFixed(1)}
              <span className="text-ink-3">pp</span>
              <Meter
                pct={(stopHeadroom / agent.constraint.stopLoss) * 100}
                tone={stopHeadroom < 3 ? 'signal' : 'steel'}
                scale={`${agent.constraint.stopLoss}pp`}
                className="mt-1.5"
              />
            </Cell>
          </div>
          <Well className="h-24" etched="coarse">
            <Trace
              series={agent.series}
              tone={pnl >= 0 ? 'signal' : 'steel'}
              filled
              height={94}
              strokeWidth={1.5}
            />
          </Well>
        </div>
      </Plate>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
        <div className="flex flex-col gap-3">
          <Plate label={`Positions · ${agent.positions.length}`} bodyClassName="overflow-x-auto">
            {agent.positions.length === 0 ? (
              <p className="px-3 py-8 text-center text-[12px] text-ink-3">
                No positions yet. {agent.name} is holding {usd(book, 0)} in cash until its first
                signal.
              </p>
            ) : (
              <table className="stack-table w-full text-[12.5px] sm:min-w-[560px]">
                <thead>
                  <tr className="border-b border-rule">
                    {['Symbol', 'Qty', 'Entry', 'Last', 'Value', 'Weight', 'Return'].map((h, i) => (
                      <th
                        key={h}
                        className={cn('engraved px-3 py-1.5', i === 0 ? 'text-left' : 'text-right')}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule/50">
                  {agent.positions.map((p) => {
                    const w = positionWeight(p, agent) * 100
                    return (
                      <tr key={p.symbol} className="transition-colors hover:bg-white/[0.025]">
                        <td data-label="" className="px-3 py-2">
                          <span className="num font-semibold text-amber">{p.symbol}</span>
                          <span className="ml-2 text-[11.5px] text-ink-3">{p.label}</span>
                        </td>
                        <td data-label="Qty" className="num px-3 py-2 text-right text-ink-2">
                          {p.qty.toLocaleString('en-US')}
                        </td>
                        <td data-label="Entry" className="num px-3 py-2 text-right text-ink-3">{usd(p.entry)}</td>
                        <td data-label="Last" className="num px-3 py-2 text-right text-ink">{usd(p.last)}</td>
                        <td data-label="Value" className="num px-3 py-2 text-right text-ink">
                          {usd(positionBookValue(p, agent, state), 0)}
                        </td>
                        <td data-label="Weight" className="px-3 py-2 text-right">
                          <span className="num text-ink-2">{w.toFixed(1)}%</span>
                          <Meter pct={w} divisions={2} className="mt-1 ml-auto w-full min-w-14" />
                        </td>
                        <td data-label="Return" className="px-3 py-2 text-right">
                          <Delta value={positionPnlPct(p)} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-rule">
                    <td data-label="" data-role="rowhead" className="engraved px-3 py-2">Invested</td>
                    <td colSpan={3} className="hidden sm:table-cell" />
                    <td data-label="Invested" className="num px-3 py-2 text-right text-ink">{usd(gross, 0)}</td>
                    <td data-label="" data-role="rowhead" className="engraved px-3 py-2 text-right">Cash</td>
                    <td data-label="Cash" className="num px-3 py-2 text-right text-ink">
                      {usd(agentCash(agent, state), 0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </Plate>

          <Plate label="Constraints" className="flex-1">
            <div className="grid gap-5 p-4 sm:grid-cols-2">
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="engraved">Max cash</span>
                  <span className="readout num text-[14px] leading-none">
                    {agent.constraint.maxCash}%
                  </span>
                </div>
                <Meter pct={agent.constraint.maxCash} tone="steel" scale="of book" className="mt-2" />
                <p className="mt-1.5 text-[11.5px] text-ink-3">
                  Currently {agent.cashPct.toFixed(1)}% in cash — {usd(agentCash(agent, state), 0)}.
                </p>
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="engraved">Stop-loss</span>
                  <span className="readout num text-[14px] leading-none">
                    {agent.constraint.stopLoss}%
                  </span>
                </div>
                <Meter
                  pct={(agent.constraint.stopLoss / 40) * 100}
                  tone="amber"
                  scale="40% max"
                  className="mt-2"
                />
                <p className="mt-1.5 text-[11.5px] text-ink-3">
                  Worst position is {worst.toFixed(1)}% from entry.
                </p>
              </div>
            </div>
          </Plate>
        </div>

        <div className="flex flex-col gap-3">
          <Plate
            label="Channel feed"
            aside={
              <span className="flex items-center gap-1.5">
                <Led state={speaking ? 'live' : 'idle'} />
                <span className="engraved !text-ink-2">{speaking ? 'On air' : 'Standby'}</span>
              </span>
            }
            className="max-h-[420px]"
            bodyClassName="overflow-y-auto"
          >
            <Feed agentId={agent.id} limit={20} />
          </Plate>

          <ChatBox agent={agent} />
        </div>
      </div>
    </div>
  )
}
