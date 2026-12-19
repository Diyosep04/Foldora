# Foldora — Smart Desktop File Organizer

Foldora is a free, local, all-in-one desktop file organizer for Windows inspired by paid utilities like **File Juggler**, **Hazel**, and **VaultSort**.

## Download for Windows (Installer `.exe`)

Download the latest Windows installer directly in Chrome or Edge:

- **[Download Foldora-Setup-1.0.0.exe](https://github.com/Diyosep04/Foldora/releases/latest)**

Run the downloaded `.exe` to install Foldora with Desktop and Start Menu shortcuts. *(If Windows SmartScreen shows an "Unknown publisher" notice because this is a free open-source build without a paid code-signing certificate, click **More info → Run anyway**.)*

## Features
- **One-Click Smart Sort**: Organize any folder by **Smart Categories** (Images, Videos, Audio, Documents, Spreadsheets, Presentations, Archives, Installers, Code, Design, Fonts, Ebooks), **Date (Year/Month)**, **File Extension**, **File Size**, or **Custom Rules Only**.
- **Category Destinations**: Route specific file types to any folder on your PC (e.g., `Images` → `Pictures`, `Videos` → `Videos`, `Audio` → `Music`, `Documents` → `Documents`) with a one-click Windows Folders preset, plus an optional global Base Output Folder.
- **Safe Dry-Run Preview**: Inspect every planned move, filter/search files, and check/uncheck individual files before moving anything. Automatically avoids overwriting files with safe collision renaming (`file (1).ext`).
- **Custom IF-THEN Rules**: Build Hazel / File Juggler style automation rules based on extension, filename (contains/starts with/ends with/regex), file size, or age, with dynamic path tokens like `{year}`, `{month}`, `{day}`, `{ext}`, and `{category}`.
- **Real-Time Auto-Watch**: Monitor folders (such as `Downloads` or `Desktop`) in the background and automatically sort newly arriving files once downloads finish (skips `.crdownload`, `.part`, `.tmp`, and system files).
- **One-Click Undo & History**: Every manual and auto-watch batch is logged so you can restore files back to their original locations and clean up empty folders in one click.

## Running in Development

```powershell
npm install
npm start
```

## Building the Windows Installer (`.exe`)

```powershell
npm run build
```

This generates `dist/Foldora-Setup-1.0.0.exe` (Windows NSIS installer with Desktop & Start Menu shortcuts).

## Running Tests

```powershell
npm test
```
