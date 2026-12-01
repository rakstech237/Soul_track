const FOLLOW_UP_DELAY_MS = 3 * 24 * 60 * 60 * 1000;

function cleanText(value, fieldName) {
  if (typeof value !== 'string' || !value.trim() || value.length > 200) {
    throw new Error(`${fieldName} est invalide.`);
  }
  return value.trim().replace(/[\r\n]+/g, ' ');
}

export function buildWelcomeMessage({ firstName, churchName, welcomeMessage }) {
  const name = cleanText(firstName, 'Le prénom');
  const church = cleanText(churchName, 'Le nom de l’église');
  const customMessage = typeof welcomeMessage === 'string'
    ? welcomeMessage.trim().slice(0, 2000)
    : '';
  const body = customMessage
    ? customMessage
        .replaceAll('{prenom}', name)
        .replaceAll('{eglise}', church)
    : 'Merci d’avoir visité notre église. Nous sommes heureux de t’avoir accueilli.';

  return [
    `Bonjour ${name}, je suis l’assistant automatique de ${church}.`,
    body,
    'Si tu souhaites parler à une personne de l’équipe, réponds à ce message. Réponds STOP pour ne plus recevoir de messages.',
  ].join('\n\n');
}

export function buildFollowUpMessage({ firstName, churchName }) {
  const name = cleanText(firstName, 'Le prénom');
  const church = cleanText(churchName, 'Le nom de l’église');

  return [
    `Bonjour ${name}, c’est l’assistant automatique de ${church}.`,
    'Nous prenons de tes nouvelles après ta visite. Si tu souhaites parler à une personne de l’équipe, réponds simplement à ce message.',
    'Réponds STOP pour ne plus recevoir de messages.',
  ].join('\n\n');
}

export function followUpDueAt(sentAt) {
  return new Date(sentAt.getTime() + FOLLOW_UP_DELAY_MS);
}

export function isStopMessage(text) {
  return typeof text === 'string' && /^(stop|arr[eê]t|unsubscribe)$/i.test(text.trim());
}

export { FOLLOW_UP_DELAY_MS };
