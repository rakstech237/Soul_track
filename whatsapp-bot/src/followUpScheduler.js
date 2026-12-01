export function startFollowUpScheduler({ store, whatsapp, logger, intervalMs = 60_000, now = () => new Date() }) {
  let running = false;

  async function sendDueFollowUps() {
    if (running || !whatsapp.isConnected()) return;
    running = true;
    try {
      const jobs = store.getDueFollowUps(now());
      for (const job of jobs) {
        try {
          await whatsapp.sendMessage(job.phone, job.followUpMessage);
          store.markFollowUpSent(job.visitorId, now());
        } catch (error) {
          store.markFollowUpFailed(job.visitorId, now());
          logger.error({ err: error, visitorId: job.visitorId }, 'WhatsApp follow-up delivery failed');
        }
      }
    } finally {
      running = false;
    }
  }

  const timer = setInterval(() => {
    sendDueFollowUps().catch((error) => logger.error({ err: error }, 'WhatsApp follow-up scheduler failed'));
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
