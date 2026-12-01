
import type { Book } from '../types/book'

const API_URL = 'http://localhost:3000'

export type BookSummary = {
  read: number
  reading: number
  planned: number
}

export async function getBookSummary(
  books: Book[],
): Promise<BookSummary> {
  const response = await fetch(`${API_URL}/api/summary/books`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: books.map((book) => ({
        status: book.status,
      })),
    }),
  })

  if (!response.ok) {
    throw new Error('Не удалось получить сводку')
  }

  return response.json() as Promise<BookSummary>
}
