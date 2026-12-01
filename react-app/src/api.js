import { logout } from './auth';

const API_URL = import.meta.env.VITE_API_URL;

function getApiUrl(path) {
  if (!API_URL) {
    throw new Error("L’adresse du backend n’est pas configurée");
  }

  return `${API_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

async function readResponse(response) {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();
  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getErrorMessage(data, status) {
  if (typeof data === 'string' && data.trim()) {
    return data;
  }

  const message = data?.message || data?.error;
  if (Array.isArray(message)) {
    return message.join(', ');
  }
  if (message) {
    return message;
  }

  return `Erreur HTTP ${status}`;
}

async function apiRequest(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(getApiUrl(path), {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await readResponse(response);

  if (!response.ok) {
    if (response.status === 401 && token) {
      logout();
      window.location.assign('/login');
    }
    throw new Error(getErrorMessage(data, response.status));
  }

  return data;
}

export function apiGet(path) {
  return apiRequest(path);
}

export function apiPost(path, body) {
  return apiRequest(path, { method: 'POST', body });
}

export function apiPatch(path, body) {
  return apiRequest(path, { method: 'PATCH', body });
}

export function apiDelete(path) {
  return apiRequest(path, { method: 'DELETE' });
}

export async function login(email, password) {
  const response = await fetch(getApiUrl('/api/auth/login'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  const data = await readResponse(response);

  if (!response.ok) {
    if (response.status === 401) {
      logout();
    }
    throw new Error(getErrorMessage(data, response.status) || 'La connexion a échoué');
  }

  return data;
}
