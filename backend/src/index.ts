
import { calculateBookSummary } from './summary.js'
import 'dotenv/config'
import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'
import { createUserClient } from './supabase.js'
import { requireUser } from './auth.js'
import {
  parseCreateBook,
  ValidationError,
} from './validation.js'

const app = express()
const port = Number(process.env.PORT ?? 3000)

const frontendOrigin =
  process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

app.use(
  cors({
    origin: frontendOrigin,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
)

app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok' })
})

// Создание книги через Backend
app.post('/api/books', requireUser, async (request, response, next) => {
  try {
    const input = parseCreateBook(request.body)

    const { token } = response.locals.auth
    const supabase = createUserClient(token)

    const { data, error } = await supabase
      .from('books')
      .insert({
        title: input.title,
        author: input.author,
        genre_id: input.genreId,
        status: input.status,
        rating: input.rating,
        note: input.note,
      })
      .select('id, title, author, genre_id, status, rating, note')
      .single()

    if (error) {
      throw new Error(error.message)
    }

    response.status(201).json({ data })
  } catch (error) {
    next(error)
  }
})

// Обработка неизвестных маршрутов
// Статистика книг пользователя
app.get('/api/summary', requireUser, async (_request, response, next) => {
  try {
    const { token } = response.locals.auth
    const supabase = createUserClient(token)

    const allBooks: { status: 'planned' | 'reading' | 'read' }[] = []
    let from = 0
    const pageSize = 500

    while (true) {
      const { data, error } = await supabase
        .from('books')
        .select('status')
        .range(from, from + pageSize - 1)

      if (error) {
        throw new Error(error.message)
      }

      if (!data || data.length === 0) {
        break
      }

      allBooks.push(
        ...data as { status: 'planned' | 'reading' | 'read' }[],
      )

      if (data.length < pageSize) {
        break
      }

      from += pageSize
    }

    response.status(200).json({
      data: calculateBookSummary(allBooks),
    })
  } catch (error) {
    next(error)
  }
})
app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Маршрут не найден',
    },
  })
})

// Общая обработка ошибок
const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  if (error instanceof SyntaxError && 'body' in error) {
    response.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Некорректный JSON',
      },
    })
    return
  }

  if (error instanceof ValidationError) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
      },
    })
    return
  }

  console.error('Server error:', error)

  response.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Внутренняя ошибка сервера',
    },
  })
}

app.use(errorHandler)

app.listen(port, () => {
  console.log(`API: http://localhost:${port}`)
})
