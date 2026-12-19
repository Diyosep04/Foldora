import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { toast } from 'sonner';
import { Sidebar } from '@/components/Sidebar';
import { OrganizeView } from '@/components/OrganizeView';
import { DestinationsView } from '@/components/DestinationsView';
import { RulesView } from '@/components/RulesView';
import { WatcherView } from '@/components/WatcherView';
import { HistoryView } from '@/components/HistoryView';
import { RuleModal } from '@/components/RuleModal';
import { GroupModal } from '@/components/GroupModal';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import type {
  CustomRule,
  FolderGroup,
  FoldoraConfig,
  HistoryBatch,
  PreviewItem,
  PreviewSummary,
  QuickFolder,
  SortMode,
  ViewId,
  WatcherActivityEvent,
  WindowsPreset,
} from '@/types/foldora';

const INITIAL_CONFIG: FoldoraConfig = {
  rules: [],
  watchedFolders: [],
  categoryDestinations: {},
  folderGroups: [],
  preferences: {
    defaultMode: 'by_category',
    applyCustomRulesFirst: true,
    skipHiddenAndTemp: true,
  },
  activeWatcherIds: [],
};

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('foldora-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [currentView, setCurrentView] = useState<ViewId>('organize');
  const [config, setConfig] = useState<FoldoraConfig>(INITIAL_CONFIG);
  const [quickFolders, setQuickFolders] = useState<QuickFolder[]>([]);
  const [defaultGroups, setDefaultGroups] = useState<FolderGroup[]>([]);
  const [windowsDefaults, setWindowsDefaults] = useState<
    Record<string, WindowsPreset>
  >({});

  // Organize view state
  const [selectedFolder, setSelectedFolder] = useState('');
  const [outputFolder, setOutputFolder] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('by_category');
  const [applyCustomRulesFirst, setApplyCustomRulesFirst] = useState(true);
  const [skipHiddenAndTemp, setSkipHiddenAndTemp] = useState(true);
  const [previewItems, setPreviewItems] = useState<PreviewItem[]>([]);
  const [previewSummary, setPreviewSummary] = useState<PreviewSummary | null>(
    null
  );
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isOrganizing, setIsOrganizing] = useState(false);

  // History & Live Feed
  const [history, setHistory] = useState<HistoryBatch[]>([]);
  const [liveFeed, setLiveFeed] = useState<WatcherActivityEvent[]>([]);

  // Modals
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<CustomRule | null>(null);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<FolderGroup | null>(null);

  // Apply theme to documentElement
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    localStorage.setItem('foldora-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const list = await window.foldora.getHistory();
      setHistory(list || []);
    } catch (err) {
      toast.error(`Failed to load history: ${(err as Error).message}`);
    }
  }, []);

  const runPreview = useCallback(
    async (overrides?: {
      folderPath?: string;
      outputFolder?: string;
      mode?: SortMode;
      applyCustomRulesFirst?: boolean;
      skipHiddenAndTemp?: boolean;
    }) => {
      const targetFolder = overrides?.folderPath ?? selectedFolder;
      if (!targetFolder) return;

      setIsPreviewLoading(true);
      try {
        const result = await window.foldora.previewFolder({
          folderPath: targetFolder,
          outputFolder: overrides?.outputFolder ?? outputFolder,
          mode: overrides?.mode ?? sortMode,
          applyCustomRulesFirst:
            overrides?.applyCustomRulesFirst ?? applyCustomRulesFirst,
          skipHiddenAndTemp: overrides?.skipHiddenAndTemp ?? skipHiddenAndTemp,
        });
        setPreviewItems(result.items || []);
        setPreviewSummary(result.summary || null);
      } catch (err) {
        toast.error(`Preview failed: ${(err as Error).message}`);
      } finally {
        setIsPreviewLoading(false);
      }
    },
    [
      selectedFolder,
      outputFolder,
      sortMode,
      applyCustomRulesFirst,
      skipHiddenAndTemp,
    ]
  );

  // Keep a ref to runPreview for stable callbacks
  const runPreviewRef = useRef(runPreview);
  useEffect(() => {
    runPreviewRef.current = runPreview;
  }, [runPreview]);

  const persistConfig = useCallback(
    async (nextConfig: FoldoraConfig, refreshAfter = false) => {
      const payload: FoldoraConfig = {
        rules: nextConfig.rules,
        watchedFolders: nextConfig.watchedFolders,
        categoryDestinations: nextConfig.categoryDestinations || {},
        folderGroups: nextConfig.folderGroups || [],
        preferences: nextConfig.preferences,
      };
      const saved = await window.foldora.saveConfig(payload);
      setConfig(saved);
      if (refreshAfter && selectedFolder) {
        await runPreviewRef.current();
      }
      return saved;
    },
    [selectedFolder]
  );

  // Initial hydration + IPC listeners
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const [cfg, presets, quick, hist] = await Promise.all([
          window.foldora.getConfig(),
          window.foldora.getCategoryPresets(),
          window.foldora.getQuickFolders(),
          window.foldora.getHistory(),
        ]);
        if (!mounted) return;
        setConfig(cfg);
        setDefaultGroups(presets.defaultGroups || []);
        setWindowsDefaults(presets.windowsDefaults || {});
        setQuickFolders(quick || []);
        setHistory(hist || []);
        if (cfg.preferences?.defaultMode) {
          setSortMode(cfg.preferences.defaultMode);
        }
        if (typeof cfg.preferences?.applyCustomRulesFirst === 'boolean') {
          setApplyCustomRulesFirst(cfg.preferences.applyCustomRulesFirst);
        }
        if (typeof cfg.preferences?.skipHiddenAndTemp === 'boolean') {
          setSkipHiddenAndTemp(cfg.preferences.skipHiddenAndTemp);
        }
      } catch (err) {
        toast.error(`Initialization error: ${(err as Error).message}`);
      }
    }
    hydrate();

    const unsubActivity = window.foldora.onWatcherActivity((ev) => {
      setLiveFeed((prev) => [ev, ...prev].slice(0, 100));
      loadHistory();
      toast.success(`Auto-Watch organized "${ev.fileName}" → ${ev.destination}`);
    });

    return () => {
      mounted = false;
      unsubActivity();
    };
  }, [loadHistory]);

  // Expose helper for E2E testing folder selection without native OS picker dialog
  useEffect(() => {
    const win = window as unknown as {
      __foldoraSelectFolder?: (p: string) => Promise<void>;
    };
    win.__foldoraSelectFolder = async (folderPath: string) => {
      setSelectedFolder(folderPath);
      await runPreviewRef.current({ folderPath });
    };
    return () => {
      delete win.__foldoraSelectFolder;
    };
  }, []);

  // Sidebar badge counts
  const counts = useMemo(() => {
    const destinations = (config.folderGroups || []).filter(
      (g) => !g.builtIn || (g.destinationPath && g.destinationPath.trim().length > 0)
    ).length;
    const rules = (config.rules || []).filter((r) => r.enabled).length;
    const watchers = (config.activeWatcherIds || []).length;
    const activeHistory = (history || []).filter((b) => !b.undone).length;
    return { destinations, rules, watchers, history: activeHistory };
  }, [config, history]);

  // View switch handler
  const handleSelectView = useCallback(
    (view: ViewId) => {
      setCurrentView(view);
      if (view === 'history') {
        loadHistory();
      }
    },
    [loadHistory]
  );

  // Organize actions
  const handleSelectFolder = useCallback(
    async (folderPath: string) => {
      if (!folderPath) return;
      setSelectedFolder(folderPath);
      await runPreview({ folderPath });
    },
    [runPreview]
  );

  const handleBrowseSource = async () => {
    const folder = await window.foldora.pickFolder();
    if (folder) await handleSelectFolder(folder);
  };

  const handleBrowseOutput = async () => {
    const folder = await window.foldora.pickFolder();
    if (!folder) return;
    setOutputFolder(folder);
    if (selectedFolder) await runPreview({ outputFolder: folder });
  };

  const handleClearOutput = async () => {
    setOutputFolder('');
    if (selectedFolder) await runPreview({ outputFolder: '' });
  };

  const handleSortModeChange = async (mode: SortMode) => {
    setSortMode(mode);
    if (selectedFolder) await runPreview({ mode });
  };

  const handleApplyRulesChange = async (checked: boolean) => {
    setApplyCustomRulesFirst(checked);
    if (selectedFolder) await runPreview({ applyCustomRulesFirst: checked });
  };

  const handleSkipTempChange = async (checked: boolean) => {
    setSkipHiddenAndTemp(checked);
    if (selectedFolder) await runPreview({ skipHiddenAndTemp: checked });
  };

  const handleToggleItemSelected = (id: string, checked: boolean) => {
    setPreviewItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: checked } : item))
    );
  };

  const handleToggleSelectAll = (checked: boolean) => {
    setPreviewItems((prev) =>
      prev.map((item) =>
        item.status === 'move' ? { ...item, selected: checked } : item
      )
    );
  };

  const handleUndoBatch = useCallback(
    async (batchId: string) => {
      try {
        const res = await window.foldora.undoBatch(batchId);
        toast.success(
          `Restored ${res.restoredCount} file${res.restoredCount === 1 ? '' : 's'} back to original location!`
        );
        await loadHistory();
        if (selectedFolder) await runPreviewRef.current();
      } catch (err) {
        toast.error(`Undo failed: ${(err as Error).message}`);
      }
    },
    [loadHistory, selectedFolder]
  );

  const handleRunOrganize = async () => {
    if (!selectedFolder) return;
    const selected = previewItems.filter(
      (item) => item.status === 'move' && item.selected
    );
    if (selected.length === 0) return;

    setIsOrganizing(true);
    try {
      const res = await window.foldora.executePlan({
        folderPath: selectedFolder,
        items: selected,
      });

      const batchId = res.batch?.id;
      toast.success(
        `Organized ${res.movedCount} file${res.movedCount === 1 ? '' : 's'}!`,
        batchId
          ? {
              description: 'You can restore this batch anytime in Undo & History.',
              action: {
                label: 'Undo',
                onClick: () => {
                  handleUndoBatch(batchId);
                },
              },
            }
          : undefined
      );

      if (res.errorCount > 0) {
        toast.error(
          `${res.errorCount} file(s) could not be moved (may be open in another app).`
        );
      }

      await loadHistory();
      await runPreview();
    } catch (err) {
      toast.error(`Organize failed: ${(err as Error).message}`);
    } finally {
      setIsOrganizing(false);
    }
  };

  // Destinations / Folder Group actions
  const handleSaveGroup = async (savedGroup: FolderGroup, isNew: boolean) => {
    const nextGroups = isNew
      ? [savedGroup, ...(config.folderGroups || [])]
      : (config.folderGroups || []).map((g) =>
          g.id === savedGroup.id ? savedGroup : g
        );

    await persistConfig({ ...config, folderGroups: nextGroups }, true);
    setGroupModalOpen(false);
    toast.success(`Saved folder group "${savedGroup.name}"`);
  };

  const handleDeleteGroup = async (id: string) => {
    const nextGroups = (config.folderGroups || []).filter((g) => g.id !== id);
    await persistConfig({ ...config, folderGroups: nextGroups }, true);
    toast.info('Folder group deleted');
  };

  const handleToggleGroup = async (id: string, enabled: boolean) => {
    const nextGroups = (config.folderGroups || []).map((g) =>
      g.id === id ? { ...g, enabled } : g
    );
    await persistConfig({ ...config, folderGroups: nextGroups }, true);
  };

  const handleMoveGroup = async (index: number, direction: -1 | 1) => {
    const arr = [...(config.folderGroups || [])];
    const swap = index + direction;
    if (swap < 0 || swap >= arr.length) return;
    [arr[index], arr[swap]] = [arr[swap], arr[index]];
    await persistConfig({ ...config, folderGroups: arr }, true);
  };

  const handleApplyWindowsDefaults = async () => {
    const nextGroups = (config.folderGroups || []).map((g) => {
      const preset = windowsDefaults[g.name];
      if (!preset) return g;
      return {
        ...g,
        destinationPath: preset.destinationPath,
        createSubfolder: Boolean(preset.createSubfolder),
      };
    });
    await persistConfig({ ...config, folderGroups: nextGroups }, true);
    toast.success(
      'Mapped Pictures, Videos, Music, Documents, and Documents\\Spreadsheets!'
    );
  };

  const handleResetDestinations = async () => {
    const clonedDefaults: FolderGroup[] = JSON.parse(
      JSON.stringify(defaultGroups || [])
    );
    await persistConfig(
      {
        ...config,
        folderGroups: clonedDefaults,
        categoryDestinations: {},
      },
      true
    );
    toast.info('Folder groups reset to defaults');
  };

  // Custom Rules actions
  const handleSaveRule = async (savedRule: CustomRule) => {
    const exists = (config.rules || []).some((r) => r.id === savedRule.id);
    const nextRules = exists
      ? config.rules.map((r) => (r.id === savedRule.id ? savedRule : r))
      : [...(config.rules || []), savedRule];

    await persistConfig({ ...config, rules: nextRules }, true);
    setRuleModalOpen(false);
    toast.success('Rule saved!');
  };

  const handleDeleteRule = async (id: string) => {
    const nextRules = (config.rules || []).filter((r) => r.id !== id);
    await persistConfig({ ...config, rules: nextRules }, true);
    toast.info('Rule deleted');
  };

  const handleToggleRule = async (id: string, enabled: boolean) => {
    const nextRules = (config.rules || []).map((r) =>
      r.id === id ? { ...r, enabled } : r
    );
    await persistConfig({ ...config, rules: nextRules }, true);
  };

  const handleMoveRule = async (index: number, direction: -1 | 1) => {
    const arr = [...(config.rules || [])];
    const swap = index + direction;
    if (swap < 0 || swap >= arr.length) return;
    [arr[index], arr[swap]] = [arr[swap], arr[index]];
    await persistConfig({ ...config, rules: arr }, true);
  };

  // Auto-Watch actions
  const handleAddWatchedFolder = async () => {
    const folder = await window.foldora.pickFolder();
    if (!folder) return;
    const exists = (config.watchedFolders || []).some(
      (w) => w.folderPath.toLowerCase() === folder.toLowerCase()
    );
    if (exists) {
      toast.info('This folder is already in your watch list.');
      return;
    }
    const nextWatched = [
      ...(config.watchedFolders || []),
      {
        id: `watch-${Date.now()}`,
        folderPath: folder,
        mode: 'by_category' as SortMode,
        applyCustomRulesFirst: true,
        enabled: true,
      },
    ];
    await persistConfig({ ...config, watchedFolders: nextWatched });
    toast.success('Real-time Auto-Watch started for folder!');
  };

  const handleToggleWatchedFolder = async (id: string, enabled: boolean) => {
    const nextWatched = (config.watchedFolders || []).map((w) =>
      w.id === id ? { ...w, enabled } : w
    );
    await persistConfig({ ...config, watchedFolders: nextWatched });
  };

  const handleChangeWatchMode = async (id: string, mode: SortMode) => {
    const nextWatched = (config.watchedFolders || []).map((w) =>
      w.id === id ? { ...w, mode } : w
    );
    await persistConfig({ ...config, watchedFolders: nextWatched });
  };

  const handleRemoveWatchedFolder = async (id: string) => {
    const nextWatched = (config.watchedFolders || []).filter((w) => w.id !== id);
    await persistConfig({ ...config, watchedFolders: nextWatched });
    toast.info('Watched folder removed');
  };

  // History actions
  const handleClearHistory = async () => {
    await window.foldora.clearHistory();
    await loadHistory();
    toast.info('History cleared');
  };

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
          <Sidebar
            currentView={currentView}
            onSelectView={handleSelectView}
            counts={counts}
            theme={theme}
            onToggleTheme={toggleTheme}
          />

          <main className="relative flex-1 min-w-0 overflow-hidden px-7 py-6">
            <AnimatePresence mode="wait">
              <motion.section
                key={currentView}
                data-testid={`view-${currentView}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="h-full flex flex-col min-h-0"
              >
                {currentView === 'organize' && (
                  <OrganizeView
                    selectedFolder={selectedFolder}
                    outputFolder={outputFolder}
                    sortMode={sortMode}
                    applyCustomRulesFirst={applyCustomRulesFirst}
                    skipHiddenAndTemp={skipHiddenAndTemp}
                    quickFolders={quickFolders}
                    customDestCount={counts.destinations}
                    previewItems={previewItems}
                    previewSummary={previewSummary}
                    isPreviewLoading={isPreviewLoading}
                    isOrganizing={isOrganizing}
                    onBrowseSource={handleBrowseSource}
                    onSelectFolder={handleSelectFolder}
                    onBrowseOutput={handleBrowseOutput}
                    onClearOutput={handleClearOutput}
                    onSortModeChange={handleSortModeChange}
                    onApplyRulesChange={handleApplyRulesChange}
                    onSkipTempChange={handleSkipTempChange}
                    onRefreshPreview={() => runPreview()}
                    onOpenFolder={() => {
                      if (selectedFolder) window.foldora.openFolder(selectedFolder);
                    }}
                    onManageDestinations={() => handleSelectView('destinations')}
                    onToggleItemSelected={handleToggleItemSelected}
                    onToggleSelectAll={handleToggleSelectAll}
                    onRunOrganize={handleRunOrganize}
                  />
                )}

                {currentView === 'destinations' && (
                  <DestinationsView
                    folderGroups={config.folderGroups || []}
                    onApplyWindowsDefaults={handleApplyWindowsDefaults}
                    onResetDefaults={handleResetDestinations}
                    onNewGroup={() => {
                      setEditingGroup(null);
                      setGroupModalOpen(true);
                    }}
                    onEditGroup={(group) => {
                      setEditingGroup(group);
                      setGroupModalOpen(true);
                    }}
                    onDeleteGroup={handleDeleteGroup}
                    onToggleGroup={handleToggleGroup}
                    onMoveGroup={handleMoveGroup}
                  />
                )}

                {currentView === 'rules' && (
                  <RulesView
                    rules={config.rules || []}
                    onNewRule={() => {
                      setEditingRule(null);
                      setRuleModalOpen(true);
                    }}
                    onEditRule={(rule) => {
                      setEditingRule(rule);
                      setRuleModalOpen(true);
                    }}
                    onDeleteRule={handleDeleteRule}
                    onToggleRule={handleToggleRule}
                    onMoveRule={handleMoveRule}
                  />
                )}

                {currentView === 'watcher' && (
                  <WatcherView
                    watchedFolders={config.watchedFolders || []}
                    activeWatcherIds={config.activeWatcherIds || []}
                    liveFeed={liveFeed}
                    onAddWatchedFolder={handleAddWatchedFolder}
                    onToggleWatchedFolder={handleToggleWatchedFolder}
                    onChangeWatchMode={handleChangeWatchMode}
                    onOpenFolder={(folderPath) =>
                      window.foldora.openFolder(folderPath)
                    }
                    onRemoveWatchedFolder={handleRemoveWatchedFolder}
                    onClearFeed={() => setLiveFeed([])}
                  />
                )}

                {currentView === 'history' && (
                  <HistoryView
                    history={history}
                    onRefresh={loadHistory}
                    onClearHistory={handleClearHistory}
                    onUndoBatch={handleUndoBatch}
                  />
                )}
              </motion.section>
            </AnimatePresence>
          </main>

          <RuleModal
            open={ruleModalOpen}
            rule={editingRule}
            onOpenChange={setRuleModalOpen}
            onSave={handleSaveRule}
          />

          <GroupModal
            open={groupModalOpen}
            group={editingGroup}
            onOpenChange={setGroupModalOpen}
            onPickFolder={() => window.foldora.pickFolder()}
            onSave={handleSaveGroup}
          />

          <Toaster theme={theme} />
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}

export default App;
