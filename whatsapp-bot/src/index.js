import 'dotenv/config';
import path from 'node:path';
import pino from 'pino';
import { loadConfig } from './config.js';
import { startFollowUpScheduler } from './followUpScheduler.js';
import { createMessageStore } from './messageStore.js';
import { createBotHttpServer } from './httpServer.js';
import { connectWhatsApp } from './whatsapp.js';

const logger = pino({ level: process.env.BOT_LOG_LEVEL || 'info' });
const config = loadConfig();
const store = createMessageStore(config.stateFile);
store.closePendingJobs();
const whatsapp = await connectWhatsApp(config, store);
const stopFollowUps = startFollowUpScheduler({ store, whatsapp, logger });
const server = createBotHttpServer({ config, store, whatsapp, logger });

server.listen(config.port, config.host, () => {
  console.log(`WhatsApp test bot listening on http://${config.host}:${config.port}`);
});

function shutdown() {
  stopFollowUps();
  whatsapp.close();
  server.close(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
