# Foldora — Smart Desktop File Organizer

Foldora is a free, local, all-in-one desktop file organizer for Windows inspired by paid utilities like **File Juggler**, **Hazel**, and **VaultSort**.

## Features
- **One-Click Smart Sort**: Organize any folder by **Smart Categories** (Images, Videos, Audio, Documents, Spreadsheets, Presentations, Archives, Installers, Code, Design, Fonts, Ebooks), **Date (Year/Month)**, **File Extension**, **File Size**, or **Custom Rules Only**.
- **Safe Dry-Run Preview**: Inspect every planned move, filter/search files, and check/uncheck individual files before moving anything. Automatically avoids overwriting files with safe collision renaming (`file (1).ext`).
- **Custom IF-THEN Rules**: Build Hazel / File Juggler style automation rules based on extension, filename (contains/starts with/ends with/regex), file size, or age, with dynamic path tokens like `{year}`, `{month}`, `{day}`, `{ext}`, and `{category}`.
- **Real-Time Auto-Watch**: Monitor folders (such as `Downloads` or `Desktop`) in the background and automatically sort newly arriving files once downloads finish (skips `.crdownload`, `.part`, `.tmp`, and system files).
- **One-Click Undo & History**: Every manual and auto-watch batch is logged so you can restore files back to their original locations and clean up empty folders in one click.

## Running Foldora

```powershell
cd C:\Users\MyPC\.gemini\antigravity\scratch\foldora
npm start
```

## Running Tests

```powershell
npm test
```
