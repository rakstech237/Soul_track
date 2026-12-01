import { DisconnectReason, useMultiFileAuthState, default as makeWASocket } from 'baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import { normalizeE164 } from './config.js';
import { isStopMessage } from './messages.js';

const logger = pino({ level: process.env.BOT_LOG_LEVEL || 'warn' });

function messageText(message) {
  return message?.conversation || message?.extendedTextMessage?.text || '';
}

function phoneFromJid(jid) {
  if (typeof jid !== 'string' || !jid.endsWith('@s.whatsapp.net')) return null;
  try {
    return normalizeE164(`+${jid.split('@')[0]}`);
  } catch {
    return null;
  }
}

export async function connectWhatsApp(config, store) {
  let socket;
  let connected = false;
  let retryTimer;

  async function connect() {
    const { state, saveCreds } = await useMultiFileAuthState(config.authDirectory);
    socket = makeWASocket({
      auth: state,
      logger,
      printQRInTerminal: false,
    });

    socket.ev.on('creds.update', saveCreds);
    socket.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        console.log('Scanne ce QR depuis WhatsApp Business sur le numéro de test :');
        qrcode.generate(qr, { small: true });
      }
      if (connection === 'open') {
        connected = true;
        console.log('WhatsApp de test connecté.');
      }
      if (connection === 'close') {
        connected = false;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        if (statusCode === DisconnectReason.loggedOut) {
          logger.error('WhatsApp est déconnecté. Supprime les identifiants locaux puis rescane le QR.');
          return;
        }
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
          connect().catch((error) => logger.error({ err: error }, 'WhatsApp reconnect failed'));
        }, 3000);
      }
    });

    socket.ev.on('messages.upsert', ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const message of messages) {
        if (message.key.fromMe) continue;
        const phone = phoneFromJid(message.key.remoteJid);
        if (!phone || !config.allowedRecipients.has(phone) || !message.message) continue;
        store.markReply(phone, {
          stop: isStopMessage(messageText(message.message)),
          receivedAt: new Date(),
        });
      }
    });
  }

  await connect();
  return {
    isConnected: () => connected,
    sendMessage: async (phone, text) => {
      if (!connected || !socket) throw new Error('WhatsApp is not connected.');
      await socket.sendMessage(`${phone.slice(1)}@s.whatsapp.net`, { text });
    },
    close: () => {
      clearTimeout(retryTimer);
      socket?.end(undefined);
    },
  };
}
