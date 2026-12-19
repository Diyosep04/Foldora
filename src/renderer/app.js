// State
const state = {
  currentView: 'organize',
  selectedFolder: '',
  outputFolder: '',
  categories: [],
  defaultGroups: [],
  windowsDefaults: {},
  previewItems: [],
  previewSummary: null,
  config: {
    rules: [],
    watchedFolders: [],
    categoryDestinations: {},
    folderGroups: [],
    preferences: {
      defaultMode: 'by_category',
      applyCustomRulesFirst: true,
      skipHiddenAndTemp: true
    },
    activeWatcherIds: []
  },
  history: [],
  liveFeed: [],
  editingRuleId: null,
  editingGroupId: null
};

// Helpers
function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3600);
}

// Navigation
function switchView(viewName) {
  state.currentView = viewName;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    const isActive = btn.dataset.view === viewName;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
  document.querySelectorAll('.view').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `view-${viewName}`);
  });
  if (viewName === 'history') loadHistory();
}

// Theme Toggle
function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('foldora-theme', next);
  const label = document.getElementById('theme-toggle-label');
  if (label) label.textContent = next === 'dark' ? 'Light mode' : 'Dark mode';
}

document.getElementById('btn-theme-toggle').addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const ruleModal = document.getElementById('rule-modal');
    if (ruleModal && ruleModal.style.display !== 'none') closeRuleModal();
    const groupModal = document.getElementById('group-modal');
    if (groupModal && groupModal.style.display !== 'none') closeGroupModal();
  }
});

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

// Badges & Status Pill
function updateSidebarBadges() {
  const enabledRules = (state.config.rules || []).filter((r) => r.enabled).length;
  const customDests = (state.config.folderGroups || []).filter(
    (g) => !g.builtIn || (g.destinationPath && g.destinationPath.trim().length > 0)
  ).length;
  const activeWatchers = (state.config.activeWatcherIds || []).length;
  const activeHistory = (state.history || []).filter((b) => !b.undone).length;

  document.getElementById('nav-dest-count').textContent = String(customDests);
  document.getElementById('nav-rules-count').textContent = String(enabledRules);
  document.getElementById('nav-watch-count').textContent = String(activeWatchers);
  document.getElementById('nav-history-count').textContent = String(activeHistory);

  const manageDestBtn = document.getElementById('btn-manage-destinations');
  if (manageDestBtn) {
    manageDestBtn.textContent =
      customDests > 0
        ? `Destinations & Groups (${customDests} customized)`
        : 'Customize Folders & Destinations';
  }

  const pill = document.getElementById('watcher-pill');
  const pillText = document.getElementById('watcher-pill-text');
  if (activeWatchers > 0) {
    pill.classList.add('active');
    pillText.textContent = `Watching ${activeWatchers} folder${activeWatchers > 1 ? 's' : ''}`;
  } else {
    pill.classList.remove('active');
    pillText.textContent = 'Auto-Watch idle';
  }
}

// --- ORGANIZE VIEW ---
async function selectFolder(folderPath) {
  if (!folderPath) return;
  state.selectedFolder = folderPath;
  document.getElementById('folder-path-input').value = folderPath;
  document.getElementById('btn-open-selected-folder').disabled = false;
  document.getElementById('btn-refresh-preview').disabled = false;
  await runPreview();
}

async function runPreview() {
  if (!state.selectedFolder) return;
  const mode = document.getElementById('sort-mode-select').value;
  const applyCustomRulesFirst = document.getElementById('chk-apply-rules').checked;
  const skipHiddenAndTemp = document.getElementById('chk-skip-temp').checked;

  try {
    const result = await window.foldora.previewFolder({
      folderPath: state.selectedFolder,
      outputFolder: state.outputFolder,
      mode,
      applyCustomRulesFirst,
      skipHiddenAndTemp
    });
    state.previewItems = result.items || [];
    state.previewSummary = result.summary || null;
    renderPreview();
  } catch (err) {
    showToast(`Preview failed: ${err.message}`, 'error');
  }
}

function updateOrganizeButton() {
  const selectedMoves = state.previewItems.filter((i) => i.status === 'move' && i.selected).length;
  const btn = document.getElementById('btn-run-organize');
  btn.textContent = `Organize Selected (${selectedMoves})`;
  btn.disabled = selectedMoves === 0;
}

