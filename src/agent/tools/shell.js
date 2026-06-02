import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// ── Deny-list: catastrophic / irreversible system-level commands ──────────────
const DENY_PATTERNS = [
  /format[\s-]+volume/i,
  /format\s+c:/i,
  /remove-item\s+c:\\/i,
  /rm\s+-rf\s+\//i,
  /rd\s+\/s\s+\/q\s+c:\\/i,
  /del\s+\/f.*c:\\/i,
  /clear-disk/i,
  /initialize-disk/i,
  /stop-computer/i,
  /restart-computer/i,
];

function isDangerous(cmd) {
  return DENY_PATTERNS.some(pattern => pattern.test(cmd));
}

/**
 * Runs any PowerShell command on the host PC.
 * Blocks a short deny-list of catastrophic/irreversible operations.
 *
 * @param {string} command - PowerShell command or script snippet.
 * @param {string[]} [args=[]] - Extra args appended to the command string.
 * @returns {Promise<string>} Combined stdout + stderr output.
 */
export async function runCommand(command, args = []) {
  const fullCmd = args.length > 0 ? `${command} ${args.join(' ')}` : command;

  if (isDangerous(fullCmd)) {
    return `⛔ Refused: "${fullCmd.slice(0, 80)}" matches a dangerous operation deny-list.`;
  }

  try {
    const { stdout, stderr } = await execAsync(fullCmd, {
      shell: 'powershell.exe',
      timeout: 30_000,
      maxBuffer: 1024 * 512,    // 512 KB output cap
    });

    const output = [stdout, stderr].filter(s => s && s.trim()).join('\n').trim();
    return output || '(command completed with no output)';
  } catch (err) {
    // Return error as text so the agent can reason about it
    return `Error running command: ${err.message}`;
  }
}
