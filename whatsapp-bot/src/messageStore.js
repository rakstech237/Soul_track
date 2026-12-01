import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FOLLOW_UP_DELAY_MS } from './messages.js';

function emptyState() {
  return { jobs: {}, blockedPhones: [] };
}

function readState(filePath) {
  try {
    const state = JSON.parse(readFileSync(filePath, 'utf8'));
    if (
      !state ||
      typeof state !== 'object' ||
      !state.jobs ||
      typeof state.jobs !== 'object' ||
      !Array.isArray(state.blockedPhones)
    ) {
      throw new Error('Le fichier d’état WhatsApp a un format invalide.');
    }
    return state;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return emptyState();
    }
    throw error;
  }
}

export function createMessageStore(filePath) {
  let state = readState(filePath);

  function persist() {
    mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
    const temporaryPath = `${filePath}.${process.pid}.tmp`;
    writeFileSync(temporaryPath, JSON.stringify(state, null, 2), { mode: 0o600 });
    renameSync(temporaryPath, filePath);
  }

  return {
    isBlocked(phone) {
      return state.blockedPhones.includes(phone);
    },

    getJob(visitorId) {
      const job = state.jobs[String(visitorId)];
      return job ? structuredClone(job) : undefined;
    },

    beginWelcome(job) {
      const id = String(job.visitorId);
      const existing = state.jobs[id];
      if (existing) return { accepted: false, job: structuredClone(existing) };
      if (this.isBlocked(job.phone)) return { accepted: false, blocked: true };

      state.jobs[id] = {
        visitorId: job.visitorId,
        phone: job.phone,
        followUpStatus: 'waiting_for_welcome',
        followUpMessage: job.followUpMessage,
        followUpAt: null,
        repliedAt: null,
        followUpSentAt: null,
        followUpAttempts: 0,
        nextAttemptAt: null,
      };
      persist();
      return { accepted: true };
    },

    markWelcomeSent(visitorId, sentAt) {
      const job = state.jobs[String(visitorId)];
      if (!job) throw new Error('Le message de bienvenue est introuvable.');
      job.welcomeSentAt = sentAt.toISOString();
      job.followUpStatus = 'pending';
      job.followUpAt = new Date(sentAt.getTime() + FOLLOW_UP_DELAY_MS).toISOString();
      job.nextAttemptAt = job.followUpAt;
      persist();
    },

    markWelcomeFailed(visitorId) {
      const job = state.jobs[String(visitorId)];
      if (!job) return;
      job.followUpStatus = 'welcome_failed';
      job.followUpMessage = '';
      persist();
    },

    markReply(phone, { stop, receivedAt }) {
      for (const job of Object.values(state.jobs)) {
        if (job.phone === phone && job.followUpStatus === 'pending') {
          job.repliedAt = receivedAt.toISOString();
          job.followUpStatus = 'cancelled_after_reply';
        }
      }

      if (stop && !state.blockedPhones.includes(phone)) {
        state.blockedPhones.push(phone);
      }
      persist();
    },

    getDueFollowUps(now) {
      const currentTime = now.getTime();
      return Object.values(state.jobs)
        .filter((job) =>
          job.followUpStatus === 'pending' &&
          !job.repliedAt &&
          job.followUpAttempts < 3 &&
          Date.parse(job.nextAttemptAt) <= currentTime &&
          !this.isBlocked(job.phone)
        )
        .map((job) => structuredClone(job));
    },

    markFollowUpSent(visitorId, sentAt) {
      const job = state.jobs[String(visitorId)];
      if (!job) throw new Error('La relance WhatsApp est introuvable.');
      job.followUpSentAt = sentAt.toISOString();
      job.followUpStatus = 'sent';
      persist();
    },

    markFollowUpFailed(visitorId, failedAt) {
      const job = state.jobs[String(visitorId)];
      if (!job) throw new Error('La relance WhatsApp est introuvable.');
      job.followUpAttempts += 1;
      if (job.followUpAttempts >= 3) {
        job.followUpStatus = 'failed';
      } else {
        job.nextAttemptAt = new Date(failedAt.getTime() + 60 * 60 * 1000).toISOString();
      }
      persist();
    },

    closePendingJobs() {
      for (const job of Object.values(state.jobs)) {
        if (job.followUpStatus === 'waiting_for_welcome') {
          job.followUpStatus = 'welcome_status_unknown';
          job.followUpMessage = '';
        }
      }
      persist();
    },
  };
}
