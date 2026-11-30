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