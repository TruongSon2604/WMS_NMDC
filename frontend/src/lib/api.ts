const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'

// Lấy token từ Zustand Persist
const getAuthToken = (): string | null => {
  try {
    const auth = localStorage.getItem('wms-auth')

    if (!auth) return null

    const parsed = JSON.parse(auth)

    return parsed?.state?.token ?? null
  } catch (error) {
    console.error('Failed to get auth token:', error)
    return null
  }
}

// Tạo headers chung
const buildHeaders = (headers?: HeadersInit): Headers => {
  const token = getAuthToken()
  const nextHeaders = new Headers(headers)

  nextHeaders.set('Accept', 'application/json')

  if (token) {
    nextHeaders.set('Authorization', `Bearer ${token}`)
  }

  return nextHeaders
}

// Xử lý Response chung
const handleResponse = async <T>(
  response: Response,
): Promise<T> => {
  // Đọc body đúng một lần
  const text = await response.text()

  let data: any = null

  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = {
      message: text || 'Server trả về dữ liệu không hợp lệ',
    }
  }

  // Xử lý lỗi HTTP
  if (!response.ok) {
    console.error('Backend Error:', {
      status: response.status,
      data,
    })

    const error = new Error(
      data?.message || `Request failed: ${response.status}`,
    ) as Error & {
      status: number
      errors?: Record<string, string[]>
      data: any
    }

    error.status = response.status
    error.errors = data?.errors
    error.data = data

    throw error
  }

  return data as T
}

// API Client
export const apiClient = {
  // GET
  get: async <T>(
    url: string,
    init?: RequestInit,
  ): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...init,
      headers: buildHeaders(init?.headers),
    })

    return handleResponse<T>(response)
  },

  // POST
  post: async <T>(
    url: string,
    payload: unknown,
    init?: RequestInit,
  ): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...init,
      method: 'POST',
      body: JSON.stringify(payload),
      headers: buildHeaders({
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      }),
    })

    return handleResponse<T>(response)
  },

  // PUT
  put: async <T>(
    url: string,
    payload: unknown,
    init?: RequestInit,
  ): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...init,
      method: 'PUT',
      body: JSON.stringify(payload),
      headers: buildHeaders({
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      }),
    })

    return handleResponse<T>(response)
  },

  // DELETE
  delete: async <T>(
    url: string,
    init?: RequestInit,
  ): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...init,
      method: 'DELETE',
      headers: buildHeaders(init?.headers),
    })

    return handleResponse<T>(response)
  },
}
