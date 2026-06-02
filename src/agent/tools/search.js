import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Searches for files matching a pattern (uses PowerShell Get-ChildItem -Recurse).
 *
 * @param {string} query    - Filename pattern, e.g. "*.pdf", "report*", "budget.xlsx"
 * @param {string} [root]   - Starting directory. Defaults to user's home folder.
 * @returns {Promise<string>} Newline-separated list of matching paths.
 */
export async function searchFiles(query, root) {
  const searchRoot = root ?? process.env.USERPROFILE ?? 'C:\\Users';

  const cmd = `Get-ChildItem -Path "${searchRoot}" -Recurse -Filter "${query}" -ErrorAction SilentlyContinue | Select-Object -First 30 | ForEach-Object { $_.FullName }`;

  try {
    const { stdout } = await execAsync(cmd, {
      shell: 'powershell.exe',
      timeout: 45_000,
      maxBuffer: 1024 * 512,
    });

    const results = stdout.trim().split('\n').map(l => l.trim()).filter(Boolean);
    if (results.length === 0) {
      return `No files found matching "${query}" under ${searchRoot}`;
    }
    return `Found ${results.length} file(s) matching "${query}":\n${results.join('\n')}`;
  } catch (err) {
    return `Search error: ${err.message}`;
  }
}
