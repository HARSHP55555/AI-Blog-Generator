const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

export interface APIResponse<T> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
}

export async function apiCall<T>(endpoint: string, options: RequestInit = {}): Promise<APIResponse<T>> {
  try {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const authHeaders: Record<string, string> = {};
    if (token) {
      authHeaders['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
      headers: { 
        'Content-Type': 'application/json', 
        ...authHeaders,
        ...options.headers 
      },
      ...options,
    });

    if (!response.ok) throw new Error(`API error: ${response.status} ${response.statusText}`);
    return { status: 'success', data: await response.json() };
  } catch (error) {
    return { status: 'error', message: error instanceof Error ? error.message : 'Unknown error' };
  }
}

export async function healthCheck(): Promise<boolean> {
  const result = await apiCall('/health');
  return result.status === 'success';
}

export async function generateBlog(request: any): Promise<APIResponse<any>> {
  return apiCall('/api/blog/generate', { method: 'POST', body: JSON.stringify(request) });
}
