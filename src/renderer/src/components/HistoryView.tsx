import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  RefreshCw,
  Trash2,
  RotateCcw,
  ChevronDown,
  ArrowRight,
  History,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MagicCard } from '@/components/magicui/magic-card';
import { BlurFade } from '@/components/magicui/blur-fade';
import { DotPattern } from '@/components/magicui/dot-pattern';
import { cn } from '@/lib/utils';
import type { HistoryBatch } from '@/types/foldora';

interface HistoryViewProps {
  history: HistoryBatch[];
  onRefresh: () => void;
  onClearHistory: () => void;
  onUndoBatch: (batchId: string) => void;
}

export function HistoryView({
  history,
  onRefresh,
  onClearHistory,
  onUndoBatch,
}: HistoryViewProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [undoingId, setUndoingId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUndo = async (id: string) => {
    setUndoingId(id);
    try {
      await onUndoBatch(id);
    } finally {
      setUndoingId(null);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 min-h-0">
      <header className="flex flex-wrap items-start justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Undo &amp; History
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Every manual and auto-watch run is logged so you can restore files back to their original paths.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            data-testid="btn-refresh-history"
            onClick={onRefresh}
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button
            variant="destructiveGhost"
            data-testid="btn-clear-history"
            disabled={history.length === 0}
            onClick={onClearHistory}
          >
            <Trash2 className="size-3.5" />
            Clear History
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto min-h-0 pr-0.5" data-testid="history-list">
        {history.length === 0 ? (
          <div className="relative flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-12 text-center">
            <DotPattern
              width={22}
              height={22}
              cr={0.9}
              className="opacity-30 [mask-image:radial-gradient(300px_circle_at_center,white,transparent)]"
            />
            <BlurFade className="relative z-10 flex flex-col items-center max-w-md">
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl border border-border bg-muted/60 text-primary">
                <History className="size-5" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">
                No organize history yet
              </h2>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Once you organize a folder, every batch appears here with full file paths and one-click undo safety.
              </p>
            </BlurFade>
          </div>
        ) : (
          <div className="space-y-2.5">
            {history.map((batch, idx) => {
              const isExpanded = Boolean(expandedIds[batch.id]);
              const isUndoing = undoingId === batch.id;
              return (
                <motion.div
                  key={batch.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.15) }}
                >
                  <MagicCard
                    data-testid={`history-batch-${batch.id}`}
                    className={cn(
                      'overflow-hidden transition-opacity',
                      batch.undone && 'opacity-70'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground break-all">
                            {batch.folderPath}
                          </span>
                          {batch.undone ? (
                            <Badge variant="muted">
                              <CheckCircle2 className="size-3" />
                              Undone
                            </Badge>
                          ) : (
                            <Badge variant="success">
                              {batch.moves.length} file
                              {batch.moves.length === 1 ? '' : 's'} moved
                            </Badge>
                          )}
                          <Badge variant="secondary">
                            {batch.source === 'watcher' ? 'Auto-Watch' : 'Manual'}
                          </Badge>
                        </div>
                        <div className="text-[11.5px] text-muted-foreground tabular-nums">
                          {new Date(batch.timestamp).toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid={`btn-details-${batch.id}`}
                          onClick={() => toggleExpand(batch.id)}
                        >
                          <span>Details</span>
                          <ChevronDown
                            className={cn(
                              'size-3.5 transition-transform duration-200',
                              isExpanded && 'rotate-180'
                            )}
                          />
                        </Button>
                        <Button
                          variant={batch.undone ? 'secondary' : 'outline'}
                          size="sm"
                          data-testid={`btn-undo-${batch.id}`}
                          disabled={batch.undone || isUndoing}
                          onClick={() => handleUndo(batch.id)}
                        >
                          <RotateCcw
                            className={cn('size-3.5', isUndoing && 'animate-spin')}
                          />
                          {batch.undone
                            ? 'Restored'
                            : isUndoing
                              ? 'Restoring...'
                              : 'Undo Batch'}
                        </Button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden border-t border-border/70 bg-muted/30"
                        >
                          <div className="divide-y divide-border/50 px-4 py-2 font-mono text-[11.5px]">
                            {batch.moves.map((m, mIdx) => (
                              <div
                                key={`${batch.id}-m-${mIdx}`}
                                className="flex flex-wrap items-center gap-2 py-1.5 text-muted-foreground"
                              >
                                <span className="font-medium text-foreground">
                                  {m.fileName}
                                </span>
                                <ArrowRight className="size-3 shrink-0 text-primary/70" />
                                <span className="break-all">{m.to}</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </MagicCard>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
