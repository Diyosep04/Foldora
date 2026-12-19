const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const {
  normalizeExt,
  getCategoryForExtension,
  getSizeBucket,
  getDateFolder,
  isIgnoredSystemOrTempFile,
  buildDefaultFolderGroups
} = require('./categories');
const { applyRules } = require('./ruleEngine');

function sanitizeFolderName(name) {
  return String(name || 'Organized')
    .replace(/[<>:"|?*]/g, '')
    .replace(/^(\.\.(\/|\\|$))+/, '')
    .replace(/^[\\/]+/, '')
    .trim() || 'Organized';
}

function matchFolderGroup(fileInfo, folderGroups) {
  const ext = normalizeExt(fileInfo.ext);
  const lowerName = (fileInfo.name || '').toLowerCase();
  let fallbackOther = null;

  for (const group of folderGroups) {
    if (!group || group.enabled === false) continue;
    const exts = (Array.isArray(group.extensions) ? group.extensions : [])
      .map(normalizeExt)
      .filter(Boolean);
    const keywords = (Array.isArray(group.keywords) ? group.keywords : [])
      .map((k) => String(k || '').trim().toLowerCase())
      .filter(Boolean);

    if (exts.length === 0 && keywords.length === 0) {
      if (group.id === 'cat-other' || (group.name || '').toLowerCase() === 'other') {
        fallbackOther = group;
      }
      continue;
    }

    const extMatched = exts.length === 0 ? true : exts.includes(ext);
    const kwMatched = keywords.length === 0 ? true : keywords.some((kw) => lowerName.includes(kw));

    if (extMatched && kwMatched) {
      return group;
    }
  }

  return fallbackOther;
}

async function pathExists(p) {
  try {
    await fsp.access(p);
    return true;
  } catch {
    return false;
  }
}

async function resolveUniquePath(destPath, reservedPaths = new Set()) {
  const dir = path.dirname(destPath);
  const ext = path.extname(destPath);
  const base = path.basename(destPath, ext);

  let candidate = destPath;
  let counter = 1;
  while (reservedPaths.has(candidate.toLowerCase()) || (await pathExists(candidate))) {
    candidate = path.join(dir, `${base} (${counter})${ext}`);
    counter += 1;
  }
  reservedPaths.add(candidate.toLowerCase());
  return candidate;
}

async function safeMoveFile(sourcePath, destPath) {
  await fsp.mkdir(path.dirname(destPath), { recursive: true });
  try {
    await fsp.rename(sourcePath, destPath);
  } catch (err) {
    if (err && err.code === 'EXDEV') {
      await fsp.copyFile(sourcePath, destPath);
      await fsp.unlink(sourcePath);
    } else {
      throw err;
    }
  }
}

function buildFileInfo(fullPath, stat) {
  const name = path.basename(fullPath);
  const rawExt = path.extname(name);
  const ext = normalizeExt(rawExt);
  const baseName = rawExt ? name.slice(0, -rawExt.length) : name;
  return {
    fullPath,
    name,
    baseName,
    ext,
    sizeBytes: stat.size,
    mtimeMs: stat.mtimeMs
  };
}

/**
 * Plans how a single file should be organized.
 */
function planSingleFile(fileInfo, rootFolder, options = {}) {
  const {
    mode = 'by_category',
    rules = [],
    categoryDestinations = {},
    folderGroups = null,
    outputFolder = '',
    applyCustomRulesFirst = true,
    skipHiddenAndTemp = true,
    nowMs = Date.now()
  } = options;

  const baseDestinationRoot = outputFolder && String(outputFolder).trim()
    ? path.resolve(String(outputFolder).trim())
    : rootFolder;

  if (skipHiddenAndTemp) {
    if (fileInfo.name.startsWith('.') || isIgnoredSystemOrTempFile(fileInfo.name, fileInfo.ext)) {
      return {
        id: crypto.randomUUID(),
        sourcePath: fileInfo.fullPath,
        fileName: fileInfo.name,
        ext: fileInfo.ext,
        sizeBytes: fileInfo.sizeBytes,
        mtimeMs: fileInfo.mtimeMs,
        category: getCategoryForExtension(fileInfo.ext),
        destinationDir: null,
        destinationPath: null,
        relativeDest: '—',
        matchedRule: null,
        reason: 'Skipped (system/temp file)',
        status: 'skip',
        selected: false
      };
    }
  }

  let destinationDir = null;
  let destinationFileName = fileInfo.name;
  let matchedRule = null;
  let reason = '';

  if (applyCustomRulesFirst || mode === 'rules_only') {
    const ruleResult = applyRules(rules, fileInfo, baseDestinationRoot, nowMs);
    if (ruleResult) {
      if (ruleResult.actionType === 'ignore') {
        return {
          id: crypto.randomUUID(),
          sourcePath: fileInfo.fullPath,
          fileName: fileInfo.name,
          ext: fileInfo.ext,
          sizeBytes: fileInfo.sizeBytes,
          mtimeMs: fileInfo.mtimeMs,
          category: getCategoryForExtension(fileInfo.ext),
          destinationDir: null,
          destinationPath: null,
          relativeDest: '—',
          matchedRule: ruleResult.matchedRule,
          reason: `Ignored by rule: ${ruleResult.matchedRule}`,
          status: 'skip',
          selected: false
        };
      }
      destinationDir = ruleResult.destinationDir;
      destinationFileName = ruleResult.destinationFileName;
      matchedRule = ruleResult.matchedRule;
      reason = `Rule: ${ruleResult.matchedRule}`;
    }
  }

  if (!destinationDir && mode !== 'rules_only') {
    if (mode === 'by_category') {
      const effectiveGroups =
        Array.isArray(folderGroups) && folderGroups.length > 0
          ? folderGroups
          : buildDefaultFolderGroups(categoryDestinations);

      const matchedGroup = matchFolderGroup(fileInfo, effectiveGroups);
      if (matchedGroup) {
        const safeName = sanitizeFolderName(matchedGroup.name);
        const customDest = matchedGroup.destinationPath
          ? String(matchedGroup.destinationPath).trim()
          : '';
        if (customDest) {
          destinationDir = matchedGroup.createSubfolder
            ? path.join(path.resolve(customDest), safeName)
            : path.resolve(customDest);
          reason = matchedGroup.createSubfolder
            ? `Group: ${safeName} (Subfolder in destination)`
            : `Group: ${safeName} (Custom folder)`;
        } else {
          destinationDir = path.join(baseDestinationRoot, safeName);
          reason = `Group: ${safeName}`;
        }
      } else {
        const category = getCategoryForExtension(fileInfo.ext);
        destinationDir = path.join(baseDestinationRoot, category);
        reason = `Category: ${category}`;
      }
    } else if (mode === 'by_date') {
      const dateSub = getDateFolder(fileInfo.mtimeMs);
      destinationDir = path.join(baseDestinationRoot, dateSub);
      reason = `Date: ${dateSub}`;
    } else if (mode === 'by_extension') {
      const extFolder = fileInfo.ext ? fileInfo.ext.toUpperCase() : 'No Extension';
      destinationDir = path.join(baseDestinationRoot, extFolder);
      reason = `Extension: .${fileInfo.ext || 'none'}`;
    } else if (mode === 'by_size') {
      const bucket = getSizeBucket(fileInfo.sizeBytes);
      destinationDir = path.join(baseDestinationRoot, bucket);
      reason = `Size: ${bucket}`;
    }
  }

  if (!destinationDir) {
    return {
      id: crypto.randomUUID(),
      sourcePath: fileInfo.fullPath,
      fileName: fileInfo.name,
      ext: fileInfo.ext,
      sizeBytes: fileInfo.sizeBytes,
      mtimeMs: fileInfo.mtimeMs,
      category: getCategoryForExtension(fileInfo.ext),
      destinationDir: null,
      destinationPath: null,
      relativeDest: '—',
      matchedRule: null,
      reason: 'No matching rule',
      status: 'skip',
      selected: false
    };
  }

  const destinationPath = path.join(destinationDir, destinationFileName);
  if (path.resolve(destinationPath).toLowerCase() === path.resolve(fileInfo.fullPath).toLowerCase()) {
    return {
      id: crypto.randomUUID(),
      sourcePath: fileInfo.fullPath,
      fileName: fileInfo.name,
      ext: fileInfo.ext,
      sizeBytes: fileInfo.sizeBytes,
      mtimeMs: fileInfo.mtimeMs,
      category: getCategoryForExtension(fileInfo.ext),
      destinationDir,
      destinationPath,
      relativeDest: path.relative(rootFolder, destinationPath),
      matchedRule,
      reason: 'Already in target location',
      status: 'skip',
      selected: false
    };
  }

  const rel = path.relative(rootFolder, destinationPath);
  const relativeDest = rel.startsWith('..') ? destinationPath : rel;

  return {
    id: crypto.randomUUID(),
    sourcePath: fileInfo.fullPath,
    fileName: fileInfo.name,
    ext: fileInfo.ext,
    sizeBytes: fileInfo.sizeBytes,
    mtimeMs: fileInfo.mtimeMs,
    category: getCategoryForExtension(fileInfo.ext),
    destinationDir,
    destinationPath,
    relativeDest,
    matchedRule,
    reason,
    status: 'move',
    selected: true
  };
}

/**
 * Generates a dry-run preview plan for all top-level files in folderPath.
 */
async function previewFolder(folderPath, options = {}) {
  const resolvedRoot = path.resolve(folderPath);
  const stat = await fsp.stat(resolvedRoot);
  if (!stat.isDirectory()) {
    throw new Error('Selected path is not a folder.');
  }

  const entries = await fsp.readdir(resolvedRoot, { withFileTypes: true });
  const items = [];
  const reservedPaths = new Set();

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const fullPath = path.join(resolvedRoot, entry.name);
    let fileStat;
    try {
      fileStat = await fsp.stat(fullPath);
    } catch {
      continue;
    }
    const fileInfo = buildFileInfo(fullPath, fileStat);
    const planned = planSingleFile(fileInfo, resolvedRoot, options);

    if (planned.status === 'move' && planned.destinationPath) {
      const uniqueDest = await resolveUniquePath(planned.destinationPath, reservedPaths);
      if (uniqueDest !== planned.destinationPath) {
        planned.destinationPath = uniqueDest;
        const rel = path.relative(resolvedRoot, uniqueDest);
        planned.relativeDest = rel.startsWith('..') ? uniqueDest : rel;
        planned.conflictRenamed = true;
      }
    }

    items.push(planned);
  }

  items.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'move' ? -1 : 1;
    return a.fileName.localeCompare(b.fileName);
  });

  const summary = {
    folderPath: resolvedRoot,
    totalFiles: items.length,
    toMove: items.filter((i) => i.status === 'move').length,
    toSkip: items.filter((i) => i.status === 'skip').length,
    totalBytes: items.reduce((acc, i) => acc + i.sizeBytes, 0),
    categories: {}
  };

  for (const item of items) {
    if (item.status === 'move') {
      const targetFolder = path.dirname(item.relativeDest);
      summary.categories[targetFolder] = (summary.categories[targetFolder] || 0) + 1;
    }
  }

  return { items, summary };
}

