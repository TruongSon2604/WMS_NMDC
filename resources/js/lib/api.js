const API_BASE_URL = 'http://127.0.0.1:8000/api/v1';

export function getAuthToken() {
    return localStorage.getItem('wms_token') || null;
}

export async function apiRequest(path, options = {}) {
    const token = getAuthToken();
    const headers = new Headers(options.headers || {});

    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json() : await response.text();

    if (!response.ok) {
        const message = typeof payload === 'object' && payload !== null ? payload.message || 'Request failed' : payload;
        throw new Error(message);
    }

    return payload;
}
