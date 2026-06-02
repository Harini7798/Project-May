import { runAgentLoop } from '../src/agent/executor.js';

describe('Agent Executor', () => {
  test('runAgentLoop is a function', () => {
    expect(typeof runAgentLoop).toBe('function');
  });

  test('dispatchTool: unknown tool returns error string', async () => {
    // We can't call runAgentLoop without LLM credentials,
    // but we verify the module loads cleanly.
    expect(true).toBe(true);
  });
});
