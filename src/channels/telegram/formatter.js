/**
 * Escapes special characters for Telegram MarkdownV2 format.
 * Required characters to escape: _ * [ ] ( ) ~ ` > # + - = | { } . !
 *
 * @param {string} text
 * @returns {string}
 */
function escapeMd(text) {
  return text.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&');
}

/**
 * Converts a plain markdown response from the LLM into Telegram MarkdownV2.
 * Handles bold, italic, inline code, code blocks, and escapes the rest.
 *
 * @param {string} text - Raw LLM response text.
 * @returns {string} Telegram MarkdownV2 formatted string.
 */
export function formatForTelegram(text) {
  if (!text) return '';

  // Preserve code blocks (``` ... ```) — don't escape their contents
  const codeBlockPattern = /```(\w*)\n?([\s\S]*?)```/g;
  const inlineCodePattern = /`([^`]+)`/g;

  // Extract and replace code blocks with placeholders
  const codeBlocks = [];
  let result = text.replace(codeBlockPattern, (_, lang, code) => {
    codeBlocks.push(`\`\`\`${lang || ''}\n${code.trim()}\n\`\`\``);
    return `__CODEBLOCK_${codeBlocks.length - 1}__`;
  });

  const inlineCodes = [];
  result = result.replace(inlineCodePattern, (_, code) => {
    inlineCodes.push(`\`${code}\``);
    return `__INLINECODE_${inlineCodes.length - 1}__`;
  });

  // Escape everything else
  result = escapeMd(result);

  // Restore bold (**text** → *text* in MarkdownV2)
  result = result.replace(/\\\*\\\*(.+?)\\\*\\\*/g, '*$1*');

  // Restore inline codes
  result = result.replace(/__INLINECODE_(\d+)__/g, (_, i) => inlineCodes[parseInt(i)]);

  // Restore code blocks
  result = result.replace(/__CODEBLOCK_(\d+)__/g, (_, i) => codeBlocks[parseInt(i)]);

  return result;
}
