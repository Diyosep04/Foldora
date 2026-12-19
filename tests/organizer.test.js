const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');

const { previewFolder, executePlan, undoBatch } = require('../src/main/organizer');
const { HistoryStore } = require('../src/main/historyStore');
const { DEFAULT_RULES } = require('../src/main/ruleEngine');

async function makeTempDir(prefix) {
  return fsp.mkdtemp(path.join(os.tmpdir(), prefix));
}

test('Dry-run preview, Smart Categories, Custom Rules, Collision handling, Execute & Undo', async () => {
  const workDir = await makeTempDir('foldora-work-');
  const dataDir = await makeTempDir('foldora-data-');
  const historyStore = new HistoryStore(dataDir);

  try {
    // Create sample files
    await fsp.writeFile(path.join(workDir, 'Screenshot_2026.png'), 'img-data');
    await fsp.writeFile(path.join(workDir, 'March_Invoice_2026.pdf'), 'pdf-data');
    await fsp.writeFile(path.join(workDir, 'vacation.jpg'), 'jpg-data');
    await fsp.writeFile(path.join(workDir, 'app.js'), 'console.log(1);');
    await fsp.writeFile(path.join(workDir, 'movie.mp4'), 'video-data');
    await fsp.writeFile(path.join(workDir, 'partial.crdownload'), 'downloading...');
    await fsp.writeFile(path.join(workDir, 'desktop.ini'), 'sys');

    // Pre-create a colliding file in Images/vacation.jpg
    await fsp.mkdir(path.join(workDir, 'Images'), { recursive: true });
    await fsp.writeFile(path.join(workDir, 'Images', 'vacation.jpg'), 'existing-jpg');

    // 1. Dry-run preview
    const preview = await previewFolder(workDir, {
      mode: 'by_category',
      rules: DEFAULT_RULES,
      applyCustomRulesFirst: true,
      skipHiddenAndTemp: true
    });

    assert.equal(preview.summary.totalFiles, 7);
    assert.equal(preview.summary.toMove, 5);
    assert.equal(preview.summary.toSkip, 2);

    const byName = new Map(preview.items.map((i) => [i.fileName, i]));
    assert.equal(byName.get('Screenshot_2026.png').relativeDest, path.join('Images', 'Screenshots', 'Screenshot_2026.png'));
    assert.match(byName.get('March_Invoice_2026.pdf').relativeDest, /^Finance[\\/]\d{4}[\\/]March_Invoice_2026\.pdf$/);
    assert.equal(byName.get('vacation.jpg').relativeDest, path.join('Images', 'vacation (1).jpg'));
    assert.equal(byName.get('vacation.jpg').conflictRenamed, true);
    assert.equal(byName.get('app.js').relativeDest, path.join('Code', 'app.js'));
    assert.equal(byName.get('movie.mp4').relativeDest, path.join('Videos', 'movie.mp4'));
    assert.equal(byName.get('partial.crdownload').status, 'skip');
    assert.equal(byName.get('desktop.ini').status, 'skip');

    // Ensure dry-run did not move any files
    assert.equal(fs.existsSync(path.join(workDir, 'app.js')), true);

    // 2. Execute plan
    const execResult = await executePlan(workDir, preview.items, historyStore, 'manual');
    assert.equal(execResult.movedCount, 5);
    assert.equal(execResult.errorCount, 0);
    assert.ok(execResult.batch && execResult.batch.id);

    assert.equal(fs.existsSync(path.join(workDir, 'app.js')), false);
    assert.equal(fs.existsSync(path.join(workDir, 'Code', 'app.js')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'Images', 'vacation.jpg')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'Images', 'vacation (1).jpg')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'Images', 'Screenshots', 'Screenshot_2026.png')), true);

    // 3. Undo batch
    const undoResult = await undoBatch(execResult.batch.id, historyStore);
    assert.equal(undoResult.restoredCount, 5);
    assert.equal(undoResult.errorCount, 0);

    // Original files are back
    assert.equal(fs.existsSync(path.join(workDir, 'app.js')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'vacation.jpg')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'Screenshot_2026.png')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'March_Invoice_2026.pdf')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'movie.mp4')), true);

    // Newly created empty folders were cleaned up, while pre-existing non-empty Images folder remains
    assert.equal(fs.existsSync(path.join(workDir, 'Code')), false);
    assert.equal(fs.existsSync(path.join(workDir, 'Videos')), false);
    assert.equal(fs.existsSync(path.join(workDir, 'Images', 'vacation.jpg')), true);
  } finally {
    await fsp.rm(workDir, { recursive: true, force: true });
    await fsp.rm(dataDir, { recursive: true, force: true });
  }
});

