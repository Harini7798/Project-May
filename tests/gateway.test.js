import request from 'supertest';

// Basic gateway smoke test — imports server but does NOT start it
// (server auto-starts via start(), so we test the module shape only)
describe('Gateway', () => {
  test('health route module exists', async () => {
    const { default: router } = await import('../src/gateway/routes/health.js');
    expect(typeof router).toBe('function'); // Express router is a function
  });

  test('chat route module exists', async () => {
    const { default: router } = await import('../src/gateway/routes/chat.js');
    expect(typeof router).toBe('function');
  });

  test('ingest route module exists', async () => {
    const { default: router } = await import('../src/gateway/routes/ingest.js');
    expect(typeof router).toBe('function');
  });
});
