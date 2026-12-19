import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  FolderOpen,
  FolderOutput,
  FolderSearch,
  RefreshCw,
  Search,
  X,
  ArrowRight,
  FolderPlus,
  ExternalLink,
  SlidersHorizontal,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MagicCard } from '@/components/magicui/magic-card';
import { BorderBeam } from '@/components/magicui/border-beam';
import { ShimmerButton } from '@/components/magicui/shimmer-button';
import { NumberTicker } from '@/components/magicui/number-ticker';
import { BlurFade } from '@/components/magicui/blur-fade';
import { DotPattern } from '@/components/magicui/dot-pattern';
import { cn, formatBytes } from '@/lib/utils';
import type {
  PreviewItem,
  PreviewSummary,
  QuickFolder,
  SortMode,
} from '@/types/foldora';

interface OrganizeViewProps {
  selectedFolder: string;
  outputFolder: string;
  sortMode: SortMode;
  applyCustomRulesFirst: boolean;
  skipHiddenAndTemp: boolean;
  quickFolders: QuickFolder[];
  customDestCount: number;
  previewItems: PreviewItem[];
  previewSummary: PreviewSummary | null;
  isPreviewLoading: boolean;
  isOrganizing: boolean;
  onBrowseSource: () => void;
  onSelectFolder: (folderPath: string) => void;
  onBrowseOutput: () => void;
  onClearOutput: () => void;
  onSortModeChange: (mode: SortMode) => void;
  onApplyRulesChange: (checked: boolean) => void;
  onSkipTempChange: (checked: boolean) => void;
  onRefreshPreview: () => void;
  onOpenFolder: () => void;
  onManageDestinations: () => void;
  onToggleItemSelected: (id: string, checked: boolean) => void;
  onToggleSelectAll: (checked: boolean) => void;
  onRunOrganize: () => void;
}

