import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test, expect, _electron as electron } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';

async function launchFoldora(userDataDir: string) {
  const electronApp = await electron.launch({
    args: [path.resolve(__dirname, '../..')],
    env: {
      ...process.env,
      FOLDORA_USER_DATA_DIR: userDataDir,
    },
  });
  const page = await electronApp.firstWindow();
  await page.waitForLoadState('domcontentloaded');
  return { electronApp, page };
}

test.describe('Foldora UI/UX Overhaul — Electron E2E', () => {
  let electronApp: ElectronApplication;
  let page: Page;
  let tempDataDir: string;
  let tempWorkDir: string;
  const pageErrors: string[] = [];

  test.beforeEach(async () => {
    pageErrors.length = 0;
    tempDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'foldora-e2e-data-'));
    tempWorkDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'foldora-e2e-work-'));

    await fsp.writeFile(path.join(tempWorkDir, 'Screenshot_2026.png'), 'png-bytes');
    await fsp.writeFile(path.join(tempWorkDir, 'March_Invoice_2026.pdf'), 'pdf-bytes');
    await fsp.writeFile(path.join(tempWorkDir, 'vacation.jpg'), 'jpg-bytes');
    await fsp.writeFile(path.join(tempWorkDir, 'app.js'), 'export const x = 1;');
    await fsp.writeFile(path.join(tempWorkDir, 'temp.crdownload'), 'partial');

    const launched = await launchFoldora(tempDataDir);
    electronApp = launched.electronApp;
    page = launched.page;
    page.on('pageerror', (err) => pageErrors.push(err.message));
  });

  test.afterEach(async () => {
    if (electronApp) {
      await electronApp.close();
    }
    await fsp.rm(tempDataDir, { recursive: true, force: true });
    await fsp.rm(tempWorkDir, { recursive: true, force: true });
  });

  test('navigates all views, toggles theme, and renders cleanly with zero runtime errors', async () => {
    await expect(page.getByRole('heading', { name: 'Organize Folder' })).toBeVisible();

    // Toggle Dark mode and verify html.dark + data-theme
    await page.getByTestId('btn-theme-toggle').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Navigate through every view
    await page.getByTestId('nav-destinations').click();
    await expect(
      page.getByRole('heading', { name: 'Destinations & Folder Groups' })
    ).toBeVisible();

    await page.getByTestId('nav-rules').click();
    await expect(page.getByRole('heading', { name: 'Custom Rules' })).toBeVisible();
    await expect(page.getByText('Screenshots → Images/Screenshots')).toBeVisible();

    await page.getByTestId('nav-watcher').click();
    await expect(page.getByRole('heading', { name: 'Auto-Watch' })).toBeVisible();

    await page.getByTestId('nav-history').click();
    await expect(page.getByRole('heading', { name: 'Undo & History' })).toBeVisible();

    // Switch back to Light mode
    await page.getByTestId('btn-theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    expect(pageErrors).toEqual([]);
  });

  test('dry-run preview, search filter, organize files, and one-click undo restore on disk', async () => {
    // Load our temp work folder via the test hook
    await page.evaluate(async (dir) => {
      const win = window as unknown as {
        __foldoraSelectFolder?: (p: string) => Promise<void>;
      };
      await win.__foldoraSelectFolder?.(dir);
    }, tempWorkDir);

    // Dry-run preview strip should appear with 5 files (4 moves, 1 skipped)
    await expect(page.getByTestId('preview-stats')).toBeVisible();
    await expect(page.getByTestId('preview-tbody')).toContainText('Screenshot_2026.png');
    await expect(page.getByTestId('preview-tbody')).toContainText('March_Invoice_2026.pdf');
    await expect(page.getByTestId('preview-tbody')).toContainText('app.js');
    await expect(page.getByTestId('btn-run-organize')).toContainText('Organize Selected (4)');

    // Filter preview by filename
    await page.getByTestId('preview-search').fill('Invoice');
    await expect(page.getByTestId('preview-tbody')).toContainText('March_Invoice_2026.pdf');
    await expect(page.getByTestId('preview-tbody')).not.toContainText('app.js');
    await page.getByTestId('preview-search').fill('');

    // Execute organize
    await page.getByTestId('btn-run-organize').click();

    // Wait for files to move on disk
    await expect
      .poll(() => fs.existsSync(path.join(tempWorkDir, 'Code', 'app.js')))
      .toBe(true);
    expect(fs.existsSync(path.join(tempWorkDir, 'Images', 'vacation.jpg'))).toBe(true);
    expect(
      fs.existsSync(path.join(tempWorkDir, 'Images', 'Screenshots', 'Screenshot_2026.png'))
    ).toBe(true);
    expect(fs.existsSync(path.join(tempWorkDir, 'temp.crdownload'))).toBe(true);

    // Navigate to Undo & History, expand details, and undo batch
    await page.getByTestId('nav-history').click();
    await expect(page.getByTestId('nav-count-history')).toHaveText('1');

    const detailsBtn = page.getByRole('button', { name: 'Details' }).first();
    await detailsBtn.click();
    await expect(page.getByTestId('history-list')).toContainText('app.js');

    const undoBtn = page.getByRole('button', { name: 'Undo Batch' }).first();
    await undoBtn.click();

    // Verify original files are restored on disk
    await expect
      .poll(() => fs.existsSync(path.join(tempWorkDir, 'app.js')))
      .toBe(true);
    expect(fs.existsSync(path.join(tempWorkDir, 'vacation.jpg'))).toBe(true);
    expect(fs.existsSync(path.join(tempWorkDir, 'Screenshot_2026.png'))).toBe(true);
    await expect(page.getByRole('button', { name: 'Restored' }).first()).toBeDisabled();

    expect(pageErrors).toEqual([]);
  });

  test('creates and deletes a custom Folder Group and Custom Rule via shadcn Dialogs', async () => {
    // 1. Folder Group Modal
    await page.getByTestId('nav-destinations').click();
    await page.getByTestId('btn-new-group').click();
    await expect(page.getByTestId('group-modal')).toBeVisible();

    await page.getByTestId('group-name-input').fill('3D Models');
    await page.getByTestId('group-exts-input').fill('stl, obj, glb');
    await expect(page.getByTestId('group-dest-preview')).toContainText('3D Models');

    await page.getByTestId('btn-save-group').click();
    await expect(page.getByTestId('group-modal')).toBeHidden();
    await expect(page.getByTestId('destinations-tbody')).toContainText('3D Models');

    // Delete the custom group
    await page.getByRole('button', { name: 'Delete 3D Models' }).click();
    await expect(page.getByTestId('destinations-tbody')).not.toContainText('3D Models');

    // 2. Custom Rule Modal
    await page.getByTestId('nav-rules').click();
    await page.getByTestId('btn-new-rule').click();
    await expect(page.getByTestId('rule-modal')).toBeVisible();

    await page.getByTestId('rule-name-input').fill('Contracts to Legal');
    await page.getByTestId('cond-value-0').fill('contract');
    await page.getByTestId('rule-action-target').fill('Legal/{year}');
    await page.getByTestId('btn-save-rule').click();

    await expect(page.getByTestId('rule-modal')).toBeHidden();
    await expect(page.getByTestId('rules-list')).toContainText('Contracts to Legal');

    // Delete the custom rule
    await page.getByRole('button', { name: 'Delete Contracts to Legal' }).click();
    await expect(page.getByTestId('rules-list')).not.toContainText('Contracts to Legal');

    expect(pageErrors).toEqual([]);
  });
});
