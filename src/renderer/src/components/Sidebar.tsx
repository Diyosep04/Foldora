import React from 'react';
import { motion } from 'motion/react';
import {
  FolderKanban,
  FolderInput,
  SlidersHorizontal,
  Eye,
  RotateCcw,
  Sun,
  Moon,
  FolderCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text';
import type { ViewId } from '@/types/foldora';

interface SidebarProps {
  currentView: ViewId;
  onSelectView: (view: ViewId) => void;
  counts: {
    destinations: number;
    rules: number;
    watchers: number;
    history: number;
  };
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

interface NavItemConfig {
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

export function Sidebar({
  currentView,
  onSelectView,
  counts,
  theme,
  onToggleTheme,
}: SidebarProps) {
  const sections: Array<{ label: string; items: NavItemConfig[] }> = [
    {
      label: 'Workspace',
      items: [
        { id: 'organize', label: 'Organize', icon: FolderKanban },
        {
          id: 'destinations',
          label: 'Destinations',
          icon: FolderInput,
          count: counts.destinations,
        },
      ],
    },
    {
      label: 'Automation',
      items: [
        {
          id: 'rules',
          label: 'Custom Rules',
          icon: SlidersHorizontal,
          count: counts.rules,
        },
        {
          id: 'watcher',
          label: 'Auto-Watch',
          icon: Eye,
          count: counts.watchers,
        },
      ],
    },
    {
      label: 'Safety',
      items: [
        {
          id: 'history',
          label: 'Undo & History',
          icon: RotateCcw,
          count: counts.history,
        },
      ],
    },
  ];

  const hasActiveWatchers = counts.watchers > 0;

  return (
    <aside
      aria-label="Primary navigation"
      className="flex h-full w-[248px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar select-none"
    >
      {/* Brand header */}
      <div className="flex items-center gap-3 px-4 pt-5 pb-4">
        <div className="relative flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <FolderCheck className="size-4.5 stroke-[2.2]" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25"
          />
        </div>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold tracking-tight text-foreground leading-tight">
            Foldora
          </div>
          <div className="text-[11px] font-medium text-muted-foreground leading-tight mt-0.5">
            Local File Organizer
          </div>
        </div>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-5">
        {sections.map((section) => (
          <div key={section.label} className="space-y-1">
            <div className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground/80">
              {section.label}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectView(item.id)}
                  className={cn(
                    'relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                    isActive
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-card border border-border/80 shadow-2xs"
                    />
                  )}
                  <Icon
                    className={cn(
                      'relative z-10 size-4 shrink-0 transition-colors',
                      isActive ? 'text-primary' : 'text-muted-foreground'
                    )}
                  />
                  <span className="relative z-10 flex-1 text-left truncate">
                    {item.label}
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      data-testid={`nav-count-${item.id}`}
                      className={cn(
                        'relative z-10 inline-flex min-w-[20px] items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums transition-colors',
                        isActive
                          ? 'bg-primary/12 text-primary'
                          : 'bg-muted/80 text-muted-foreground'
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer status & theme toggle */}
      <div className="border-t border-sidebar-border p-3 space-y-2">
        <button
          type="button"
          data-testid="watcher-status-pill"
          onClick={() => onSelectView('watcher')}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
            hasActiveWatchers
              ? 'border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300'
              : 'border-border/70 bg-card/70 text-muted-foreground hover:bg-card hover:text-foreground'
          )}
        >
          <span className="relative flex size-2 shrink-0">
            {hasActiveWatchers && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={cn(
                'relative inline-flex size-2 rounded-full',
                hasActiveWatchers ? 'bg-emerald-500' : 'bg-muted-foreground/45'
              )}
            />
          </span>
          {hasActiveWatchers ? (
            <AnimatedShinyText className="truncate text-emerald-700 dark:text-emerald-300 font-medium">
              Watching {counts.watchers} folder{counts.watchers > 1 ? 's' : ''}
            </AnimatedShinyText>
          ) : (
            <span className="truncate">Auto-Watch idle</span>
          )}
        </button>

        <button
          type="button"
          data-testid="btn-theme-toggle"
          onClick={onToggleTheme}
          aria-label="Switch color theme"
          className="flex w-full items-center justify-between rounded-lg border border-border/70 bg-card/70 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span className="flex items-center gap-2">
            {theme === 'dark' ? (
              <Sun className="size-3.5 text-amber-400" />
            ) : (
              <Moon className="size-3.5 text-indigo-500" />
            )}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </span>
          <span className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
            {theme}
          </span>
        </button>
      </div>
    </aside>
  );
}