function renderPreview() {
  const statsEl = document.getElementById('preview-stats');
  const chipsEl = document.getElementById('category-chips');
  const tbody = document.getElementById('preview-tbody');
  const searchQuery = document.getElementById('preview-search').value.trim().toLowerCase();

  if (!state.previewSummary) {
    statsEl.style.display = 'none';
    chipsEl.innerHTML = '';
    return;
  }

  statsEl.style.display = 'flex';
  document.getElementById('stat-total').textContent = state.previewSummary.totalFiles;
  document.getElementById('stat-moves').textContent = state.previewSummary.toMove;
  document.getElementById('stat-skipped').textContent = state.previewSummary.toSkip;
  document.getElementById('stat-folders').textContent = Object.keys(state.previewSummary.categories || {}).length;

  const catEntries = Object.entries(state.previewSummary.categories || {}).sort((a, b) => b[1] - a[1]);
  chipsEl.innerHTML = catEntries
    .map(([folder, count]) => `<span class="chip">${escapeHtml(folder)}<strong>${count}</strong></span>`)
    .join('');

  const filtered = state.previewItems.filter((item) => {
    if (!searchQuery) return true;
    return (
      item.fileName.toLowerCase().includes(searchQuery) ||
      (item.relativeDest || '').toLowerCase().includes(searchQuery) ||
      (item.reason || '').toLowerCase().includes(searchQuery)
    );
  });

  document.getElementById('preview-filter-info').textContent =
    filtered.length !== state.previewItems.length
      ? `Showing ${filtered.length} of ${state.previewItems.length} files`
      : `${state.previewItems.length} files found`;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-cell">No files match the current folder or filter.</td></tr>`;
    updateOrganizeButton();
    return;
  }

  tbody.innerHTML = filtered
    .map((item) => {
      const isMove = item.status === 'move';
      const statusHtml = isMove
        ? item.conflictRenamed
          ? `<span class="status-tag status-conflict">Rename</span>`
          : `<span class="status-tag status-move">Move</span>`
        : `<span class="status-tag status-skip">Skip</span>`;

      return `
        <tr>
          <td>
            <input type="checkbox" class="row-check" data-id="${item.id}" ${isMove && item.selected ? 'checked' : ''} ${!isMove ? 'disabled' : ''} />
          </td>
          <td><strong>${escapeHtml(item.fileName)}</strong></td>
          <td class="dest-path">${escapeHtml(item.relativeDest)}</td>
          <td class="muted">${escapeHtml(item.reason)}</td>
          <td class="muted">${formatBytes(item.sizeBytes)}</td>
          <td>${statusHtml}</td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.row-check').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      const target = state.previewItems.find((i) => i.id === e.target.dataset.id);
      if (target) target.selected = e.target.checked;
      updateOrganizeButton();
    });
  });

  updateOrganizeButton();
}

document.getElementById('btn-browse-folder').addEventListener('click', async () => {
  const folder = await window.foldora.pickFolder();
  if (folder) await selectFolder(folder);
});

document.getElementById('btn-browse-output').addEventListener('click', async () => {
  const folder = await window.foldora.pickFolder();
  if (!folder) return;
  state.outputFolder = folder;
  document.getElementById('output-folder-input').value = folder;
  document.getElementById('btn-clear-output').style.display = 'inline-flex';
  if (state.selectedFolder) await runPreview();
});

document.getElementById('btn-clear-output').addEventListener('click', async () => {
  state.outputFolder = '';
  document.getElementById('output-folder-input').value = '';
  document.getElementById('btn-clear-output').style.display = 'none';
  if (state.selectedFolder) await runPreview();
});

document.getElementById('btn-manage-destinations').addEventListener('click', () => {
  switchView('destinations');
});

// --- DESTINATIONS & FOLDER GROUPS VIEW ---
function formatGroupDestination(group) {
  const dest = (group.destinationPath || '').trim();
  const folderName = (group.name || 'Organized').trim();
  if (!dest) {
    return `<span class="dest-default-label">Source folder / <code>${escapeHtml(folderName)}</code></span>`;
  }
  const sep = dest.endsWith('\\') || dest.endsWith('/') ? '' : '\\';
  const full = group.createSubfolder ? `${dest}${sep}${folderName}` : dest;
  const tag = group.createSubfolder ? ' <span class="chip">subfolder</span>' : '';
  return `<span class="dest-path">${escapeHtml(full)}</span>${tag}`;
}

function formatGroupMatchers(group) {
  const exts = Array.isArray(group.extensions) ? group.extensions : [];
  const kws = Array.isArray(group.keywords) ? group.keywords : [];
  if (exts.length === 0 && kws.length === 0) {
    return `<span class="match-meta">Fallback for unmatched files</span>`;
  }
  const parts = [];
  if (exts.length > 0) {
    const shown = exts.slice(0, 7).map((e) => `.${e}`).join(', ');
    const more = exts.length > 7 ? ` +${exts.length - 7} more` : '';
    parts.push(`<div>${escapeHtml(shown + more)}</div>`);
  }
  if (kws.length > 0) {
    parts.push(`<div class="kw-line">Keywords: ${escapeHtml(kws.join(', '))}</div>`);
  }
  return `<div class="match-meta">${parts.join('')}</div>`;
}

function renderDestinations() {
  const tbody = document.getElementById('destinations-tbody');
  const groups = state.config.folderGroups || [];
  tbody.innerHTML = groups
    .map((g, idx) => {
      const customBadge = !g.builtIn ? ` <span class="chip">Custom</span>` : '';
      return `
        <tr class="${g.enabled === false ? 'muted' : ''}">
          <td><strong>${escapeHtml(g.name)}</strong>${customBadge}</td>
          <td>${formatGroupMatchers(g)}</td>
          <td>${formatGroupDestination(g)}</td>
          <td>
            <div class="dest-actions-cell">
              <button class="btn-icon" title="Move up" data-group-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="btn-icon" title="Move down" data-group-down="${idx}" ${idx === groups.length - 1 ? 'disabled' : ''}>↓</button>
              <label class="switch" title="Enable/Disable">
                <input type="checkbox" data-group-toggle="${escapeHtml(g.id)}" ${g.enabled !== false ? 'checked' : ''} />
                <span class="slider"></span>
              </label>
              <button class="btn btn-secondary btn-sm" data-group-edit="${escapeHtml(g.id)}">Edit</button>
              ${!g.builtIn ? `<button class="btn btn-danger-ghost btn-sm" data-group-delete="${escapeHtml(g.id)}">Delete</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-group-up]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const i = Number(btn.dataset.groupUp);
      if (i <= 0) return;
      const arr = state.config.folderGroups;
      [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
      await persistConfig();
      renderDestinations();
      if (state.selectedFolder) await runPreview();
    });
  });

  tbody.querySelectorAll('[data-group-down]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const i = Number(btn.dataset.groupDown);
      const arr = state.config.folderGroups;
      if (i >= arr.length - 1) return;
      [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
      await persistConfig();
      renderDestinations();
      if (state.selectedFolder) await runPreview();
    });
  });

  tbody.querySelectorAll('[data-group-toggle]').forEach((chk) => {
    chk.addEventListener('change', async () => {
      const group = state.config.folderGroups.find((g) => g.id === chk.dataset.groupToggle);
      if (group) {
        group.enabled = chk.checked;
        await persistConfig();
        renderDestinations();
        if (state.selectedFolder) await runPreview();
      }
    });
  });

  tbody.querySelectorAll('[data-group-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = state.config.folderGroups.find((g) => g.id === btn.dataset.groupEdit);
      if (group) openGroupModal(group);
    });
  });

  tbody.querySelectorAll('[data-group-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.config.folderGroups = state.config.folderGroups.filter((g) => g.id !== btn.dataset.groupDelete);
      await persistConfig();
      renderDestinations();
      if (state.selectedFolder) await runPreview();
      showToast('Folder group deleted', 'info');
    });
  });
}

function updateGroupPreviewText() {
  const name = document.getElementById('group-name-input').value.trim() || 'FolderName';
  const dest = document.getElementById('group-dest-input').value.trim();
  const createSub = document.getElementById('group-subfolder-chk').checked;
  const subWrap = document.getElementById('group-subfolder-wrap');
  const box = document.getElementById('group-dest-preview');

  subWrap.style.opacity = dest ? '1' : '0.5';
  document.getElementById('group-subfolder-chk').disabled = !dest;

  if (!dest) {
    box.innerHTML = `Files will be moved to: <strong>&lt;Source Folder&gt;\\${escapeHtml(name)}\\</strong>`;
  } else if (createSub) {
    const sep = dest.endsWith('\\') || dest.endsWith('/') ? '' : '\\';
    box.innerHTML = `Files will be moved to: <strong>${escapeHtml(dest + sep + name)}\\</strong>`;
  } else {
    box.innerHTML = `Files will be moved directly into: <strong>${escapeHtml(dest)}\\</strong>`;
  }
}

function openGroupModal(group = null) {
  state.editingGroupId = group ? group.id : null;
  document.getElementById('group-modal-title').textContent = group ? `Edit "${group.name}"` : 'New Folder Group';
  document.getElementById('group-name-input').value = group ? group.name : '';
  document.getElementById('group-exts-input').value = group && Array.isArray(group.extensions) ? group.extensions.join(', ') : '';
  document.getElementById('group-keywords-input').value = group && Array.isArray(group.keywords) ? group.keywords.join(', ') : '';
  document.getElementById('group-dest-input').value = group ? group.destinationPath || '' : '';
  document.getElementById('group-subfolder-chk').checked = group ? group.createSubfolder !== false : true;
  updateGroupPreviewText();
  document.getElementById('group-modal').style.display = 'flex';
}

function closeGroupModal() {
  document.getElementById('group-modal').style.display = 'none';
}

document.getElementById('btn-new-group').addEventListener('click', () => openGroupModal(null));
document.getElementById('btn-close-group-modal').addEventListener('click', closeGroupModal);
document.getElementById('btn-cancel-group').addEventListener('click', closeGroupModal);
document.getElementById('group-name-input').addEventListener('input', updateGroupPreviewText);
document.getElementById('group-subfolder-chk').addEventListener('change', updateGroupPreviewText);

document.getElementById('btn-group-pick-dest').addEventListener('click', async () => {
  const folder = await window.foldora.pickFolder();
  if (!folder) return;
  document.getElementById('group-dest-input').value = folder;
  updateGroupPreviewText();
});

document.getElementById('btn-group-clear-dest').addEventListener('click', () => {
  document.getElementById('group-dest-input').value = '';
  updateGroupPreviewText();
});

document.getElementById('btn-save-group').addEventListener('click', async () => {
  const name = document.getElementById('group-name-input').value.trim();
  const extensions = document
    .getElementById('group-exts-input')
    .value.split(/[,;\s]+/)
    .map((s) => s.replace(/^\./, '').trim().toLowerCase())
    .filter(Boolean);
  const keywords = document
    .getElementById('group-keywords-input')
    .value.split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const destinationPath = document.getElementById('group-dest-input').value.trim();
  const createSubfolder = document.getElementById('group-subfolder-chk').checked;

  if (!name) return showToast('Please enter a folder name.', 'error');
  const existing = state.editingGroupId
    ? state.config.folderGroups.find((g) => g.id === state.editingGroupId)
    : null;
  const isFallbackOther = existing && existing.id === 'cat-other';
  if (!isFallbackOther && extensions.length === 0 && keywords.length === 0) {
    return showToast('Specify at least one file extension or filename keyword.', 'error');
  }

  if (existing) {
    existing.name = name;
    existing.extensions = extensions;
    existing.keywords = keywords;
    existing.destinationPath = destinationPath;
    existing.createSubfolder = createSubfolder;
  } else {
    // Insert custom groups at the top so they take priority over generic built-ins
    state.config.folderGroups.unshift({
      id: `custom-${Date.now()}`,
      name,
      builtIn: false,
      enabled: true,
      extensions,
      keywords,
      destinationPath,
      createSubfolder
    });
  }

  await persistConfig();
  renderDestinations();
  closeGroupModal();
  if (state.selectedFolder) await runPreview();
  showToast(`Saved folder group "${name}"`, 'success');
});

document.getElementById('btn-apply-windows-defaults').addEventListener('click', async () => {
  for (const group of state.config.folderGroups) {
    const preset = state.windowsDefaults[group.name];
    if (preset) {
      group.destinationPath = preset.destinationPath;
      group.createSubfolder = Boolean(preset.createSubfolder);
    }
  }
  await persistConfig();
  renderDestinations();
  if (state.selectedFolder) await runPreview();
  showToast('Mapped Pictures, Videos, Music, Documents, and Documents\\Spreadsheets!', 'success');
});

document.getElementById('btn-reset-destinations').addEventListener('click', async () => {
  state.config.folderGroups = JSON.parse(JSON.stringify(state.defaultGroups || []));
  state.config.categoryDestinations = {};
  await persistConfig();
  renderDestinations();
  if (state.selectedFolder) await runPreview();
  showToast('Folder groups reset to defaults', 'info');
});

document.getElementById('btn-open-selected-folder').addEventListener('click', () => {
  if (state.selectedFolder) window.foldora.openFolder(state.selectedFolder);
});

document.getElementById('btn-refresh-preview').addEventListener('click', runPreview);
document.getElementById('sort-mode-select').addEventListener('change', runPreview);
document.getElementById('chk-apply-rules').addEventListener('change', runPreview);
document.getElementById('chk-skip-temp').addEventListener('change', runPreview);
document.getElementById('preview-search').addEventListener('input', renderPreview);

document.getElementById('chk-select-all').addEventListener('change', (e) => {
  const checked = e.target.checked;
  state.previewItems.forEach((item) => {
    if (item.status === 'move') item.selected = checked;
  });
  renderPreview();
});

document.getElementById('btn-run-organize').addEventListener('click', async () => {
  if (!state.selectedFolder) return;
  const selected = state.previewItems.filter((i) => i.status === 'move' && i.selected);
  if (selected.length === 0) return;

  try {
    const res = await window.foldora.executePlan({
      folderPath: state.selectedFolder,
      items: selected
    });
    showToast(`Organized ${res.movedCount} file${res.movedCount === 1 ? '' : 's'}! You can undo anytime in Undo & History.`, 'success');
    if (res.errorCount > 0) {
      showToast(`${res.errorCount} file(s) could not be moved (may be open in another app).`, 'error');
    }
    await loadHistory();
    await runPreview();
  } catch (err) {
    showToast(`Organize failed: ${err.message}`, 'error');
  }
});

// Drag & Drop Folder Support
const dropZone = document.getElementById('drop-zone');
['dragenter', 'dragover'].forEach((evt) => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
});
['dragleave', 'drop'].forEach((evt) => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
  });
});
dropZone.addEventListener('drop', async (e) => {
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  const droppedPath = window.foldora.getPathForFile(file);
  if (droppedPath) await selectFolder(droppedPath);
});

// --- RULES VIEW ---
function describeCondition(c) {
  const fieldNames = { extension: 'Extension', name: 'File name', sizeKB: 'Size (KB)', ageDays: 'Age (days)' };
  const opNames = {
    equals: '=',
    not_equals: '≠',
    contains: 'contains',
    not_contains: 'does not contain',
    starts_with: 'starts with',
    ends_with: 'ends with',
    in_list: 'in',
    regex: 'matches regex',
    gt: '>',
    lt: '<',
    gte: '≥',
    lte: '≤'
  };
  return `${fieldNames[c.field] || c.field} ${opNames[c.operator] || c.operator} "${c.value}"`;
}

function describeAction(a) {
  if (!a) return '';
  if (a.type === 'ignore') return 'Ignore / Skip file';
  if (a.type === 'move_to_subfolder') return `Move to subfolder "${a.target}"`;
  if (a.type === 'move_to_path') return `Move to "${a.target}"`;
  if (a.type === 'rename_prefix') return `Add prefix "${a.target}"`;
  if (a.type === 'rename_suffix') return `Add suffix "${a.target}"`;
  return a.type;
}

function renderRules() {
  const container = document.getElementById('rules-list');
  const rules = state.config.rules || [];
  if (rules.length === 0) {
    container.innerHTML = `<div class="empty-state">No custom rules yet. Click <strong>New Rule</strong> to automate specific files.</div>`;
    return;
  }

  container.innerHTML = rules
    .map((rule, idx) => {
      const joiner = rule.matchAll === false ? ' OR ' : ' AND ';
      const condText = (rule.conditions || []).map(describeCondition).join(joiner);
      return `
        <div class="list-row ${rule.enabled ? '' : 'disabled'}">
          <div>
            <div class="rule-title">${escapeHtml(rule.name)}</div>
            <div class="rule-summary"><strong>IF</strong> ${escapeHtml(condText)} &nbsp;&mdash;&nbsp; <strong>THEN</strong> ${escapeHtml(describeAction(rule.action))}</div>
          </div>
          <div class="row-actions">
            <button class="btn-icon" title="Move up" data-action="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button class="btn-icon" title="Move down" data-action="down" data-idx="${idx}" ${idx === rules.length - 1 ? 'disabled' : ''}>↓</button>
            <label class="switch">
              <input type="checkbox" data-action="toggle" data-id="${rule.id}" ${rule.enabled ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
            <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${rule.id}">Edit</button>
            <button class="btn btn-danger-ghost btn-sm" data-action="delete" data-id="${rule.id}">Delete</button>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-action]').forEach((el) => {
    const action = el.dataset.action;
    if (action === 'toggle') {
      el.addEventListener('change', async () => {
        const rule = state.config.rules.find((r) => r.id === el.dataset.id);
        if (rule) {
          rule.enabled = el.checked;
          await persistConfig();
          renderRules();
          if (state.selectedFolder) runPreview();
        }
      });
    } else if (action === 'edit') {
      el.addEventListener('click', () => {
        const rule = state.config.rules.find((r) => r.id === el.dataset.id);
        if (rule) openRuleModal(rule);
      });
    } else if (action === 'delete') {
      el.addEventListener('click', async () => {
        state.config.rules = state.config.rules.filter((r) => r.id !== el.dataset.id);
        await persistConfig();
        renderRules();
        if (state.selectedFolder) runPreview();
        showToast('Rule deleted', 'info');
      });
    } else if (action === 'up' || action === 'down') {
      el.addEventListener('click', async () => {
        const i = Number(el.dataset.idx);
        const swap = action === 'up' ? i - 1 : i + 1;
        if (swap < 0 || swap >= state.config.rules.length) return;
        const arr = state.config.rules;
        [arr[i], arr[swap]] = [arr[swap], arr[i]];
        await persistConfig();
        renderRules();
        if (state.selectedFolder) runPreview();
      });
    }
  });
}

