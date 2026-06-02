import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Returns a summary of the host PC's current system state:
 * CPU usage, RAM, disk space, uptime, and process count.
 *
 * @returns {Promise<string>} Human-readable system info.
 */
export async function getSystemInfo() {
  const cmd = `
$os      = Get-CimInstance Win32_OperatingSystem
$cpu     = (Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average
$totalGB = [math]::Round($os.TotalVisibleMemorySize / 1MB, 1)
$freeGB  = [math]::Round($os.FreePhysicalMemory / 1MB, 1)
$usedGB  = $totalGB - $freeGB
$disk    = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
$dTotal  = [math]::Round($disk.Size / 1GB, 1)
$dFree   = [math]::Round($disk.FreeSpace / 1GB, 1)
$uptime  = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalHours, 1)
$procs   = (Get-Process).Count

"CPU:     $cpu%"
"RAM:     $usedGB / $totalGB GB used ($freeGB GB free)"
"Disk C:  $([math]::Round($dTotal - $dFree,1)) / $dTotal GB used ($dFree GB free)"
"Uptime:  $uptime hours"
"Processes running: $procs"
"OS: $($os.Caption) $($os.Version)"
`.trim();

  try {
    const { stdout } = await execAsync(cmd, {
      shell: 'powershell.exe',
      timeout: 15_000,
    });
    return stdout.trim();
  } catch (err) {
    return `System info error: ${err.message}`;
  }
}
