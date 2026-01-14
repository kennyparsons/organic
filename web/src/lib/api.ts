const API_BASE = 'http://localhost:8787/api';

export const api = {
  async request(endpoint: string, options: RequestInit = {}) {
    const token = localStorage.getItem('organic_token');
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    } as Record<string, string>;

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      localStorage.removeItem('organic_token');
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }

    if (!res.ok) {
      const errorBody = await res.text();
      try {
        const json = JSON.parse(errorBody);
        throw new Error(json.error || `API Error: ${res.status}`);
      } catch (e) {
        throw new Error(`API Error: ${res.status} ${res.statusText}`);
      }
    }

    return res;
  },

  async get(endpoint: string, headers: Record<string, string> = {}) {
    const res = await this.request(endpoint, { method: 'GET', headers });
    return res.json();
  },

  async post(endpoint: string, body: any, headers: Record<string, string> = {}) {
    const res = await this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers,
    });
    return res.json();
  },

  async put(endpoint: string, body: any, headers: Record<string, string> = {}) {
    const res = await this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers,
    });
    return res.json();
  },

  async delete(endpoint: string, headers: Record<string, string> = {}) {
    const res = await this.request(endpoint, { method: 'DELETE', headers });
    return res.json();
  }
};