export function OrganizeView({
  selectedFolder,
  outputFolder,
  sortMode,
  applyCustomRulesFirst,
  skipHiddenAndTemp,
  quickFolders,
  customDestCount,
  previewItems,
  previewSummary,
  isPreviewLoading,
  isOrganizing,
  onBrowseSource,
  onSelectFolder,
  onBrowseOutput,
  onClearOutput,
  onSortModeChange,
  onApplyRulesChange,
  onSkipTempChange,
  onRefreshPreview,
  onOpenFolder,
  onManageDestinations,
  onToggleItemSelected,
  onToggleSelectAll,
  onRunOrganize,
}: OrganizeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDestChip, setActiveDestChip] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const movableItems = useMemo(
    () => previewItems.filter((item) => item.status === 'move'),
    [previewItems]
  );

  const selectedMoveCount = useMemo(
    () => movableItems.filter((item) => item.selected).length,
    [movableItems]
  );

  const allMovesSelected =
    movableItems.length > 0 && selectedMoveCount === movableItems.length;

  const categoryEntries = useMemo(() => {
    if (!previewSummary?.categories) return [];
    return Object.entries(previewSummary.categories).sort((a, b) => b[1] - a[1]);
  }, [previewSummary]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return previewItems.filter((item) => {
      if (activeDestChip) {
        const destFolder = item.relativeDest.includes('\\')
          ? item.relativeDest.slice(0, item.relativeDest.lastIndexOf('\\'))
          : item.relativeDest.includes('/')
            ? item.relativeDest.slice(0, item.relativeDest.lastIndexOf('/'))
            : '.';
        if (destFolder !== activeDestChip) return false;
      }
      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        (item.relativeDest || '').toLowerCase().includes(q) ||
        (item.reason || '').toLowerCase().includes(q)
      );
    });
  }, [previewItems, searchQuery, activeDestChip]);

  const handleDragEnterOrOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const droppedPath = window.foldora.getPathForFile(file);
    if (droppedPath) {
      setActiveDestChip(null);
      onSelectFolder(droppedPath);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 min-h-0">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Organize Folder
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Review every file move in a dry-run preview before anything changes on disk.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            data-testid="btn-open-explorer"
            disabled={!selectedFolder}
            onClick={onOpenFolder}
          >
            <ExternalLink className="size-3.5" />
            Open in Explorer
          </Button>
          <ShimmerButton
            data-testid="btn-run-organize"
            disabled={selectedMoveCount === 0 || isOrganizing}
            onClick={onRunOrganize}
          >
            <FolderOutput className="size-3.5" />
            <span>
              {isOrganizing
                ? 'Organizing...'
                : `Organize Selected (${selectedMoveCount})`}
            </span>
          </ShimmerButton>
        </div>
      </header>

      {/* Drop Zone & Controls */}
      <MagicCard
        data-testid="drop-zone"
        onDragEnter={handleDragEnterOrOver}
        onDragOver={handleDragEnterOrOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative shrink-0 p-4 transition-all duration-200',
          isDragOver && 'border-primary ring-2 ring-primary/25 bg-primary/[0.03]'
        )}
      >
        <DotPattern
          width={20}
          height={20}
          cr={0.85}
          className="opacity-35 [mask-image:radial-gradient(480px_circle_at_top_right,white,transparent)]"
        />
        {(isDragOver || selectedMoveCount > 0) && (
          <BorderBeam
            size={110}
            duration={isDragOver ? 2.5 : 8}
            colorFrom="#6366f1"
            colorTo="#10b981"
            borderWidth={1.5}
          />
        )}

        <div className="space-y-3.5">
          {/* Source + Output Inputs */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="folder-path-input">Source folder</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="folder-path-input"
                  data-testid="source-folder-input"
                  value={selectedFolder}
                  placeholder="Drop a folder here or click Browse..."
                  readOnly
                  className="font-mono text-[12px]"
                />
                <Button
                  type="button"
                  data-testid="btn-browse-source"
                  onClick={onBrowseSource}
                >
                  <FolderOpen className="size-3.5" />
                  Browse
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="output-folder-input">
                Base output folder{' '}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="output-folder-input"
                  data-testid="output-folder-input"
                  value={outputFolder}
                  placeholder="Same as source folder"
                  readOnly
                  className="font-mono text-[12px]"
                />
                <Button
                  type="button"
                  variant="secondary"
                  data-testid="btn-browse-output"
                  onClick={onBrowseOutput}
                >
                  <FolderPlus className="size-3.5" />
                  Browse
                </Button>
                {outputFolder && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-testid="btn-clear-output"
                    onClick={onClearOutput}
                  >
                    <X className="size-3.5" />
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Quick folders + Destinations link */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground mr-1">
                Quick pick:
              </span>
              {quickFolders.map((qf) => {
                const isCurrent =
                  selectedFolder.toLowerCase() === qf.path.toLowerCase();
                return (
                  <button
                    key={qf.label}
                    type="button"
                    data-testid={`quick-folder-${qf.label.toLowerCase()}`}
                    onClick={() => {
                      setActiveDestChip(null);
                      onSelectFolder(qf.path);
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-all',
                      isCurrent
                        ? 'border-primary/40 bg-primary/12 text-primary'
                        : 'border-border/80 bg-background/80 text-foreground/85 hover:border-primary/35 hover:bg-muted/70'
                    )}
                  >
                    <FolderOpen className="size-3 opacity-75" />
                    {qf.label}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="link"
              size="sm"
              data-testid="btn-manage-destinations"
              onClick={onManageDestinations}
              className="text-xs font-medium"
            >
              <SlidersHorizontal className="size-3" />
              {customDestCount > 0
                ? `Destinations & Groups (${customDestCount} customized)`
                : 'Customize Folders & Destinations'}
            </Button>
          </div>

          {/* Sort Strategy + Toggles */}
          <div className="flex flex-wrap items-end gap-3.5 border-t border-border/60 pt-3">
            <div className="min-w-[260px] flex-1 max-w-[360px] space-y-1.5">
              <Label htmlFor="sort-mode-trigger">Sort strategy</Label>
              <Select
                value={sortMode}
                onValueChange={(val) => onSortModeChange(val as SortMode)}
              >
                <SelectTrigger id="sort-mode-trigger" data-testid="sort-mode-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="by_category">
                    Smart Categories (Images, Docs, Videos, Code...)
                  </SelectItem>
                  <SelectItem value="by_date">By Date (Year / Month)</SelectItem>
                  <SelectItem value="by_extension">
                    By File Extension (PDF, PNG, MP4...)
                  </SelectItem>
                  <SelectItem value="by_size">
                    By File Size (Small / Medium / Large / Huge)
                  </SelectItem>
                  <SelectItem value="rules_only">Custom Rules Only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap items-center gap-4 pb-1.5">
              <label className="flex items-center gap-2 text-[12.5px] font-medium text-foreground/90 cursor-pointer select-none">
                <Checkbox
                  data-testid="chk-apply-rules"
                  checked={applyCustomRulesFirst}
                  onCheckedChange={(v) => onApplyRulesChange(Boolean(v))}
                />
                <span>Apply custom rules first</span>
              </label>

              <label className="flex items-center gap-2 text-[12.5px] font-medium text-foreground/90 cursor-pointer select-none">
                <Checkbox
                  data-testid="chk-skip-temp"
                  checked={skipHiddenAndTemp}
                  onCheckedChange={(v) => onSkipTempChange(Boolean(v))}
                />
                <span>Skip hidden &amp; temp files</span>
              </label>
            </div>

            <div className="ml-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="btn-refresh-preview"
                disabled={!selectedFolder || isPreviewLoading}
                onClick={onRefreshPreview}
              >
                <RefreshCw
                  className={cn('size-3.5', isPreviewLoading && 'animate-spin')}
                />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </MagicCard>

      {/* Dry-run summary strip */}
      {previewSummary && (
        <BlurFade className="shrink-0">
          <div
            data-testid="preview-stats"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/85 px-4 py-2.5 shadow-2xs"
          >
            <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <NumberTicker
                  value={previewSummary.totalFiles}
                  className="font-semibold text-foreground"
                />
                <span>scanned</span>
              </div>
              <span className="text-border">/</span>
              <div className="flex items-center gap-1.5 text-primary font-medium">
                <NumberTicker
                  value={previewSummary.toMove}
                  className="font-semibold"
                />
                <span>to move</span>
              </div>
              <span className="text-border">/</span>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <NumberTicker
                  value={previewSummary.toSkip}
                  className="font-semibold text-foreground"
                />
                <span>skipped</span>
              </div>
              <span className="text-border">/</span>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <NumberTicker
                  value={categoryEntries.length}
                  className="font-semibold text-foreground"
                />
                <span>destination folders</span>
              </div>
            </div>

            {categoryEntries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {categoryEntries.map(([folder, count]) => {
                  const isActive = activeDestChip === folder;
                  return (
                    <button
                      key={folder}
                      type="button"
                      onClick={() =>
                        setActiveDestChip(isActive ? null : folder)
                      }
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors tabular-nums',
                        isActive
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border/80 bg-muted/60 text-foreground/85 hover:border-primary/40 hover:bg-muted'
                      )}
                    >
                      <span className="max-w-[140px] truncate">{folder}</span>
                      <span
                        className={cn(
                          'rounded-full px-1 text-[10px] font-semibold',
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-background text-muted-foreground'
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
                {activeDestChip && (
                  <button
                    type="button"
                    onClick={() => setActiveDestChip(null)}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
        </BlurFade>
      )}

      {/* Dry-run Preview Table */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 shrink-0 bg-muted/25">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer select-none">
              <Checkbox
                data-testid="chk-select-all"
                checked={allMovesSelected}
                disabled={movableItems.length === 0}
                onCheckedChange={(v) => onToggleSelectAll(Boolean(v))}
              />
              <span>Select all moves</span>
            </label>
            {previewSummary && (
              <span
                data-testid="preview-filter-info"
                className="text-xs text-muted-foreground tabular-nums"
              >
                {filteredItems.length !== previewItems.length
                  ? `Showing ${filteredItems.length} of ${previewItems.length} files`
                  : `${previewItems.length} files found`}
              </span>
            )}
          </div>

          <div className="relative w-full sm:w-[270px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-testid="preview-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by filename or destination..."
              className="h-8 pl-8 pr-7 text-xs bg-card"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {!selectedFolder ? (
            <div className="relative flex h-full min-h-[220px] flex-col items-center justify-center px-6 py-12 text-center">
              <DotPattern
                width={22}
                height={22}
                cr={0.9}
                className="opacity-30 [mask-image:radial-gradient(320px_circle_at_center,white,transparent)]"
              />
              <BlurFade className="relative z-10 flex flex-col items-center max-w-md">
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl border border-border bg-muted/60 text-primary shadow-2xs">
                  <FolderSearch className="size-5" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">
                  Ready for a dry-run preview
                </h2>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  Pick a folder above, use a quick-pick shortcut, or drag any folder directly into this window. Nothing moves until you confirm.
                </p>
              </BlurFade>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex h-full min-h-[180px] flex-col items-center justify-center px-6 py-10 text-center">
              <FileText className="mb-2 size-7 text-muted-foreground/50" />
              <p className="text-xs font-medium text-muted-foreground">
                No files match the current folder or filter.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className="sticky top-0 z-10 bg-muted/70 backdrop-blur-sm border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="w-10 px-4 py-2.5">
                    <span className="sr-only">Include</span>
                  </th>
                  <th className="px-3 py-2.5">File</th>
                  <th className="px-3 py-2.5">Destination</th>
                  <th className="px-3 py-2.5">Rule / Category</th>
                  <th className="w-24 px-3 py-2.5 text-right">Size</th>
                  <th className="w-24 px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/65" data-testid="preview-tbody">
                {filteredItems.map((item, idx) => {
                  const isMove = item.status === 'move';
                  return (
                    <motion.tr
                      key={item.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.14,
                        delay: Math.min(idx * 0.015, 0.16),
                      }}
                      className={cn(
                        'transition-colors hover:bg-muted/35',
                        !isMove && 'opacity-65'
                      )}
                    >
                      <td className="px-4 py-2.5">
                        <Checkbox
                          checked={isMove && item.selected}
                          disabled={!isMove}
                          aria-label={`Select ${item.fileName}`}
                          onCheckedChange={(v) =>
                            onToggleItemSelected(item.id, Boolean(v))
                          }
                        />
                      </td>
                      <td className="px-3 py-2.5 font-medium text-foreground max-w-[240px] truncate">
                        {item.fileName}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[12px] text-muted-foreground max-w-[280px] truncate">
                        {isMove ? (
                          <span className="inline-flex items-center gap-1.5 text-foreground/85">
                            <ArrowRight className="size-3 shrink-0 text-primary/70" />
                            <span className="truncate">{item.relativeDest}</span>
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground max-w-[200px] truncate">
                        {item.reason}
                      </td>
                      <td className="px-3 py-2.5 text-right text-xs text-muted-foreground tabular-nums">
                        {formatBytes(item.sizeBytes)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {isMove ? (
                          item.conflictRenamed ? (
                            <Badge variant="warning">Rename</Badge>
                          ) : (
                            <Badge variant="success">Move</Badge>
                          )
                        ) : (
                          <Badge variant="muted">Skip</Badge>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