// Rule Modal
function createConditionRow(cond = { field: 'extension', operator: 'in_list', value: '' }) {
  const row = document.createElement('div');
  row.className = 'condition-row';
  row.innerHTML = `
    <select class="cond-field">
      <option value="extension" ${cond.field === 'extension' ? 'selected' : ''}>Extension</option>
      <option value="name" ${cond.field === 'name' ? 'selected' : ''}>File Name</option>
      <option value="sizeKB" ${cond.field === 'sizeKB' ? 'selected' : ''}>Size (KB)</option>
      <option value="ageDays" ${cond.field === 'ageDays' ? 'selected' : ''}>Age (Days)</option>
    </select>
    <select class="cond-op"></select>
    <input type="text" class="cond-val" value="${escapeHtml(cond.value || '')}" placeholder="Value..." />
    <button class="btn-icon cond-remove" title="Remove">✕</button>
  `;

  const fieldSel = row.querySelector('.cond-field');
  const opSel = row.querySelector('.cond-op');
  const valInput = row.querySelector('.cond-val');

  function populateOps(selectedOp) {
    const f = fieldSel.value;
    let ops = [];
    if (f === 'extension') {
      ops = [
        ['in_list', 'is in list'],
        ['equals', 'equals'],
        ['not_equals', 'does not equal']
      ];
      valInput.placeholder = 'e.g. pdf, docx, png';
    } else if (f === 'name') {
      ops = [
        ['contains', 'contains'],
        ['not_contains', 'does not contain'],
        ['starts_with', 'starts with'],
        ['ends_with', 'ends with'],
        ['equals', 'equals'],
        ['regex', 'matches regex']
      ];
      valInput.placeholder = 'e.g. invoice|receipt';
    } else {
      ops = [
        ['gt', 'greater than'],
        ['lt', 'less than'],
        ['gte', 'at least'],
        ['lte', 'at most']
      ];
      valInput.placeholder = f === 'sizeKB' ? 'e.g. 10240 (10 MB)' : 'e.g. 30';
    }
    opSel.innerHTML = ops
      .map(([val, label]) => `<option value="${val}" ${val === selectedOp ? 'selected' : ''}>${label}</option>`)
      .join('');
  }

  populateOps(cond.operator);
  fieldSel.addEventListener('change', () => populateOps());
  row.querySelector('.cond-remove').addEventListener('click', () => row.remove());
  return row;
}

