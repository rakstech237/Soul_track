import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { loadConfig, normalizeE164 } from '../src/config.js';
import { createBotHttpServer } from '../src/httpServer.js';
import { createMessageStore } from '../src/messageStore.js';
import { buildFollowUpMessage, buildWelcomeMessage, isStopMessage } from '../src/messages.js';

let temporaryDirectory;
let store;
let server;
let baseUrl;
const sentMessages = [];
const secret = 'integration-test-secret-for-whatsapp-bot';

before(async () => {
  temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'soultrack-whatsapp-'));
  store = createMessageStore(path.join(temporaryDirectory, 'message-state.json'));
  const config = loadConfig({
    WHATSAPP_TEST_MODE: 'true',
    BOT_SHARED_SECRET: secret,
    WHATSAPP_ALLOWED_RECIPIENTS: '+237600000001',
  });
  const whatsapp = {
    isConnected: () => true,
    sendMessage: async (phone, text) => sentMessages.push({ phone, text }),
  };
  server = createBotHttpServer({
    config,
    store,
    whatsapp,
    logger: { error() {} },
    now: () => new Date('2026-01-01T12:00:00.000Z'),
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
  if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
});

test('requires test mode, a strong secret, and an allowlisted E.164 number', () => {
  assert.throws(() => loadConfig({}), /WHATSAPP_TEST_MODE=true/);
  assert.throws(() => loadConfig({
    WHATSAPP_TEST_MODE: 'true',
    BOT_SHARED_SECRET: 'short',
    WHATSAPP_ALLOWED_RECIPIENTS: '+237600000001',
  }), /32 caractères/);
  assert.equal(normalizeE164(' +237 600-000-001 '), '+237600000001');
  assert.throws(() => normalizeE164('600000001'), /format international/);
});

test('welcome message discloses automation and STOP cancels opt-in', async () => {
  const response = await fetch(`${baseUrl}/messages/welcome`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-SoulTrack-Bot-Secret': secret,
    },
    body: JSON.stringify({
      visitorId: 7,
      phone: '+237600000001',
      firstName: 'Amina',
      churchName: 'Eglise de test',
      welcomeMessage: 'Bienvenue à {eglise}, {prenom}.',
    }),
  });
  const data = await response.json();

  assert.equal(response.status, 202);
  assert.equal(data.status, 'sent');
  assert.equal(sentMessages.length, 1);
  assert.match(sentMessages[0].text, /assistant automatique/);
  assert.match(sentMessages[0].text, /Bienvenue à Eglise de test, Amina\./);
  assert.match(sentMessages[0].text, /Réponds STOP/);
  assert.equal(store.getDueFollowUps(new Date('2026-01-04T12:00:01.000Z')).length, 1);

  store.markReply('+237600000001', {
    stop: isStopMessage('STOP'),
    receivedAt: new Date('2026-01-02T12:00:00.000Z'),
  });
  assert.equal(store.isBlocked('+237600000001'), true);
  assert.equal(store.getDueFollowUps(new Date('2026-01-05T12:00:00.000Z')).length, 0);
});

test('rejects unauthorized and non-allowlisted message requests', async () => {
  const unauthorized = await fetch(`${baseUrl}/messages/welcome`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(unauthorized.status, 401);

  const notAllowlisted = await fetch(`${baseUrl}/messages/welcome`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-SoulTrack-Bot-Secret': secret,
    },
    body: JSON.stringify({
      visitorId: 8,
      phone: '+237600000002',
      firstName: 'Test',
      churchName: 'Eglise de test',
    }),
  });
  assert.equal(notAllowlisted.status, 403);
  assert.equal(sentMessages.length, 1);
});

test('follow-up text also identifies the assistant as automated', () => {
  assert.match(buildFollowUpMessage({ firstName: 'Amina', churchName: 'Eglise de test' }), /assistant automatique/);
  assert.match(buildWelcomeMessage({ firstName: 'Amina', churchName: 'Eglise de test' }), /STOP/);
});
