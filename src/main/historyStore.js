const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { DEFAULT_RULES } = require('./ruleEngine');
const { buildDefaultFolderGroups } = require('./categories');

class HistoryStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.historyFile = path.join(dataDir, 'history.json');
    this.configFile = path.join(dataDir, 'config.json');
  }

  async ensureDir() {
    await fsp.mkdir(this.dataDir, { recursive: true });
  }

  async readJson(filePath, fallback) {
    try {
      const raw = await fsp.readFile(filePath, 'utf8');
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  async writeJson(filePath, data) {
    await this.ensureDir();
    await fsp.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  // --- History ---
  async getHistory() {
    const list = await this.readJson(this.historyFile, []);
    return Array.isArray(list) ? list : [];
  }

  async getBatch(batchId) {
    const list = await this.getHistory();
    return list.find((b) => b.id === batchId) || null;
  }

  async addBatch(batch) {
    const list = await this.getHistory();
    list.unshift(batch);
    // Keep the most recent 200 batches
    const trimmed = list.slice(0, 200);
    await this.writeJson(this.historyFile, trimmed);
    return batch;
  }

  async markBatchUndone(batchId) {
    const list = await this.getHistory();
    const updated = list.map((b) =>
      b.id === batchId ? { ...b, undone: true, undoneAt: new Date().toISOString() } : b
    );
    await this.writeJson(this.historyFile, updated);
  }

  async clearHistory() {
    await this.writeJson(this.historyFile, []);
  }

  // --- Config (Rules + Watched Folders + Preferences) ---
  async getConfig() {
    const defaults = {
      rules: DEFAULT_RULES,
      watchedFolders: [],
      categoryDestinations: {},
      folderGroups: buildDefaultFolderGroups(),
      preferences: {
        defaultMode: 'by_category',
        applyCustomRulesFirst: true,
        skipHiddenAndTemp: true
      }
    };
    const saved = await this.readJson(this.configFile, null);
    if (!saved) {
      await this.writeJson(this.configFile, defaults);
      return defaults;
    }
    const legacyDests =
      saved.categoryDestinations && typeof saved.categoryDestinations === 'object'
        ? saved.categoryDestinations
        : {};
    const folderGroups =
      Array.isArray(saved.folderGroups) && saved.folderGroups.length > 0
        ? saved.folderGroups
        : buildDefaultFolderGroups(legacyDests);

    return {
      rules: Array.isArray(saved.rules) ? saved.rules : defaults.rules,
      watchedFolders: Array.isArray(saved.watchedFolders) ? saved.watchedFolders : [],
      categoryDestinations: legacyDests,
      folderGroups,
      preferences: { ...defaults.preferences, ...(saved.preferences || {}) }
    };
  }

  async saveConfig(nextConfig) {
    await this.writeJson(this.configFile, nextConfig);
    return nextConfig;
  }
}

module.exports = { HistoryStore };
