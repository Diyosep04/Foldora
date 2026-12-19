const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const EventEmitter = require('events');
const { buildFileInfo, planSingleFile, executePlan } = require('./organizer');

class FolderWatcherManager extends EventEmitter {
  constructor(historyStore) {
    super();
    this.historyStore = historyStore;
    this.watchers = new Map(); // id -> { watcher, config, timers: Map<filePath, Timeout> }
    this.debounceMs = 1500;
  }

  async syncFromConfig(config) {
    const desired = new Map();
    for (const wf of config.watchedFolders || []) {
      if (wf.enabled && wf.folderPath) {
        desired.set(wf.id, wf);
      }
    }

    // Stop watchers no longer enabled or changed
    for (const [id, entry] of this.watchers.entries()) {
      const next = desired.get(id);
      if (
        !next ||
        next.folderPath !== entry.config.folderPath ||
        next.mode !== entry.config.mode ||
        next.applyCustomRulesFirst !== entry.config.applyCustomRulesFirst
      ) {
        this.stopWatcher(id);
      }
    }

    // Start new watchers
    for (const [id, wf] of desired.entries()) {
      if (!this.watchers.has(id)) {
        this.startWatcher(wf, config.rules || []);
      } else {
        this.watchers.get(id).rules = config.rules || [];
      }
    }
  }

  startWatcher(watchConfig, rules) {
    const folderPath = path.resolve(watchConfig.folderPath);
    if (!fs.existsSync(folderPath)) {
      this.emit('status', {
        id: watchConfig.id,
        folderPath,
        state: 'error',
        message: 'Folder does not exist'
      });
      return;
    }

    const timers = new Map();
    const entry = {
      config: watchConfig,
      rules,
      timers,
      watcher: null
    };

    try {
      entry.watcher = fs.watch(folderPath, { persistent: false }, (_eventType, filename) => {
        if (!filename) return;
        const fullPath = path.join(folderPath, filename.toString());

        if (timers.has(fullPath)) {
          clearTimeout(timers.get(fullPath));
        }

        const timer = setTimeout(() => {
          timers.delete(fullPath);
          this.handleFileReady(entry, fullPath).catch(() => {});
        }, this.debounceMs);

        timers.set(fullPath, timer);
      });

      entry.watcher.on('error', (err) => {
        this.emit('status', {
          id: watchConfig.id,
          folderPath,
          state: 'error',
          message: err.message
        });
      });

      this.watchers.set(watchConfig.id, entry);
      this.emit('status', {
        id: watchConfig.id,
        folderPath,
        state: 'watching',
        message: 'Watching for new files'
      });
    } catch (err) {
      this.emit('status', {
        id: watchConfig.id,
        folderPath,
        state: 'error',
        message: err.message
      });
    }
  }

  async handleFileReady(entry, fullPath) {
    let stat;
    try {
      stat = await fsp.stat(fullPath);
    } catch {
      return; // File was removed or renamed before debounce completed
    }
    if (!stat.isFile()) return;

    const latestConfig = await this.historyStore.getConfig();
    const fileInfo = buildFileInfo(fullPath, stat);
    const planned = planSingleFile(fileInfo, entry.config.folderPath, {
      mode: entry.config.mode || 'by_category',
      rules: latestConfig.rules || [],
      categoryDestinations: latestConfig.categoryDestinations || {},
      folderGroups: latestConfig.folderGroups || null,
      applyCustomRulesFirst: entry.config.applyCustomRulesFirst !== false,
      skipHiddenAndTemp: true
    });

    if (planned.status !== 'move') return;

    const result = await executePlan(
      entry.config.folderPath,
      [planned],
      this.historyStore,
      'watcher'
    );

    if (result.movedCount > 0 && result.batch) {
      const move = result.batch.moves[0];
      this.emit('activity', {
        timestamp: result.batch.timestamp,
        batchId: result.batch.id,
        folderPath: entry.config.folderPath,
        fileName: move.fileName,
        destination: path.relative(entry.config.folderPath, move.to),
        reason: move.reason
      });
    }
  }

  stopWatcher(id) {
    const entry = this.watchers.get(id);
    if (!entry) return;
    for (const timer of entry.timers.values()) {
      clearTimeout(timer);
    }
    entry.timers.clear();
    if (entry.watcher) {
      try {
        entry.watcher.close();
      } catch {
        // Ignore close error
      }
    }
    this.watchers.delete(id);
  }

  stopAll() {
    for (const id of Array.from(this.watchers.keys())) {
      this.stopWatcher(id);
    }
  }

  getActiveIds() {
    return Array.from(this.watchers.keys());
  }
}

module.exports = { FolderWatcherManager };
