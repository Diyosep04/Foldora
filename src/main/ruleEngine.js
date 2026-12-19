const path = require('path');
const { normalizeExt, getCategoryForExtension } = require('./categories');

/**
 * Evaluates a single condition against file metadata.
 * fileInfo: { name, baseName, ext, sizeBytes, mtimeMs }
 */
function evaluateCondition(condition, fileInfo, nowMs = Date.now()) {
  if (!condition || !condition.field || !condition.operator) return false;
  const { field, operator, value } = condition;
  const rawVal = value == null ? '' : String(value).trim();

  if (field === 'extension') {
    const ext = normalizeExt(fileInfo.ext);
    const target = normalizeExt(rawVal);
    if (operator === 'equals') return ext === target;
    if (operator === 'not_equals') return ext !== target;
    if (operator === 'in_list') {
      const list = rawVal
        .split(/[,;\s]+/)
        .map(normalizeExt)
        .filter(Boolean);
      return list.includes(ext);
    }
    return false;
  }

  if (field === 'name') {
    const nameLower = fileInfo.name.toLowerCase();
    const targetLower = rawVal.toLowerCase();
    if (operator === 'contains') return targetLower.length > 0 && nameLower.includes(targetLower);
    if (operator === 'not_contains') return targetLower.length > 0 && !nameLower.includes(targetLower);
    if (operator === 'starts_with') return targetLower.length > 0 && nameLower.startsWith(targetLower);
    if (operator === 'ends_with') {
      const baseLower = fileInfo.baseName.toLowerCase();
      return targetLower.length > 0 && (nameLower.endsWith(targetLower) || baseLower.endsWith(targetLower));
    }
    if (operator === 'equals') return nameLower === targetLower || fileInfo.baseName.toLowerCase() === targetLower;
    if (operator === 'regex') {
      try {
        return new RegExp(rawVal, 'i').test(fileInfo.name);
      } catch {
        return false;
      }
    }
    return false;
  }

  if (field === 'sizeKB') {
    const fileKB = fileInfo.sizeBytes / 1024;
    const threshold = parseFloat(rawVal);
    if (Number.isNaN(threshold)) return false;
    if (operator === 'gt') return fileKB > threshold;
    if (operator === 'lt') return fileKB < threshold;
    if (operator === 'gte') return fileKB >= threshold;
    if (operator === 'lte') return fileKB <= threshold;
    return false;
  }

  if (field === 'ageDays') {
    const ageDays = (nowMs - fileInfo.mtimeMs) / (1000 * 60 * 60 * 24);
    const threshold = parseFloat(rawVal);
    if (Number.isNaN(threshold)) return false;
    if (operator === 'gt') return ageDays > threshold;
    if (operator === 'lt') return ageDays < threshold;
    if (operator === 'gte') return ageDays >= threshold;
    if (operator === 'lte') return ageDays <= threshold;
    return false;
  }

  return false;
}

function matchesRule(rule, fileInfo, nowMs = Date.now()) {
  if (!rule || !rule.enabled) return false;
  const conditions = Array.isArray(rule.conditions) ? rule.conditions : [];
  if (conditions.length === 0) return false;

  if (rule.matchAll === false) {
    return conditions.some((c) => evaluateCondition(c, fileInfo, nowMs));
  }
  return conditions.every((c) => evaluateCondition(c, fileInfo, nowMs));
}

function expandTokens(template, fileInfo) {
  const d = new Date(fileInfo.mtimeMs);
  const year = String(d.getFullYear());
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const ext = normalizeExt(fileInfo.ext) || 'no-ext';
  const category = getCategoryForExtension(fileInfo.ext);

  return String(template || '')
    .replace(/\{year\}/gi, year)
    .replace(/\{month\}/gi, month)
    .replace(/\{day\}/gi, day)
    .replace(/\{ext\}/gi, ext.toUpperCase())
    .replace(/\{category\}/gi, category);
}

function sanitizeSubfolder(subPath) {
  const normalized = path.normalize(String(subPath || '').trim()).replace(/^(\.\.(\/|\\|$))+/, '');
  return normalized.replace(/^[\\/]+/, '');
}

function applyRules(rules, fileInfo, rootFolder, nowMs = Date.now()) {
  if (!Array.isArray(rules)) return null;

  for (const rule of rules) {
    if (!matchesRule(rule, fileInfo, nowMs)) continue;
    const action = rule.action || {};
    const expandedTarget = expandTokens(action.target || '', fileInfo);

    if (action.type === 'ignore') {
      return {
        matchedRule: rule.name,
        actionType: 'ignore',
        destinationDir: null,
        destinationFileName: fileInfo.name
      };
    }

    if (action.type === 'move_to_subfolder') {
      const cleanSub = sanitizeSubfolder(expandedTarget || 'Organized');
      return {
        matchedRule: rule.name,
        actionType: 'move',
        destinationDir: path.join(rootFolder, cleanSub),
        destinationFileName: fileInfo.name
      };
    }

    if (action.type === 'move_to_path' && expandedTarget) {
      return {
        matchedRule: rule.name,
        actionType: 'move',
        destinationDir: path.resolve(expandedTarget),
        destinationFileName: fileInfo.name
      };
    }

    if (action.type === 'rename_prefix' && expandedTarget) {
      const newName = fileInfo.name.startsWith(expandedTarget)
        ? fileInfo.name
        : `${expandedTarget}${fileInfo.name}`;
      return {
        matchedRule: rule.name,
        actionType: 'rename',
        destinationDir: rootFolder,
        destinationFileName: newName
      };
    }

    if (action.type === 'rename_suffix' && expandedTarget) {
      const extWithDot = fileInfo.ext ? `.${normalizeExt(fileInfo.ext)}` : '';
      const newName = fileInfo.baseName.endsWith(expandedTarget)
        ? fileInfo.name
        : `${fileInfo.baseName}${expandedTarget}${extWithDot}`;
      return {
        matchedRule: rule.name,
        actionType: 'rename',
        destinationDir: rootFolder,
        destinationFileName: newName
      };
    }
  }

  return null;
}

const DEFAULT_RULES = [
  {
    id: 'rule-screenshots',
    name: 'Screenshots → Images/Screenshots',
    enabled: true,
    matchAll: true,
    conditions: [
      { field: 'name', operator: 'contains', value: 'screenshot' },
      { field: 'extension', operator: 'in_list', value: 'png, jpg, jpeg, webp' }
    ],
    action: { type: 'move_to_subfolder', target: 'Images/Screenshots' }
  },
  {
    id: 'rule-invoices',
    name: 'Invoices & Receipts → Finance/{year}',
    enabled: true,
    matchAll: true,
    conditions: [
      { field: 'name', operator: 'regex', value: 'invoice|receipt|bill|statement' },
      { field: 'extension', operator: 'in_list', value: 'pdf, docx, xlsx, png, jpg' }
    ],
    action: { type: 'move_to_subfolder', target: 'Finance/{year}' }
  },
  {
    id: 'rule-large-installers',
    name: 'Old Installers (>30 days) → Installers/Archive',
    enabled: false,
    matchAll: true,
    conditions: [
      { field: 'extension', operator: 'in_list', value: 'exe, msi, dmg, pkg' },
      { field: 'ageDays', operator: 'gt', value: '30' }
    ],
    action: { type: 'move_to_subfolder', target: 'Installers/Archive' }
  }
];

module.exports = {
  evaluateCondition,
  matchesRule,
  expandTokens,
  applyRules,
  DEFAULT_RULES
};
