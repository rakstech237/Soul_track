const API_URL = import.meta.env.VITE_API_URL;

export async function apiGet(path) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}${path}`, {
        headers: {
            Authorization: token ? `Bearer ${token}` : '',
        },
    });

    if (!response.ok) {
        throw new Error(`Erreur HTTP ${response.status}`);
    }

    return response.json();
}

export async function login(email, password) {
  if (!API_URL) {
    throw new Error("L’adresse du backend n’est pas configurée");
  }

  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "La connexion a échoué");
  }

  return data;
}