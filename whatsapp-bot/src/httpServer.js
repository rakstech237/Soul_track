import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { normalizeE164 } from './config.js';
import { buildFollowUpMessage, buildWelcomeMessage, followUpDueAt } from './messages.js';

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

function hasValidSecret(providedSecret, expectedSecret) {
  if (typeof providedSecret !== 'string') return false;
  const provided = Buffer.from(providedSecret);
  const expected = Buffer.from(expectedSecret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 8 * 1024) throw new Error('Request body is too large.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
}

function validateWelcomeBody(body) {
  if (
    !body ||
    typeof body !== 'object' ||
    !Number.isInteger(body.visitorId) ||
    body.visitorId < 1 ||
    typeof body.firstName !== 'string' ||
    typeof body.churchName !== 'string' ||
    (body.welcomeMessage !== null && body.welcomeMessage !== undefined && typeof body.welcomeMessage !== 'string')
  ) {
    throw new Error('Visitor welcome request is invalid.');
  }

  return {
    visitorId: body.visitorId,
    phone: normalizeE164(body.phone),
    firstName: body.firstName.trim(),
    churchName: body.churchName.trim(),
    welcomeMessage: body.welcomeMessage || '',
  };
}

export function createBotHttpServer({ config, store, whatsapp, logger, now = () => new Date() }) {
  return createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/health') {
      return sendJson(response, 200, { status: whatsapp.isConnected() ? 'connected' : 'waiting_for_qr' });
    }

    if (request.method !== 'POST' || request.url !== '/messages/welcome') {
      return sendJson(response, 404, { error: 'Route not found' });
    }

    if (!hasValidSecret(request.headers['x-soultrack-bot-secret'], config.sharedSecret)) {
      return sendJson(response, 401, { error: 'Unauthorized' });
    }

    let visitor;
    try {
      visitor = validateWelcomeBody(await readJson(request));
    } catch (error) {
      return sendJson(response, 400, { error: error.message });
    }

    if (!config.allowedRecipients.has(visitor.phone)) {
      return sendJson(response, 403, { error: 'This prototype can message test numbers only.' });
    }
    if (store.isBlocked(visitor.phone)) {
      return sendJson(response, 403, { error: 'This number has opted out.' });
    }
    if (!whatsapp.isConnected()) {
      return sendJson(response, 503, { error: 'WhatsApp is not connected yet.' });
    }

    const existing = store.getJob(visitor.visitorId);
    if (existing) {
      if (existing.followUpStatus === 'pending' || existing.followUpStatus === 'sent') {
        return sendJson(response, 200, { status: 'sent', duplicate: true });
      }
      return sendJson(response, 409, { error: 'A message was already attempted for this visitor.' });
    }

    const welcomeText = buildWelcomeMessage(visitor);
    const followUpMessage = buildFollowUpMessage(visitor);
    const started = store.beginWelcome({ ...visitor, followUpMessage });
    if (!started.accepted) {
      return sendJson(response, 409, { error: 'A message is already pending for this visitor.' });
    }

    try {
      await whatsapp.sendMessage(visitor.phone, welcomeText);
      const sentAt = now();
      store.markWelcomeSent(visitor.visitorId, sentAt);
      return sendJson(response, 202, {
        status: 'sent',
        followUpScheduledAt: followUpDueAt(sentAt).toISOString(),
      });
    } catch (error) {
      store.markWelcomeFailed(visitor.visitorId);
      logger.error({ err: error }, 'Could not send WhatsApp welcome message');
      return sendJson(response, 502, { error: 'The WhatsApp welcome message could not be sent.' });
    }
  });
}