/**
 * Executes a list of planned move items and records an undoable batch.
 */
async function executePlan(folderPath, items, historyStore, source = 'manual') {
  const resolvedRoot = path.resolve(folderPath);
  const movesToRun = items.filter((i) => i.status === 'move' && i.selected !== false && i.destinationPath);
  const reservedPaths = new Set();
  const completedMoves = [];
  const errors = [];
  const createdDirs = new Set();

  for (const item of movesToRun) {
    try {
      if (!(await pathExists(item.sourcePath))) {
        errors.push({ fileName: item.fileName, error: 'Source file no longer exists' });
        continue;
      }

      const destDir = path.dirname(item.destinationPath);
      if (!(await pathExists(destDir))) {
        createdDirs.add(destDir);
      }

      const finalDest = await resolveUniquePath(item.destinationPath, reservedPaths);
      await safeMoveFile(item.sourcePath, finalDest);

      completedMoves.push({
        fileName: item.fileName,
        from: item.sourcePath,
        to: finalDest,
        reason: item.reason,
        sizeBytes: item.sizeBytes || 0
      });
    } catch (err) {
      errors.push({ fileName: item.fileName, error: err.message || String(err) });
    }
  }

  let batch = null;
  if (completedMoves.length > 0 && historyStore) {
    batch = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      folderPath: resolvedRoot,
      source, // 'manual' | 'watcher'
      undone: false,
      moves: completedMoves,
      createdDirs: Array.from(createdDirs)
    };
    await historyStore.addBatch(batch);
  }

  return {
    movedCount: completedMoves.length,
    errorCount: errors.length,
    errors,
    batch
  };
}