function openRuleModal(rule = null) {
  state.editingRuleId = rule ? rule.id : null;
  document.getElementById('rule-modal-title').textContent = rule ? 'Edit Rule' : 'Create Rule';
  document.getElementById('rule-name-input').value = rule ? rule.name : '';
  document.getElementById('rule-match-mode').value = rule && rule.matchAll === false ? 'any' : 'all';
  document.getElementById('rule-action-type').value = rule && rule.action ? rule.action.type : 'move_to_subfolder';
  document.getElementById('rule-action-target').value = rule && rule.action ? rule.action.target || '' : '';

  const container = document.getElementById('rule-conditions-container');
  container.innerHTML = '';
  const list = rule && rule.conditions && rule.conditions.length > 0
    ? rule.conditions
    : [{ field: 'name', operator: 'contains', value: '' }];
  list.forEach((c) => container.appendChild(createConditionRow(c)));

  toggleActionTargetVisibility();
  document.getElementById('rule-modal').style.display = 'flex';
}

function closeRuleModal() {
  document.getElementById('rule-modal').style.display = 'none';
}

function toggleActionTargetVisibility() {
  const type = document.getElementById('rule-action-type').value;
  const targetInput = document.getElementById('rule-action-target');
  targetInput.disabled = type === 'ignore';
  if (type === 'ignore') targetInput.value = '';
}

