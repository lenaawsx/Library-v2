
import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'
import { calculateBookSummary, type SummaryBook } from './summary.js'

const app = express()
const port = Number(process.env.PORT ?? 3000)
const frontendOrigin =
  process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

app.use(cors({
  origin: frontendOrigin,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}))

app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok' })
})

app.post('/api/summary/:kind', (request, response) => {
  if (request.params.kind !== 'books') {
    response.status(404).json({ error: 'Not found' })
    return
  }

  const body: unknown = request.body

  if (
    typeof body !== 'object' ||
    body === null ||
    !('items' in body) ||
    !Array.isArray(body.items)
  ) {
    response.status(400).json({ error: 'Invalid request body' })
    return
  }

  const items: unknown[] = body.items

  const validItems = items.every((item): item is SummaryBook => {
    return (
      typeof item === 'object' &&
      item !== null &&
      'status' in item &&
      (item.status === 'planned' ||
        item.status === 'reading' ||
        item.status === 'read')
    )
  })

  if (!validItems) {
    response.status(400).json({ error: 'Invalid book status' })
    return
  }

  response.status(200).json(calculateBookSummary(items))
})

app.use((_request, response) => {
  response.status(404).json({ error: 'Not found' })
})

const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  if (error instanceof SyntaxError && 'body' in error) {
    response.status(400).json({ error: 'Invalid JSON' })
    return
  }

  console.error('Server error:', error)

  response.status(500).json({
    error: 'Internal server error',
  })
}

app.use(errorHandler)

app.listen(port, () => {
  console.log(`API: http://localhost:${port}`)
})
