export type SortMode =
  | 'by_category'
  | 'by_date'
  | 'by_extension'
  | 'by_size'
  | 'rules_only';

export type ViewId = 'organize' | 'destinations' | 'rules' | 'watcher' | 'history';

export type ConditionField = 'extension' | 'name' | 'sizeKB' | 'ageDays';

export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'in_list'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'regex'
  | 'gt'
  | 'lt'
  | 'gte'
  | 'lte';

export interface RuleCondition {
  field: ConditionField;
  operator: ConditionOperator;
  value: string;
}

export type RuleActionType =
  | 'move_to_subfolder'
  | 'move_to_path'
  | 'rename_prefix'
  | 'rename_suffix'
  | 'ignore';

export interface RuleAction {
  type: RuleActionType;
  target: string;
}

export interface CustomRule {
  id: string;
  name: string;
  enabled: boolean;
  matchAll: boolean;
  conditions: RuleCondition[];
  action: RuleAction;
}

export interface FolderGroup {
  id: string;
  name: string;
  builtIn: boolean;
  enabled: boolean;
  extensions: string[];
  keywords: string[];
  destinationPath: string;
  createSubfolder: boolean;
}

export interface WatchedFolder {
  id: string;
  folderPath: string;
  mode: SortMode;
  applyCustomRulesFirst: boolean;
  enabled: boolean;
}

export interface AppPreferences {
  defaultMode: SortMode;
  applyCustomRulesFirst: boolean;
  skipHiddenAndTemp: boolean;
}

export interface FoldoraConfig {
  rules: CustomRule[];
  watchedFolders: WatchedFolder[];
  categoryDestinations: Record<string, string>;
  folderGroups: FolderGroup[];
  preferences: AppPreferences;
  activeWatcherIds?: string[];
}

export interface QuickFolder {
  label: string;
  path: string;
}

export interface WindowsPreset {
  destinationPath: string;
  createSubfolder: boolean;
}

export interface CategoryPresets {
  categories: string[];
  defaultGroups: FolderGroup[];
  windowsDefaults: Record<string, WindowsPreset>;
}

export interface PreviewItem {
  id: string;
  sourcePath: string;
  fileName: string;
  ext: string;
  sizeBytes: number;
  mtimeMs: number;
  category: string;
  destinationDir: string | null;
  destinationPath: string | null;
  relativeDest: string;
  matchedRule: string | null;
  reason: string;
  status: 'move' | 'skip';
  selected: boolean;
  conflictRenamed?: boolean;
}

export interface PreviewSummary {
  folderPath: string;
  totalFiles: number;
  toMove: number;
  toSkip: number;
  totalBytes: number;
  categories: Record<string, number>;
}

export interface PreviewResult {
  items: PreviewItem[];
  summary: PreviewSummary;
}

export interface HistoryMove {
  fileName: string;
  from: string;
  to: string;
  reason: string;
  sizeBytes: number;
}

export interface HistoryBatch {
  id: string;
  timestamp: string;
  folderPath: string;
  source: 'manual' | 'watcher';
  undone: boolean;
  undoneAt?: string;
  moves: HistoryMove[];
  createdDirs: string[];
}

export interface ExecutePlanResult {
  movedCount: number;
  errorCount: number;
  errors: Array<{ fileName: string; error: string }>;
  batch: HistoryBatch | null;
}

export interface UndoBatchResult {
  restoredCount: number;
  errorCount: number;
  errors: Array<{ fileName: string; error: string }>;
}

export interface WatcherActivityEvent {
  timestamp: string;
  batchId: string;
  folderPath: string;
  fileName: string;
  destination: string;
  reason: string;
}

export interface WatcherStatusEvent {
  id: string;
  folderPath: string;
  state: 'watching' | 'error';
  message: string;
}

export interface FoldoraApi {
  pickFolder: () => Promise<string | null>;
  getQuickFolders: () => Promise<QuickFolder[]>;
  getCategoryPresets: () => Promise<CategoryPresets>;
  openFolder: (folderPath: string) => Promise<void>;
  getPathForFile: (file: File) => string;

  getConfig: () => Promise<FoldoraConfig>;
  saveConfig: (config: FoldoraConfig) => Promise<FoldoraConfig>;

  previewFolder: (payload: {
    folderPath: string;
    outputFolder: string;
    mode: SortMode;
    applyCustomRulesFirst: boolean;
    skipHiddenAndTemp: boolean;
  }) => Promise<PreviewResult>;

  executePlan: (payload: {
    folderPath: string;
    items: PreviewItem[];
  }) => Promise<ExecutePlanResult>;

  getHistory: () => Promise<HistoryBatch[]>;
  undoBatch: (batchId: string) => Promise<UndoBatchResult>;
  clearHistory: () => Promise<boolean>;

  onWatcherActivity: (cb: (event: WatcherActivityEvent) => void) => () => void;
  onWatcherStatus: (cb: (status: WatcherStatusEvent) => void) => () => void;
}

declare global {
  interface Window {
    foldora: FoldoraApi;
  }
}