document.getElementById('rule-action-type').addEventListener('change', toggleActionTargetVisibility);
document.getElementById('btn-new-rule').addEventListener('click', () => openRuleModal(null));
document.getElementById('btn-close-rule-modal').addEventListener('click', closeRuleModal);
document.getElementById('btn-cancel-rule').addEventListener('click', closeRuleModal);
document.getElementById('btn-add-condition').addEventListener('click', () => {
  document.getElementById('rule-conditions-container').appendChild(createConditionRow());
});

document.getElementById('btn-save-rule').addEventListener('click', async () => {
  const name = document.getElementById('rule-name-input').value.trim();
  const matchAll = document.getElementById('rule-match-mode').value === 'all';
  const actionType = document.getElementById('rule-action-type').value;
  const actionTarget = document.getElementById('rule-action-target').value.trim();

  const condRows = Array.from(document.querySelectorAll('#rule-conditions-container .condition-row'));
  const conditions = condRows
    .map((r) => ({
      field: r.querySelector('.cond-field').value,
      operator: r.querySelector('.cond-op').value,
      value: r.querySelector('.cond-val').value.trim()
    }))
    .filter((c) => c.value.length > 0);

  if (!name) return showToast('Please enter a rule name.', 'error');
  if (conditions.length === 0) return showToast('Please add at least one condition with a value.', 'error');
  if (actionType !== 'ignore' && !actionTarget) return showToast('Please specify a destination or rename value.', 'error');

  if (state.editingRuleId) {
    state.config.rules = state.config.rules.map((r) =>
      r.id === state.editingRuleId
        ? { ...r, name, matchAll, conditions, action: { type: actionType, target: actionTarget } }
        : r
    );
  } else {
    state.config.rules.push({
      id: `rule-${Date.now()}`,
      name,
      enabled: true,
      matchAll,
      conditions,
      action: { type: actionType, target: actionTarget }
    });
  }

  await persistConfig();
  renderRules();
  closeRuleModal();
  if (state.selectedFolder) runPreview();
  showToast('Rule saved!', 'success');
});

