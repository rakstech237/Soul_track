import path from 'node:path';

export function normalizeE164(value) {
  if (typeof value !== 'string') {
    throw new Error('Le numéro doit être une chaîne de caractères.');
  }

  const compact = value.trim().replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (!/^\+[1-9]\d{7,14}$/.test(compact)) {
    throw new Error('Le numéro WhatsApp doit être au format international, par exemple +237600000000.');
  }
  return compact;
}

export function loadConfig(env = process.env) {
  if (env.WHATSAPP_TEST_MODE !== 'true') {
    throw new Error('Le bot Baileys ne peut démarrer qu’avec WHATSAPP_TEST_MODE=true.');
  }
  if (!env.BOT_SHARED_SECRET || env.BOT_SHARED_SECRET.length < 32) {
    throw new Error('BOT_SHARED_SECRET doit contenir au moins 32 caractères.');
  }

  const port = Number(env.PORT || 5100);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT doit être un entier entre 1 et 65535.');
  }

  const allowedRecipients = (env.WHATSAPP_ALLOWED_RECIPIENTS || '')
    .split(',')
    .map((phone) => phone.trim())
    .filter(Boolean)
    .map(normalizeE164);
  if (allowedRecipients.length === 0) {
    throw new Error('Ajoutez au moins un numéro de test dans WHATSAPP_ALLOWED_RECIPIENTS.');
  }

  return {
    port,
    host: env.BOT_HOST || '127.0.0.1',
    sharedSecret: env.BOT_SHARED_SECRET,
    allowedRecipients: new Set(allowedRecipients),
    authDirectory: path.resolve(env.BOT_AUTH_DIR || '.auth'),
    stateFile: path.resolve(env.BOT_STATE_FILE || 'data/message-state.json'),
  };
}
