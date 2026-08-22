/**
 * The feed: reasoning on air, then the action it argued for, stamped onto the
 * same strip. This is the product's signature moment (PRODUCT.md principle 2).
 */
import { Link } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { cn } from '#/lib/utils.ts'
import { Led } from '#/components/bench.tsx'
import {
  clockLabel,
  modelById,
  simStore,
  usd
  
  
} from '#/lib/sim.ts'
import type {Agent, FeedEvent} from '#/lib/sim.ts';

const ACTION_LABEL: Record<string, string> = {
  buy: 'Buy',
  sell: 'Sell',
  rebalance: 'Rebalance',
  alert: 'Alert',
}

function actionTone(kind: FeedEvent['kind']) {
  if (kind === 'buy') return 'border-signal/45 bg-signal/12 text-signal-hot'
  if (kind === 'sell') return 'border-steel/45 bg-steel/12 text-steel'
  if (kind === 'alert') return 'border-alert/55 bg-alert/12 text-alert'
  return 'border-rule bg-white/4 text-ink-2'
}

function qtyLabel(qty: number) {
  return qty >= 1 ? qty.toLocaleString('en-US') : qty.toFixed(2)
}

export function FeedRow({
  event,
  agent,
  fresh,
}: {
  event: FeedEvent
  agent: Agent | undefined
  fresh: boolean
}) {
  if (!agent) return null
  const model = modelById(agent.modelId)

  if (event.kind === 'reasoning') {
    const typing = event.revealed < event.text.length
    return (
      <article className="grid grid-cols-[auto_1fr] gap-x-3 px-3 py-2.5">
        <div className="flex items-center gap-1.5 pt-0.5">
          <Led state={typing ? 'live' : 'idle'} />
          <span className="num text-[10px] text-ink-3">
            CH{String(agent.channel).padStart(2, '0')}
          </span>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Link
              to="/agents/$agentId"
              params={{ agentId: agent.id }}
              className="text-[12px] font-semibold text-ink hover:text-signal-hot"
            >
              {agent.name}
            </Link>
            <span className="engraved dim">
              {model.lab} {model.name}
            </span>
            <span className="num ml-auto text-[10px] text-ink-3">{clockLabel(event.at)}</span>
          </div>
          <p
            className={cn(
              'mt-1 max-w-[68ch] text-[12.5px] leading-[1.55]',
              typing ? 'text-ink caret' : 'text-ink-2',
            )}
          >
            {event.text.slice(0, event.revealed)}
          </p>
        </div>
      </article>
    )
  }

  return (
    <article
      className={cn(
        'grid grid-cols-[auto_1fr] gap-x-3 px-3 py-2',
        fresh && 'stamp-in',
      )}
    >
      <div className="flex items-center gap-1.5">
        <Led state={event.kind === 'alert' ? 'breach' : 'off'} />
        <span className="num text-[10px] text-ink-3">
          CH{String(agent.channel).padStart(2, '0')}
        </span>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
        <span
          className={cn(
            'inline-flex h-[18px] shrink-0 items-center rounded-[2px] border px-1.5 text-[9.5px] font-bold tracking-[0.16em] uppercase',
            actionTone(event.kind),
          )}
        >
          {ACTION_LABEL[event.kind]}
        </span>
        {event.kind !== 'rebalance' && event.kind !== 'alert' ? (
          <span className="num text-[12.5px] text-ink">
            {qtyLabel(event.qty ?? 0)}{' '}
            <span className="font-semibold text-amber">{event.symbol}</span>
            <span className="text-ink-3"> @ </span>
            {usd(event.price ?? 0)}
          </span>
        ) : (
          <span className="num text-[12.5px] font-semibold text-amber">{event.symbol}</span>
        )}
        <span className="truncate text-[12px] text-ink-3">{event.text}</span>
        <span className="num ml-auto text-[10px] text-ink-3">{clockLabel(event.at)}</span>
      </div>
    </article>
  )
}

export function Feed({
  agentId,
  limit = 40,
  className,
}: {
  agentId?: string
  limit?: number
  className?: string
}) {
  const feed = useStore(simStore, (s) => s.feed)
  const agents = useStore(simStore, (s) => s.agents)
  const rows = (agentId ? feed.filter((e) => e.agentId === agentId) : feed).slice(0, limit)

  if (rows.length === 0) {
    return (
      <div className={cn('flex h-full items-center justify-center px-6 py-10', className)}>
        <p className="max-w-[36ch] text-center text-[12px] text-ink-3">
          Nothing on air. Press play on the transport and this channel will start reasoning.
        </p>
      </div>
    )
  }

  return (
    <div className={cn('divide-y divide-rule/50', className)}>
      {rows.map((event, i) => (
        <FeedRow
          key={event.id}
          event={event}
          agent={agents.find((a) => a.id === event.agentId)}
          fresh={i === 0}
        />
      ))}
    </div>
  )
}
