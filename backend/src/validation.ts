
export type CreateBookInput = {
  title: string
  author: string
  genreId: string
  status: 'planned' | 'reading' | 'read'
  rating: number | null
  note: string
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export function parseCreateBook(value: unknown): CreateBookInput {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new ValidationError('Ожидается JSON-объект')
  }

  const body = value as Record<string, unknown>

  if ('owner_id' in body || 'id' in body || 'created_at' in body) {
    throw new ValidationError('Недопустимые поля в запросе')
  }

  if (typeof body.title !== 'string' || !body.title.trim()) {
    throw new ValidationError('Укажите название книги')
  }

  if (typeof body.author !== 'string' || !body.author.trim()) {
    throw new ValidationError('Укажите автора книги')
  }

  if (typeof body.genreId !== 'string' || !body.genreId.trim()) {
    throw new ValidationError('Выберите жанр книги')
  }

  if (
    body.status !== 'planned' &&
    body.status !== 'reading' &&
    body.status !== 'read'
  ) {
    throw new ValidationError('Недопустимый статус книги')
  }

  if (
    body.rating !== null &&
    (
      typeof body.rating !== 'number' ||
      !Number.isInteger(body.rating) ||
      body.rating < 1 ||
      body.rating > 5
    )
  ) {
    throw new ValidationError('Оценка должна быть от 1 до 5')
  }

  if (typeof body.note !== 'string') {
    throw new ValidationError('Некорректное описание книги')
  }

  const title = body.title.trim()
  const author = body.author.trim()
  const genreId = body.genreId.trim()
  const note = body.note.trim()

  if (title.length > 150 || author.length > 150) {
    throw new ValidationError('Название или автор слишком длинные')
  }

  if (note.length > 2000) {
    throw new ValidationError('Заметка слишком длинная')
  }

  return {
    title,
    author,
    genreId,
    status: body.status,
    rating: body.rating,
    note,
  }
}
