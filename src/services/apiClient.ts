import { getAccessToken } from '@/utils/storage';

export interface ApiError {
  message: string;
  status: number;
  data?: unknown;
}

const getApiBaseUrl = (): string => {
  const url = import.meta.env.VITE_API_BASE_URL;
  if (!url) {
    throw new Error('VITE_API_BASE_URL environment variable is required');
  }
  return url;
};

const getTenantId = (): string => {
  return import.meta.env.VITE_TENANT_ID || 'insurance-claims';
};

interface RequestOptions extends RequestInit {
  requireAuth?: boolean;
  timeout?: number;
}

class ApiClient {
  private baseUrl: string;
  private tenantId: string;

  constructor() {
    this.baseUrl = getApiBaseUrl();
    this.tenantId = getTenantId();
  }

  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeout: number = 30000
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private getHeaders(requireAuth: boolean = true): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'X-Tenant-Id': this.tenantId,
    };

    if (requireAuth) {
      const accessToken = getAccessToken();
      if (!accessToken) {
        throw new Error('Access token is required. Please validate your claim access first.');
      }
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    return headers;
  }

  private async handleErrorResponse(response: Response): Promise<never> {
    let errorMessage = 'Request failed';
    let errorData: unknown;

    try {
      errorData = await response.json();
      if (
        typeof errorData === 'object' &&
        errorData !== null &&
        'message' in errorData
      ) {
        errorMessage = String(errorData.message);
      }
    } catch {
      errorMessage = this.getDefaultErrorMessage(response.status);
    }

    const error: ApiError = {
      message: errorMessage,
      status: response.status,
      data: errorData,
    };

    throw error;
  }

  private getDefaultErrorMessage(status: number): string {
    const messages: Record<number, string> = {
      400: 'Bad request',
      401: 'Unauthorized - Please validate your access again',
      403: 'Forbidden',
      404: 'Resource not found',
      429: 'Too many requests',
      500: 'Internal server error',
      502: 'Bad gateway',
      503: 'Service unavailable',
    };

    return messages[status] || `Request failed with status ${status}`;
  }

  async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { requireAuth = true, timeout = 30000, ...fetchOptions } = options;
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithTimeout(
      url,
      {
        ...fetchOptions,
        headers: {
          ...this.getHeaders(requireAuth),
          ...fetchOptions.headers,
        },
      },
      timeout
    );

    if (!response.ok) {
      await this.handleErrorResponse(response);
    }

    return await response.json();
  }

  async get<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'GET',
    });
  }

  async post<T>(
    endpoint: string,
    data?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(
    endpoint: string,
    data?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(
    endpoint: string,
    data?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient();

