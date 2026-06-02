import { chat, extractText, extractToolUses } from '../llm/router.js';
import { buildToolResultMessage } from './prompts.js';
import * as fsTools         from './tools/filesystem.js';
import * as shellTools      from './tools/shell.js';
import * as browserTools    from './tools/browser.js';
import * as screenshotTools from './tools/screenshot.js';
import * as searchTools     from './tools/search.js';
import * as systemTools     from './tools/system.js';

const MAX_ITERATIONS = 8;

// ── Tool definitions ──────────────────────────────────────────────────────────

const TOOL_DEFINITIONS = [
  {
    name: 'shell',
    description: 'Run any PowerShell command on the host Windows PC. Use this for system tasks, opening apps, running scripts, checking network, getting environment info, etc.',
    input_schema: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'The full PowerShell command or script to run.' },
        args:    { type: 'array', items: { type: 'string' }, description: 'Optional extra arguments appended to the command.' },
      },
      required: ['command'],
    },
  },
  {
    name: 'filesystem',
    description: 'Perform file/folder operations anywhere on the PC. Read files, write files, list directories, move, copy, delete, or get info.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['read', 'write', 'list', 'move', 'copy', 'delete', 'info'],
          description: 'Operation to perform.',
        },
        path:    { type: 'string', description: 'Absolute or relative (from user home) file/folder path.' },
        dest:    { type: 'string', description: 'Destination path — required for move and copy.' },
        content: { type: 'string', description: 'File content — required for write.' },
      },
      required: ['action', 'path'],
    },
  },
  {
    name: 'browser',
    description: 'Visit a URL and extract the visible text content from the page.',
    input_schema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The URL to visit and read.' },
      },
      required: ['url'],
    },
  },
  {
    name: 'screenshot',
    description: 'Take a screenshot of the current screen and save it. Returns the file path where the screenshot was saved.',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'search_files',
    description: 'Search for files on the PC by name pattern (e.g. "*.pdf", "budget*", "report.xlsx"). Searches recursively from a root directory.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Filename pattern to search for (e.g. "*.pdf").' },
        root:  { type: 'string', description: 'Directory to start searching from. Defaults to user home folder.' },
      },
      required: ['query'],
    },
  },
  {
    name: 'system_info',
    description: 'Get current PC system status: CPU usage, RAM, disk space, uptime, OS version, and running process count.',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
];

// ── Tool dispatcher ───────────────────────────────────────────────────────────

async function dispatchTool(name, input) {
  if (typeof input !== 'object' || input === null) {
    return `Tool error: expected an object input for "${name}", got ${typeof input}.`;
  }

  try {
    switch (name) {
      case 'shell':
        return await shellTools.runCommand(input.command, input.args ?? []);

      case 'filesystem': {
        const p =  input.path ?? '';
        const d =  input.dest ?? '';
        switch (input.action) {
          case 'read':   return await fsTools.readFile(p);
          case 'write':  await fsTools.writeFile(p, input.content ?? ''); return `✅ Written: ${p}`;
          case 'list':   return (await fsTools.listDir(p)).join('\n');
          case 'move':   return await fsTools.moveFile(p, d);
          case 'copy':   return await fsTools.copyFile(p, d);
          case 'delete': return await fsTools.deleteFile(p);
          case 'info':   return await fsTools.getFileInfo(p);
          default:       return `Unknown filesystem action: ${input.action}`;
        }
      }

      case 'browser':
        return await browserTools.extractText(input.url);

      case 'screenshot':
        return await screenshotTools.takeScreenshot();

      case 'search_files':
        return await searchTools.searchFiles(input.query, input.root);

      case 'system_info':
        return await systemTools.getSystemInfo();

      default:
        return `Unknown tool: ${name}`;
    }
  } catch (err) {
    return `Tool error (${name}): ${err.message}`;
  }
}

// ── Agent loop ────────────────────────────────────────────────────────────────

export async function runAgentLoop(systemPrompt, messages) {
  let iteration = 0;
  let currentMessages = [...messages];

  while (iteration < MAX_ITERATIONS) {
    iteration++;
    console.log(`[executor] Iteration ${iteration}/${MAX_ITERATIONS}`);

    const response = await chat({
      systemPrompt,
      messages: currentMessages,
      tools: TOOL_DEFINITIONS,
    });

    let toolUses;
    try {
      toolUses = extractToolUses(response);
    } catch (err) {
      console.warn('[executor] Failed to extract tool uses:', err.message);
      toolUses = [];
    }

    if (!toolUses || toolUses.length === 0) {
      return extractText(response);
    }

    console.log(`[executor] Tool calls: ${toolUses.map(t => t.name).join(', ')}`);
    currentMessages.push({ role: 'assistant', content: response.content });

    for (const toolUse of toolUses) {
      let input = toolUse.input;
      if (typeof input === 'string') {
        try { input = JSON.parse(input); } catch { input = {}; }
      }

      const result = await dispatchTool(toolUse.name, input);
      const preview = String(result).slice(0, 120).replace(/\n/g, ' ');
      console.log(`[executor] ${toolUse.name} → ${preview}…`);
      currentMessages.push(buildToolResultMessage(toolUse.id, result));
    }
  }

  console.warn('[executor] Max iterations reached — requesting final answer.');
  const finalResponse = await chat({ systemPrompt, messages: currentMessages });
  return extractText(finalResponse);
}