/**
 * Undoes a recorded batch by moving every file back to its original path
 * and removing newly created subfolders if they are now empty.
 */
async function undoBatch(batchId, historyStore) {
  const batch = await historyStore.getBatch(batchId);
  if (!batch) {
    throw new Error('History batch not found.');
  }
  if (batch.undone) {
    throw new Error('This batch has already been undone.');
  }

  const restored = [];
  const errors = [];
  const reservedPaths = new Set();

  for (let i = batch.moves.length - 1; i >= 0; i -= 1) {
    const move = batch.moves[i];
    try {
      if (!(await pathExists(move.to))) {
        errors.push({ fileName: move.fileName, error: 'Moved file not found at destination' });
        continue;
      }
      const targetBack = await resolveUniquePath(move.from, reservedPaths);
      await safeMoveFile(move.to, targetBack);
      restored.push({ fileName: move.fileName, from: move.to, to: targetBack });
    } catch (err) {
      errors.push({ fileName: move.fileName, error: err.message || String(err) });
    }
  }

  // Clean up empty directories that were created by this batch (deepest first)
  const dirsToCheck = Array.from(new Set(batch.createdDirs || [])).sort(
    (a, b) => b.length - a.length
  );

  for (const dir of dirsToCheck) {
    if (path.resolve(dir).toLowerCase() === path.resolve(batch.folderPath).toLowerCase()) continue;
    try {
      const remaining = await fsp.readdir(dir);
      if (remaining.length === 0) {
        await fsp.rmdir(dir);
      }
    } catch {
      // Ignore if directory is not empty or already removed
    }
  }

  await historyStore.markBatchUndone(batchId);

  return {
    restoredCount: restored.length,
    errorCount: errors.length,
    errors
  };
}

module.exports = {
  buildFileInfo,
  planSingleFile,
  previewFolder,
  executePlan,
  undoBatch
};
