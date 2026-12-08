
import 'dotenv/config'
import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'

import { createUserClient } from './supabase.js'
import { requireUser } from './auth.js'
import {
  parseCreateBook,
  ValidationError,
} from './validation.js'
import { calculateBookSummary } from './summary.js'

const app = express()

const rawPort = process.env.PORT ?? '3000'
const port = Number(rawPort)

if (!Number.isInteger(port) || port < 1) {
  throw new Error('PORT must be a positive integer')
}

const host = process.env.HOST ?? '0.0.0.0'

const frontendOrigin =
  process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

// Единый формат ошибок API
class HttpError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
  }
}

// Преобразование ошибок Supabase в безопасные ошибки API
function mapSupabaseError(error: { code?: string }): HttpError {
  if (error.code === '23505') {
    return new HttpError(
      409,
      'CONFLICT',
      'Такая запись уже существует',
    )
  }

  if (
    error.code === '23503' ||
    error.code === '23514' ||
    error.code === '23502' ||
    error.code === '22P02'
  ) {
    return new HttpError(
      400,
      'INVALID_DATA',
      'Переданы некорректные данные',
    )
  }

  return new HttpError(
    500,
    'INTERNAL_ERROR',
    'Внутренняя ошибка сервера',
  )
}

// Проверка периода для сводки
function parseDateRange(from: unknown, to: unknown) {
  const isValidDate = (value: unknown): value is string => {
    if (typeof value !== 'string') {
      return false
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false
    }

    const date = new Date(`${value}T00:00:00.000Z`)

    if (Number.isNaN(date.getTime())) {
      return false
    }

    return date.toISOString().slice(0, 10) === value
  }

  if (!isValidDate(from) || !isValidDate(to)) {
    throw new ValidationError(
      'Укажите даты в формате YYYY-MM-DD',
    )
  }

  if (from > to) {
    throw new ValidationError(
      'Начальная дата не может быть позже конечной',
    )
  }

  const fromTime = new Date(`${from}T00:00:00.000Z`).getTime()
  const toTime = new Date(`${to}T00:00:00.000Z`).getTime()

  const dayInMilliseconds = 24 * 60 * 60 * 1000
  const periodInDays = (toTime - fromTime) / dayInMilliseconds

  if (periodInDays > 3660) {
    throw new ValidationError(
      'Выбран слишком большой период. Максимум — 10 лет',
    )
  }

  return { from, to }
}

app.use(
  cors({
    origin: frontendOrigin,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  }),
)

app.use(express.json({ limit: '100kb' }))

// Проверка работоспособности сервера
app.get('/api/health', (_request, response) => {
  response.status(200).json({
    status: 'ok',
  })
})

// Создание книги через Node API
app.post('/api/books', requireUser, async (request, response, next) => {
  try {
    const input = parseCreateBook(request.body)

    const { token, userId } = response.locals.auth

    // Отдельный Supabase-клиент для текущего запроса
    const supabase = createUserClient(token)

    const { data, error } = await supabase
      .from('books')
      .insert({
        owner_id: userId,
        title: input.title,
        author: input.author,
        genre_id: input.genreId,
        status: input.status,
        rating: input.rating,
        note: input.note,
      })
      .select(
        'id, title, author, genre_id, status, rating, note',
      )
      .single()

    if (error) {
      throw mapSupabaseError(error)
    }

    response.status(201).json({
      data,
    })
  } catch (error) {
    next(error)
  }
})

// Получение сводки книг за выбранный период
app.get('/api/summary', requireUser, async (request, response, next) => {
  try {
    const range = parseDateRange(
      request.query.from,
      request.query.to,
    )

    const { token } = response.locals.auth

    // Отдельный Supabase-клиент для текущего запроса
    const supabase = createUserClient(token)

    const pageSize = 500

    const allBooks: {
      status: 'planned' | 'reading' | 'read'
    }[] = []

    // Начало начального дня включительно
    const fromDate = `${range.from}T00:00:00.000Z`

    // Начало следующего дня после конечной даты
    const toDate = new Date(`${range.to}T00:00:00.000Z`)
    toDate.setUTCDate(toDate.getUTCDate() + 1)

    // Последовательно загружаем все страницы
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabase
        .from('books')
        .select('status')
        .gte('created_at', fromDate)
        .lt('created_at', toDate.toISOString())
        .range(from, from + pageSize - 1)

      if (error) {
        throw mapSupabaseError(error)
      }

      allBooks.push(...(data ?? []))

      if (!data || data.length < pageSize) {
        break
      }
    }

    // Расчёт статистики на сервере
    const summary = calculateBookSummary(allBooks)

    response.status(200).json({
      data: summary,
    })
  } catch (error) {
    next(error)
  }
})

// Неизвестный маршрут
app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Маршрут не найден',
    },
  })
})

// Обработка ошибок
const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  // Слишком большой запрос
  if (error?.type === 'entity.too.large') {
    response.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Размер запроса превышает допустимый',
      },
    })
    return
  }

  // Некорректный JSON
  if (error instanceof SyntaxError) {
    response.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Некорректный формат JSON',
      },
    })
    return
  }

  // Ошибка проверки входных данных
  if (error instanceof ValidationError) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
      },
    })
    return
  }

  // Предусмотренная ошибка API
  if (error instanceof HttpError) {
    if (error.status === 500) {
      console.error('Ошибка сервера:', error)
    }

    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
      },
    })
    return
  }

  // Непредвиденная ошибка
  console.error('Непредвиденная ошибка:', error)

  response.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Внутренняя ошибка сервера',
    },
  })
}

app.use(errorHandler)

app.listen(port, host, () => {
  console.log(`API is listening on ${host}:${port}`)
})