// --- AUTO-WATCH VIEW ---
function renderWatchedFolders() {
  const container = document.getElementById('watched-folders-list');
  const list = state.config.watchedFolders || [];
  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state">No watched folders yet. Click <strong>+ Add Watched Folder</strong> to auto-sort Downloads or Desktop in real time.</div>`;
    return;
  }

  container.innerHTML = list
    .map(
      (wf) => `
      <div class="watch-item">
        <div class="watch-item-top">
          <div class="watch-path">${escapeHtml(wf.folderPath)}</div>
          <label class="switch">
            <input type="checkbox" data-watch-toggle="${wf.id}" ${wf.enabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="watch-item-controls">
          <select data-watch-mode="${wf.id}">
            <option value="by_category" ${wf.mode === 'by_category' ? 'selected' : ''}>Smart Categories</option>
            <option value="by_date" ${wf.mode === 'by_date' ? 'selected' : ''}>By Date</option>
            <option value="by_extension" ${wf.mode === 'by_extension' ? 'selected' : ''}>By Extension</option>
            <option value="by_size" ${wf.mode === 'by_size' ? 'selected' : ''}>By Size</option>
            <option value="rules_only" ${wf.mode === 'rules_only' ? 'selected' : ''}>Custom Rules Only</option>
          </select>
          <button class="btn btn-secondary btn-sm" data-watch-open="${wf.id}">Open</button>
          <button class="btn btn-danger-ghost btn-sm" data-watch-remove="${wf.id}">Remove</button>
        </div>
      </div>
    `
    )
    .join('');

  container.querySelectorAll('[data-watch-toggle]').forEach((el) => {
    el.addEventListener('change', async () => {
      const wf = state.config.watchedFolders.find((w) => w.id === el.dataset.watchToggle);
      if (wf) {
        wf.enabled = el.checked;
        await persistConfig();
        renderWatchedFolders();
      }
    });
  });

  container.querySelectorAll('[data-watch-mode]').forEach((el) => {
    el.addEventListener('change', async () => {
      const wf = state.config.watchedFolders.find((w) => w.id === el.dataset.watchMode);
      if (wf) {
        wf.mode = el.value;
        await persistConfig();
      }
    });
  });

  container.querySelectorAll('[data-watch-open]').forEach((el) => {
    el.addEventListener('click', () => {
      const wf = state.config.watchedFolders.find((w) => w.id === el.dataset.watchOpen);
      if (wf) window.foldora.openFolder(wf.folderPath);
    });
  });

  container.querySelectorAll('[data-watch-remove]').forEach((el) => {
    el.addEventListener('click', async () => {
      state.config.watchedFolders = state.config.watchedFolders.filter((w) => w.id !== el.dataset.watchRemove);
      await persistConfig();
      renderWatchedFolders();
      showToast('Watched folder removed', 'info');
    });
  });
}