test('Custom per-category destinations and base output folder with safe undo', async () => {
  const workDir = await makeTempDir('foldora-src-');
  const picturesDir = await makeTempDir('foldora-pictures-');
  const videosDir = await makeTempDir('foldora-videos-');
  const baseOutDir = await makeTempDir('foldora-out-');
  const dataDir = await makeTempDir('foldora-data2-');
  const historyStore = new HistoryStore(dataDir);

  try {
    await fsp.writeFile(path.join(workDir, 'photo.png'), 'png');
    await fsp.writeFile(path.join(workDir, 'clip.mp4'), 'mp4');
    await fsp.writeFile(path.join(workDir, 'notes.txt'), 'txt');

    const preview = await previewFolder(workDir, {
      mode: 'by_category',
      rules: [],
      outputFolder: baseOutDir,
      categoryDestinations: {
        Images: picturesDir,
        Videos: videosDir
      },
      applyCustomRulesFirst: false,
      skipHiddenAndTemp: true
    });

    assert.equal(preview.summary.toMove, 3);
    const byName = new Map(preview.items.map((i) => [i.fileName, i]));
    assert.equal(byName.get('photo.png').destinationPath, path.join(picturesDir, 'photo.png'));
    assert.equal(byName.get('clip.mp4').destinationPath, path.join(videosDir, 'clip.mp4'));
    assert.equal(byName.get('notes.txt').destinationPath, path.join(baseOutDir, 'Documents', 'notes.txt'));

    const execResult = await executePlan(workDir, preview.items, historyStore, 'manual');
    assert.equal(execResult.movedCount, 3);
    assert.equal(fs.existsSync(path.join(picturesDir, 'photo.png')), true);
    assert.equal(fs.existsSync(path.join(videosDir, 'clip.mp4')), true);
    assert.equal(fs.existsSync(path.join(baseOutDir, 'Documents', 'notes.txt')), true);

    const undoResult = await undoBatch(execResult.batch.id, historyStore);
    assert.equal(undoResult.restoredCount, 3);
    assert.equal(fs.existsSync(path.join(workDir, 'photo.png')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'clip.mp4')), true);
    assert.equal(fs.existsSync(path.join(workDir, 'notes.txt')), true);

    // Pre-existing user destination folders must remain intact after undo
    assert.equal(fs.existsSync(picturesDir), true);
    assert.equal(fs.existsSync(videosDir), true);
    // Newly created Documents subfolder inside baseOutDir was cleaned up
    assert.equal(fs.existsSync(path.join(baseOutDir, 'Documents')), false);
  } finally {
    await fsp.rm(workDir, { recursive: true, force: true });
    await fsp.rm(picturesDir, { recursive: true, force: true });
    await fsp.rm(videosDir, { recursive: true, force: true });
    await fsp.rm(baseOutDir, { recursive: true, force: true });
    await fsp.rm(dataDir, { recursive: true, force: true });
  }
});

test('Custom folder groups: Spreadsheets as subfolder inside Documents + keyword group', async () => {
  const workDir = await makeTempDir('foldora-grp-src-');
  const docsDir = await makeTempDir('foldora-grp-docs-');
  const dataDir = await makeTempDir('foldora-grp-data-');
  const historyStore = new HistoryStore(dataDir);

  try {
    await fsp.writeFile(path.join(workDir, 'Q1_budget.xlsx'), 'xlsx');
    await fsp.writeFile(path.join(workDir, 'homework_chapter2.pdf'), 'pdf');
    await fsp.writeFile(path.join(workDir, 'contract.pdf'), 'pdf');

    const folderGroups = [
      {
        id: 'custom-school',
        name: 'School Work',
        builtIn: false,
        enabled: true,
        extensions: ['pdf', 'docx'],
        keywords: ['homework', 'assignment'],
        destinationPath: docsDir,
        createSubfolder: true
      },
      {
        id: 'cat-spreadsheets',
        name: 'Spreadsheets',
        builtIn: true,
        enabled: true,
        extensions: ['xlsx', 'xls', 'csv'],
        keywords: [],
        destinationPath: docsDir,
        createSubfolder: true
      },
      {
        id: 'cat-documents',
        name: 'Documents',
        builtIn: true,
        enabled: true,
        extensions: ['pdf', 'docx', 'txt'],
        keywords: [],
        destinationPath: docsDir,
        createSubfolder: false
      }
    ];

    const preview = await previewFolder(workDir, {
      mode: 'by_category',
      rules: [],
      folderGroups,
      applyCustomRulesFirst: false,
      skipHiddenAndTemp: true
    });

    assert.equal(preview.summary.toMove, 3);
    const byName = new Map(preview.items.map((i) => [i.fileName, i]));
    assert.equal(byName.get('Q1_budget.xlsx').destinationPath, path.join(docsDir, 'Spreadsheets', 'Q1_budget.xlsx'));
    assert.equal(byName.get('homework_chapter2.pdf').destinationPath, path.join(docsDir, 'School Work', 'homework_chapter2.pdf'));
    assert.equal(byName.get('contract.pdf').destinationPath, path.join(docsDir, 'contract.pdf'));

    const execResult = await executePlan(workDir, preview.items, historyStore, 'manual');
    assert.equal(execResult.movedCount, 3);
    assert.equal(fs.existsSync(path.join(docsDir, 'Spreadsheets', 'Q1_budget.xlsx')), true);
    assert.equal(fs.existsSync(path.join(docsDir, 'School Work', 'homework_chapter2.pdf')), true);
    assert.equal(fs.existsSync(path.join(docsDir, 'contract.pdf')), true);

    const undoResult = await undoBatch(execResult.batch.id, historyStore);
    assert.equal(undoResult.restoredCount, 3);
    assert.equal(fs.existsSync(path.join(docsDir, 'Spreadsheets')), false);
    assert.equal(fs.existsSync(path.join(docsDir, 'School Work')), false);
    assert.equal(fs.existsSync(docsDir), true);
  } finally {
    await fsp.rm(workDir, { recursive: true, force: true });
    await fsp.rm(docsDir, { recursive: true, force: true });
    await fsp.rm(dataDir, { recursive: true, force: true });
  }
});
