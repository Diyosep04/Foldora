import { motion } from 'motion/react';
import {
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  Plus,
  RotateCcw,
  FolderSync,
  Folder,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { FolderGroup } from '@/types/foldora';

interface DestinationsViewProps {
  folderGroups: FolderGroup[];
  onApplyWindowsDefaults: () => void;
  onResetDefaults: () => void;
  onNewGroup: () => void;
  onEditGroup: (group: FolderGroup) => void;
  onDeleteGroup: (id: string) => void;
  onToggleGroup: (id: string, enabled: boolean) => void;
  onMoveGroup: (index: number, direction: -1 | 1) => void;
}

export function DestinationsView({
  folderGroups,
  onApplyWindowsDefaults,
  onResetDefaults,
  onNewGroup,
  onEditGroup,
  onDeleteGroup,
  onToggleGroup,
  onMoveGroup,
}: DestinationsViewProps) {
  return (
    <div className="flex h-full flex-col gap-4 min-h-0">
      <header className="flex flex-wrap items-start justify-between gap-3 shrink-0">
        <div className="max-w-2xl">
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Destinations &amp; Folder Groups
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Customize folder names, which file types or keywords belong in them, and where they go (including subfolders like Documents\Spreadsheets).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            data-testid="btn-apply-windows-defaults"
            onClick={onApplyWindowsDefaults}
          >
            <FolderSync className="size-3.5" />
            Use Windows Folders
          </Button>
          <Button
            variant="destructiveGhost"
            data-testid="btn-reset-destinations"
            onClick={onResetDefaults}
          >
            <RotateCcw className="size-3.5" />
            Reset Defaults
          </Button>
          <Button data-testid="btn-new-group" onClick={onNewGroup}>
            <Plus className="size-3.5" />
            New Folder Group
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="sticky top-0 z-10 bg-muted/70 backdrop-blur-sm border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="w-[190px] px-4 py-2.5">Folder Name</th>
                <th className="px-3 py-2.5">Matching Files</th>
                <th className="px-3 py-2.5">Destination</th>
                <th className="w-[240px] px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody
              className="divide-y divide-border/65"
              data-testid="destinations-tbody"
            >
              {folderGroups.map((group, idx) => {
                const exts = Array.isArray(group.extensions) ? group.extensions : [];
                const kws = Array.isArray(group.keywords) ? group.keywords : [];
                const dest = (group.destinationPath || '').trim();
                const folderName = (group.name || 'Organized').trim();
                const sep = dest.endsWith('\\') || dest.endsWith('/') ? '' : '\\';
                const fullDest = dest
                  ? group.createSubfolder
                    ? `${dest}${sep}${folderName}`
                    : dest
                  : '';

                return (
                  <motion.tr
                    key={group.id}
                    layout
                    transition={{ duration: 0.16 }}
                    className={cn(
                      'transition-colors hover:bg-muted/35',
                      group.enabled === false && 'opacity-55'
                    )}
                  >
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-2">
                        <Folder className="size-3.5 shrink-0 text-primary/75" />
                        <span className="font-semibold text-foreground">
                          {group.name}
                        </span>
                        {!group.builtIn && <Badge variant="accent">Custom</Badge>}
                      </div>
                    </td>

                    <td className="px-3 py-3 align-top text-xs text-muted-foreground">
                      {exts.length === 0 && kws.length === 0 ? (
                        <span className="italic">Fallback for unmatched files</span>
                      ) : (
                        <div className="space-y-1">
                          {exts.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              {exts.slice(0, 7).map((e) => (
                                <code
                                  key={e}
                                  className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground/85"
                                >
                                  .{e}
                                </code>
                              ))}
                              {exts.length > 7 && (
                                <span className="text-[11px] text-muted-foreground">
                                  +{exts.length - 7} more
                                </span>
                              )}
                            </div>
                          )}
                          {kws.length > 0 && (
                            <div className="text-[11.5px] text-primary/90">
                              Keywords: {kws.join(', ')}
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3 align-top">
                      {!dest ? (
                        <span className="text-xs text-muted-foreground">
                          Source folder /{' '}
                          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11.5px] text-foreground">
                            {folderName}
                          </code>
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[12px] text-foreground/90 break-all">
                            {fullDest}
                          </span>
                          {group.createSubfolder && (
                            <Badge variant="secondary">subfolder</Badge>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-2.5 align-top">
                      <div className="flex items-center justify-end gap-1.5">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Move ${group.name} up`}
                              disabled={idx === 0}
                              onClick={() => onMoveGroup(idx, -1)}
                            >
                              <ArrowUp className="size-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Move up</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Move ${group.name} down`}
                              disabled={idx === folderGroups.length - 1}
                              onClick={() => onMoveGroup(idx, 1)}
                            >
                              <ArrowDown className="size-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Move down</TooltipContent>
                        </Tooltip>

                        <Switch
                          aria-label={`Enable ${group.name}`}
                          checked={group.enabled !== false}
                          onCheckedChange={(checked) =>
                            onToggleGroup(group.id, checked)
                          }
                          className="mx-1"
                        />

                        <Button
                          variant="secondary"
                          size="sm"
                          data-testid={`btn-edit-group-${group.id}`}
                          onClick={() => onEditGroup(group)}
                        >
                          <Pencil className="size-3" />
                          Edit
                        </Button>

                        {!group.builtIn && (
                          <Button
                            variant="destructiveGhost"
                            size="iconSm"
                            aria-label={`Delete ${group.name}`}
                            data-testid={`btn-delete-group-${group.id}`}
                            onClick={() => onDeleteGroup(group.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
