# Foldora — Free Windows Folder Organizer

Foldora is a free, local desktop app for Windows that organizes any folder in one click — no subscription, no cloud uploads, and no terminal required.

## Download & Install (Windows)

**No cloning or commands needed.** Just download the installer in Chrome or Edge and double-click it:

- **[Download Foldora-Setup-1.0.0.exe](https://github.com/Diyosep04/Foldora/releases/latest/download/Foldora-Setup-1.0.0.exe)** (Windows 10/11 64-bit installer with Desktop & Start Menu shortcuts)
- Or browse **[Latest Release](https://github.com/Diyosep04/Foldora/releases/latest)**

> **Note:** Because Foldora is a free open-source build without a paid code-signing certificate, Windows SmartScreen may display an "Unknown publisher" notice. Click **More info → Run anyway** to run the installer.

## Features
- **One-Click Smart Sort & Dry-Run Preview**: Preview every move before touching a file, filter/search the list, and avoid overwrites with automatic collision renaming (`file (1).ext`).
- **Custom Folder Groups & Subfolder Routing**: Define your own folder names, file extensions, and filename keywords, and route them to any folder on your PC (e.g., `Images` → `Pictures`, `Videos` → `Videos`, `Spreadsheets` → `Documents\Spreadsheets`).
- **Custom IF-THEN Rules**: Match files by extension, name/regex, size, or age with dynamic tokens (`{year}`, `{month}`, `{day}`, `{ext}`, `{category}`).
- **Real-Time Auto-Watch**: Automatically organize newly downloaded files in the background once downloads finish writing.
- **One-Click Undo & History**: Reverse any manual or auto-watch batch and restore files to their original paths.

---

<details>
<summary>For Developers (Run or Build from Source)</summary>

```powershell
npm install
npm start       # Launch app in development
npm test        # Run automated tests
npm run build   # Build dist/Foldora-Setup-1.0.0.exe
```

</details>
