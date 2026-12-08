
const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

type ApiErrorBody = {
  code?: string
  message?: string
}

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, body?: ApiErrorBody) {
    super(body?.message ?? 'Ошибка запроса к серверу')
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code ?? 'UNKNOWN_ERROR'
  }
}
//1.9 ОБЩАЯ ФУНКЦИЯ
export async function apiFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...init.headers,
    },
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error,
    )
  }

  return payload.data as T
}
