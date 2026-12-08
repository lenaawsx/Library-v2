
import { supabase } from '../lib/supabase'
import { apiFetch } from './api'

export type BookSummary = {
  read: number
  reading: number
  planned: number
}

export async function getBookSummary(
  from: string,
  to: string,
): Promise<BookSummary> {
  const { data, error } = await supabase.auth.getSession()

  if (error || !data.session) {
    throw new Error('Для просмотра статистики необходимо войти')
  }

  return apiFetch<BookSummary>(
    `/api/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    data.session.access_token,
    {
      method: 'GET',
    },
  )
}
