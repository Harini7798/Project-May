import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink } from 'fs/promises';
import path from 'path';
import os from 'os';

const execAsync = promisify(exec);

/**
 * Captures the primary screen and saves it as a PNG in the system temp directory.
 * Uses PowerShell + System.Windows.Forms (built into Windows — no extra install needed).
 *
 * @returns {Promise<string>} Path to the saved screenshot file.
 */
export async function takeScreenshot() {
  const timestamp = new Date().toISOString().replace(/[T:.]/g, '-').slice(0, 19);
  const outPath   = path.join(os.tmpdir(), `ragbot_screenshot_${timestamp}.png`);
  const scriptPath = path.join(os.tmpdir(), 'ragbot_screenshot.ps1');

  const script = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screen  = [System.Windows.Forms.Screen]::PrimaryScreen
$bitmap  = New-Object System.Drawing.Bitmap($screen.Bounds.Width, $screen.Bounds.Height)
$g       = [System.Drawing.Graphics]::FromImage($bitmap)
$g.CopyFromScreen($screen.Bounds.Location, [System.Drawing.Point]::Empty, $screen.Bounds.Size)
$bitmap.Save("${outPath.replace(/\\/g, '/')}")
$g.Dispose()
$bitmap.Dispose()
Write-Output "OK"
`.trim();

  await writeFile(scriptPath, script, 'utf-8');

  try {
    await execAsync(`powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${scriptPath}"`, {
      timeout: 20_000,
    });
    return `📸 Screenshot saved to: ${outPath}`;
  } catch (err) {
    return `Screenshot failed: ${err.message}`;
  } finally {
    unlink(scriptPath).catch(() => {});
  }
}
