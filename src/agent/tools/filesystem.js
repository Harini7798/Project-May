import fs from 'fs/promises';
import path from 'path';

// ── Protected system paths ─────────────────────────────────────────────────────
const PROTECTED = [
  'C:\\Windows\\System32',
  'C:\\Windows\\SysWOW64',
  'C:\\Windows\\WinSxS',
  'C:\\Program Files\\WindowsApps',
  'C:\\Windows\\Boot',
];

function isProtected(fullPath) {
  const norm = path.normalize(fullPath).toLowerCase();
  return PROTECTED.some(p => norm.startsWith(p.toLowerCase()));
}

/**
 * Resolves user-provided path to an absolute path.
 * - Absolute paths are used as-is (normalised).
 * - Relative paths are resolved from the user's home directory.
 */
function resolvePath(inputPath) {
  if (path.isAbsolute(inputPath)) return path.normalize(inputPath);
  const home = process.env.USERPROFILE ?? process.env.HOME ?? 'C:\\Users';
  return path.resolve(home, inputPath);
}

// ── File operations ───────────────────────────────────────────────────────────

export async function readFile(filePath) {
  const full = resolvePath(filePath);
  if (isProtected(full)) throw new Error(`🛡️ System path protected: ${full}`);
  const stat = await fs.stat(full);
  if (stat.size > 5 * 1024 * 1024) {
    return `⚠️ File is ${(stat.size / 1_048_576).toFixed(1)} MB — too large to read as text. Use ingest to add it to the knowledge base instead.`;
  }
  return fs.readFile(full, 'utf-8');
}

export async function writeFile(filePath, content) {
  const full = resolvePath(filePath);
  if (isProtected(full)) throw new Error(`🛡️ System path protected: ${full}`);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, content, 'utf-8');
}

export async function listDir(dirPath = process.env.USERPROFILE ?? 'C:\\Users') {
  const full = resolvePath(dirPath);
  if (isProtected(full)) throw new Error(`🛡️ System path protected: ${full}`);
  const entries = await fs.readdir(full, { withFileTypes: true });
  return entries.map(e => (e.isDirectory() ? `📁 ${e.name}/` : `📄 ${e.name}`));
}

export async function moveFile(srcPath, destPath) {
  const src  = resolvePath(srcPath);
  const dest = resolvePath(destPath);
  if (isProtected(src) || isProtected(dest)) throw new Error('🛡️ System path protected');
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.rename(src, dest);
  return `✅ Moved:\n  From: ${src}\n  To:   ${dest}`;
}

export async function copyFile(srcPath, destPath) {
  const src  = resolvePath(srcPath);
  const dest = resolvePath(destPath);
  if (isProtected(src) || isProtected(dest)) throw new Error('🛡️ System path protected');
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
  return `✅ Copied:\n  From: ${src}\n  To:   ${dest}`;
}

export async function deleteFile(filePath) {
  const full = resolvePath(filePath);
  if (isProtected(full)) throw new Error(`🛡️ System path protected: ${full}`);
  const stat = await fs.stat(full);
  if (stat.isDirectory()) {
    await fs.rm(full, { recursive: true });
    return `⚠️ Deleted directory and all contents: ${full}`;
  }
  await fs.unlink(full);
  return `🗑️ Deleted: ${full}`;
}

export async function getFileInfo(filePath) {
  const full = resolvePath(filePath);
  const stat = await fs.stat(full);
  return [
    `Path:     ${full}`,
    `Type:     ${stat.isDirectory() ? 'Directory' : 'File'}`,
    `Size:     ${(stat.size / 1024).toFixed(1)} KB`,
    `Created:  ${stat.birthtime.toLocaleString()}`,
    `Modified: ${stat.mtime.toLocaleString()}`,
  ].join('\n');
}