function renderLiveFeed() {
  const container = document.getElementById('live-feed');
  if (state.liveFeed.length === 0) {
    container.innerHTML = `<div class="empty-state">Waiting for new files in watched folders...</div>`;
    return;
  }
  container.innerHTML = state.liveFeed
    .map(
      (ev) => `
      <div class="feed-item">
        <div><strong>${escapeHtml(ev.fileName)}</strong> → <span class="dest-path">${escapeHtml(ev.destination)}</span></div>
        <div class="feed-time">${new Date(ev.timestamp).toLocaleTimeString()} • ${escapeHtml(ev.reason)}</div>
      </div>
    `
    )
    .join('');
}

document.getElementById('btn-add-watch-folder').addEventListener('click', async () => {
  const folder = await window.foldora.pickFolder();
  if (!folder) return;
  const exists = (state.config.watchedFolders || []).some(
    (w) => w.folderPath.toLowerCase() === folder.toLowerCase()
  );
  if (exists) {
    showToast('This folder is already in your watch list.', 'info');
    return;
  }
  state.config.watchedFolders.push({
    id: `watch-${Date.now()}`,
    folderPath: folder,
    mode: 'by_category',
    applyCustomRulesFirst: true,
    enabled: true
  });
  await persistConfig();
  renderWatchedFolders();
  showToast('Real-time Auto-Watch started for folder!', 'success');
});

