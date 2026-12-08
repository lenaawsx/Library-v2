
export type SummaryBook = {
  status: 'planned' | 'reading' | 'read'
}

export type BookSummary = {
  read: number
  reading: number
  planned: number
}

export function calculateBookSummary(
  items: SummaryBook[],
): BookSummary {
  return {
    read: items.filter((item) => item.status === 'read').length,
    reading: items.filter((item) => item.status === 'reading').length,
    planned: items.filter((item) => item.status === 'planned').length,
  }
}
