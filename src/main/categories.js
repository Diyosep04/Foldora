const CATEGORY_MAP = {
  Images: [
    'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'tiff', 'tif',
    'heic', 'heif', 'avif', 'raw', 'cr2', 'nef', 'arw', 'dng', 'psd'
  ],
  Videos: [
    'mp4', 'mkv', 'mov', 'avi', 'wmv', 'flv', 'webm', 'm4v', 'mpeg', 'mpg', '3gp', 'ts'
  ],
  Audio: [
    'mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma', 'opus', 'aiff', 'mid', 'midi'
  ],
  Documents: [
    'pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'md', 'markdown', 'pages', 'tex', 'wpd'
  ],
  Spreadsheets: [
    'xls', 'xlsx', 'csv', 'tsv', 'ods', 'numbers'
  ],
  Presentations: [
    'ppt', 'pptx', 'key', 'odp'
  ],
  Archives: [
    'zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz', 'iso', 'cab', 'zst'
  ],
  Installers: [
    'exe', 'msi', 'msix', 'appx', 'dmg', 'pkg', 'deb', 'rpm', 'bat', 'cmd'
  ],
  Code: [
    'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'java', 'c', 'cpp', 'h', 'hpp',
    'cs', 'go', 'rs', 'rb', 'php', 'html', 'htm', 'css', 'scss', 'less', 'json',
    'xml', 'yaml', 'yml', 'toml', 'sql', 'sh', 'ps1', 'vue', 'svelte', 'dart', 'kt', 'swift'
  ],
  Design: [
    'fig', 'sketch', 'ai', 'eps', 'xd', 'indd', 'blend', 'obj', 'fbx', 'stl', 'glb', 'gltf'
  ],
  Fonts: [
    'ttf', 'otf', 'woff', 'woff2', 'eot'
  ],
  Ebooks: [
    'epub', 'mobi', 'azw', 'azw3', 'fb2', 'cbz', 'cbr'
  ]
};

const EXT_TO_CATEGORY = new Map();
for (const [category, extensions] of Object.entries(CATEGORY_MAP)) {
  for (const ext of extensions) {
    EXT_TO_CATEGORY.set(ext.toLowerCase(), category);
  }
}

const TEMP_OR_SYSTEM_EXTENSIONS = new Set([
  'crdownload', 'part', 'tmp', 'temp', 'download', 'opdownload', 'partial', 'lnk'
]);

const SYSTEM_FILENAMES = new Set([
  'desktop.ini', 'thumbs.db', '.ds_store', 'ntuser.dat'
]);

const MONTH_NAMES = [
  '01-Jan', '02-Feb', '03-Mar', '04-Apr', '05-May', '06-Jun',
  '07-Jul', '08-Aug', '09-Sep', '10-Oct', '11-Nov', '12-Dec'
];

function normalizeExt(ext) {
  if (!ext) return '';
  return ext.replace(/^\./, '').toLowerCase().trim();
}

function getCategoryForExtension(ext) {
  const clean = normalizeExt(ext);
  if (!clean) return 'Other';
  return EXT_TO_CATEGORY.get(clean) || 'Other';
}

function getSizeBucket(sizeBytes) {
  const mb = sizeBytes / (1024 * 1024);
  if (mb < 1) return 'Small (Under 1 MB)';
  if (mb < 25) return 'Medium (1 - 25 MB)';
  if (mb < 250) return 'Large (25 - 250 MB)';
  return 'Huge (Over 250 MB)';
}

function getDateFolder(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  const year = String(d.getFullYear());
  const month = MONTH_NAMES[d.getMonth()] || '01-Jan';
  return `${year}/${month}`;
}

function isIgnoredSystemOrTempFile(fileName, ext) {
  const lowerName = (fileName || '').toLowerCase();
  if (SYSTEM_FILENAMES.has(lowerName)) return true;
  if (lowerName.startsWith('~$')) return true;
  const cleanExt = normalizeExt(ext);
  if (TEMP_OR_SYSTEM_EXTENSIONS.has(cleanExt)) return true;
  return false;
}

function buildDefaultFolderGroups(legacyDestinations = {}) {
  const groups = Object.entries(CATEGORY_MAP).map(([name, extensions]) => {
    const legacyDest = legacyDestinations && legacyDestinations[name] ? String(legacyDestinations[name]).trim() : '';
    return {
      id: `cat-${name.toLowerCase()}`,
      name,
      builtIn: true,
      enabled: true,
      extensions: [...extensions],
      keywords: [],
      destinationPath: legacyDest,
      createSubfolder: false
    };
  });

  const legacyOther = legacyDestinations && legacyDestinations.Other ? String(legacyDestinations.Other).trim() : '';
  groups.push({
    id: 'cat-other',
    name: 'Other',
    builtIn: true,
    enabled: true,
    extensions: [],
    keywords: [],
    destinationPath: legacyOther,
    createSubfolder: false
  });

  return groups;
}

module.exports = {
  CATEGORY_MAP,
  normalizeExt,
  getCategoryForExtension,
  getSizeBucket,
  getDateFolder,
  isIgnoredSystemOrTempFile,
  buildDefaultFolderGroups
};