document.getElementById('btn-clear-feed').addEventListener('click', () => {
  state.liveFeed = [];
  renderLiveFeed();
});

// --- HISTORY & UNDO VIEW ---
async function loadHistory() {
  state.history = await window.foldora.getHistory();
  renderHistory();
  updateSidebarBadges();
}

function renderHistory() {
  const container = document.getElementById('history-list');
  if (!state.history || state.history.length === 0) {
    container.innerHTML = `<div class="empty-state">No organize history yet. Once you organize a folder, every batch appears here for one-click undo.</div>`;
    return;
  }

  container.innerHTML = state.history
    .map((batch) => {
      const dateStr = new Date(batch.timestamp).toLocaleString();
      const sourceLabel = batch.source === 'watcher' ? 'Auto-Watch' : 'Manual';
      const statusBadge = batch.undone
        ? `<span class="status-tag status-skip">Undone</span>`
        : `<span class="status-tag status-move">${batch.moves.length} file${batch.moves.length === 1 ? '' : 's'} moved</span>`;

      const filesHtml = batch.moves
        .map((m) => `<div class="history-file-row">${escapeHtml(m.fileName)} &rarr; ${escapeHtml(m.to)}</div>`)
        .join('');

      return `
        <div class="history-row">
          <div class="history-header">
            <div>
              <div class="history-meta">
                <strong>${escapeHtml(batch.folderPath)}</strong>
                ${statusBadge}
                <span class="chip">${sourceLabel}</span>
              </div>
              <div class="muted" style="margin-top:4px;">${dateStr}</div>
            </div>
            <div class="row-actions">
              <button class="btn btn-ghost btn-sm" data-expand="${batch.id}">Details</button>
              <button class="btn btn-secondary btn-sm" data-undo="${batch.id}" ${batch.undone ? 'disabled' : ''}>
                ${batch.undone ? 'Restored' : 'Undo Batch'}
              </button>
            </div>
          </div>
          <div class="history-files" id="files-${batch.id}">
            ${filesHtml}
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-expand]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = document.getElementById(`files-${btn.dataset.expand}`);
      if (box) box.classList.toggle('open');
    });
  });

  container.querySelectorAll('[data-undo]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await window.foldora.undoBatch(btn.dataset.undo);
        showToast(`Restored ${res.restoredCount} file${res.restoredCount === 1 ? '' : 's'} back to original location!`, 'success');
        await loadHistory();
        if (state.selectedFolder) await runPreview();
      } catch (err) {
        showToast(`Undo failed: ${err.message}`, 'error');
      }
    });
  });
}

document.getElementById('btn-refresh-history').addEventListener('click', loadHistory);
document.getElementById('btn-clear-history').addEventListener('click', async () => {
  await window.foldora.clearHistory();
  await loadHistory();
  showToast('History cleared', 'info');
});

// Config Persistence
async function persistConfig() {
  const payload = {
    rules: state.config.rules,
    watchedFolders: state.config.watchedFolders,
    categoryDestinations: state.config.categoryDestinations || {},
    folderGroups: state.config.folderGroups || [],
    preferences: state.config.preferences
  };
  state.config = await window.foldora.saveConfig(payload);
  updateSidebarBadges();
}

// Init
async function init() {
  applyTheme(localStorage.getItem('foldora-theme') || 'light');
  state.config = await window.foldora.getConfig();
  const presets = await window.foldora.getCategoryPresets();
  state.categories = presets.categories || [];
  state.defaultGroups = presets.defaultGroups || [];
  state.windowsDefaults = presets.windowsDefaults || {};
  await loadHistory();

  const quickFolders = await window.foldora.getQuickFolders();
  const quickEl = document.getElementById('quick-folders');
  quickEl.innerHTML =
    `<span class="muted">Quick pick:</span>` +
    quickFolders
      .map((f) => `<button class="quick-folder-btn" data-path="${escapeHtml(f.path)}">${escapeHtml(f.label)}</button>`)
      .join('');

  quickEl.querySelectorAll('.quick-folder-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectFolder(btn.dataset.path));
  });

  renderDestinations();
  renderRules();
  renderWatchedFolders();
  updateSidebarBadges();

  window.foldora.onWatcherActivity((ev) => {
    state.liveFeed.unshift(ev);
    state.liveFeed = state.liveFeed.slice(0, 100);
    renderLiveFeed();
    loadHistory();
    showToast(`Auto-Watch organized "${ev.fileName}" → ${ev.destination}`, 'success');
  });
}

init();
