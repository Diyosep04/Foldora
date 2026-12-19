import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  Eye,
  ExternalLink,
  Trash2,
  FileOutput,
  ArrowRight,
  Eraser,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MagicCard } from '@/components/magicui/magic-card';
import { BorderBeam } from '@/components/magicui/border-beam';
import { DotPattern } from '@/components/magicui/dot-pattern';
import { cn } from '@/lib/utils';
import type {
  SortMode,
  WatchedFolder,
  WatcherActivityEvent,
} from '@/types/foldora';

interface WatcherViewProps {
  watchedFolders: WatchedFolder[];
  activeWatcherIds: string[];
  liveFeed: WatcherActivityEvent[];
  onAddWatchedFolder: () => void;
  onToggleWatchedFolder: (id: string, enabled: boolean) => void;
  onChangeWatchMode: (id: string, mode: SortMode) => void;
  onOpenFolder: (folderPath: string) => void;
  onRemoveWatchedFolder: (id: string) => void;
  onClearFeed: () => void;
}

export function WatcherView({
  watchedFolders,
  activeWatcherIds,
  liveFeed,
  onAddWatchedFolder,
  onToggleWatchedFolder,
  onChangeWatchMode,
  onOpenFolder,
  onRemoveWatchedFolder,
  onClearFeed,
}: WatcherViewProps) {
  const activeSet = new Set(activeWatcherIds);

  return (
    <div className="flex h-full flex-col gap-4 min-h-0">
      <header className="flex flex-wrap items-start justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Auto-Watch
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Automatically sort newly arriving files once downloads finish writing.
          </p>
        </div>

        <Button data-testid="btn-add-watch-folder" onClick={onAddWatchedFolder}>
          <Plus className="size-3.5" />
          Add Watched Folder
        </Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Watched Folders */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
          <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-muted/25 shrink-0">
            <div className="flex items-center gap-2">
              <Eye className="size-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">
                Watched Folders
              </h2>
            </div>
            <span className="text-[11.5px] text-muted-foreground">
              Active while Foldora is open
            </span>
          </div>

          <div
            className="flex-1 overflow-auto p-3.5 space-y-2.5"
            data-testid="watched-folders-list"
          >
            {watchedFolders.length === 0 ? (
              <div className="relative flex h-full min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-border/80 px-5 py-8 text-center">
                <DotPattern
                  width={20}
                  height={20}
                  cr={0.8}
                  className="opacity-25 [mask-image:radial-gradient(240px_circle_at_center,white,transparent)]"
                />
                <Eye className="relative z-10 mb-2.5 size-7 text-muted-foreground/55" />
                <p className="relative z-10 text-xs font-medium text-foreground">
                  No watched folders yet
                </p>
                <p className="relative z-10 mt-1 max-w-xs text-xs text-muted-foreground">
                  Add Downloads or Desktop to sort incoming files automatically in real time.
                </p>
              </div>
            ) : (
              watchedFolders.map((wf) => {
                const isActive = wf.enabled && activeSet.has(wf.id);
                return (
                  <MagicCard key={wf.id} className="relative p-3.5">
                    {isActive && (
                      <BorderBeam
                        size={75}
                        duration={7}
                        colorFrom="#10b981"
                        colorTo="#6366f1"
                        borderWidth={1.25}
                      />
                    )}
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'size-2 rounded-full shrink-0',
                                isActive
                                  ? 'bg-emerald-500'
                                  : 'bg-muted-foreground/40'
                              )}
                            />
                            <span className="font-mono text-xs font-medium text-foreground break-all">
                              {wf.folderPath}
                            </span>
                          </div>
                        </div>
                        <Switch
                          aria-label={`Toggle watcher for ${wf.folderPath}`}
                          checked={wf.enabled}
                          onCheckedChange={(checked) =>
                            onToggleWatchedFolder(wf.id, checked)
                          }
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex-1 min-w-[160px]">
                          <Select
                            value={wf.mode}
                            onValueChange={(val) =>
                              onChangeWatchMode(wf.id, val as SortMode)
                            }
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="by_category">
                                Smart Categories
                              </SelectItem>
                              <SelectItem value="by_date">By Date</SelectItem>
                              <SelectItem value="by_extension">
                                By Extension
                              </SelectItem>
                              <SelectItem value="by_size">By Size</SelectItem>
                              <SelectItem value="rules_only">
                                Custom Rules Only
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenFolder(wf.folderPath)}
                        >
                          <ExternalLink className="size-3" />
                          Open
                        </Button>
                        <Button
                          variant="destructiveGhost"
                          size="sm"
                          onClick={() => onRemoveWatchedFolder(wf.id)}
                        >
                          <Trash2 className="size-3" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  </MagicCard>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Live Activity Stream */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
          <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-muted/25 shrink-0">
            <div className="flex items-center gap-2">
              <FileOutput className="size-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-foreground">
                Live Activity
              </h2>
              {liveFeed.length > 0 && (
                <Badge variant="success">{liveFeed.length}</Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              data-testid="btn-clear-feed"
              disabled={liveFeed.length === 0}
              onClick={onClearFeed}
            >
              <Eraser className="size-3" />
              Clear
            </Button>
          </div>

          <div
            className="flex-1 overflow-auto p-3.5 space-y-2"
            data-testid="live-feed"
          >
            {liveFeed.length === 0 ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center px-5 py-8 text-center">
                <FileOutput className="mb-2.5 size-7 text-muted-foreground/45" />
                <p className="text-xs font-medium text-foreground">
                  No auto-watch activity yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Add a watched folder and drop a file into it to see live moves stream here.
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {liveFeed.map((ev, i) => (
                  <motion.div
                    key={`${ev.batchId}-${i}`}
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-lg border border-border/80 bg-muted/30 p-3 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-foreground">
                        {ev.fileName}
                      </span>
                      <ArrowRight className="size-3 text-primary shrink-0" />
                      <span className="font-mono text-[11.5px] text-foreground/85 break-all">
                        {ev.destination}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      {new Date(ev.timestamp).toLocaleTimeString()} • {ev.reason}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
