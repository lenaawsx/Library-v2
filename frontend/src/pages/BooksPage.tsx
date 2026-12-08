
import { useState } from 'react'
import { Link } from 'react-router'
import type { FormEvent } from 'react'
import type { Book } from '../types/book'
import {
  type BookFilters,
  emptyBookFilters,
} from '../services/books'
import { getBookSummary, type BookSummary } from '../services/summary'
import { useGenres } from '../hooks/useGenres'
import { BookCard } from '../components/BookCard.tsx'

type BooksPageProps = {
  books: Book[]
  onApplyFilters: (filters: BookFilters) => void
}

export function BooksPage({ books, onApplyFilters }: BooksPageProps) {
  const [filters, setFilters] = useState<BookFilters>(emptyBookFilters)
  const [appliedFilters, setAppliedFilters] =
    useState<BookFilters>(emptyBookFilters)

  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const [summary, setSummary] = useState<BookSummary | null>(null)
  const [summaryError, setSummaryError] = useState('')
  const [summaryStatus, setSummaryStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle')

  const { load } = useGenres()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAppliedFilters(filters)
    onApplyFilters(filters)
  }

  function handleReset() {
    setFilters(emptyBookFilters)
    setAppliedFilters(emptyBookFilters)
    onApplyFilters(emptyBookFilters)
  }

  async function handleSummary() {
    if (!from || !to) {
      setSummaryError('Выбери начальную и конечную даты.')
      setSummary(null)
      setSummaryStatus('error')
      return
    }

    if (from > to) {
      setSummaryError('Начальная дата не может быть позже конечной.')
      setSummary(null)
      setSummaryStatus('error')
      return
    }

    setSummary(null)
    setSummaryError('')
    setSummaryStatus('loading')

    try {
      const result = await getBookSummary(from, to)

      setSummary(result)
      setSummaryStatus('success')
    } catch (error) {
      console.error('Ошибка получения сводки:', error)

      setSummaryError(
        error instanceof Error
          ? error.message
          : 'Неизвестная ошибка получения сводки',
      )

      setSummary(null)
      setSummaryStatus('error')
    }
  }

  const hasFilters =
    appliedFilters.query.trim() !== '' || appliedFilters.genreId !== ''

  return (
    <section>
      <h1>Мои книги</h1>
      <p>Личная полка книг с отметками о чтении.</p>

      <p>
        <Link to="/books/new">Добавить книгу</Link>
      </p>

      <section>
        <h2>Сводка по книгам</h2>

        <div className="form-group">
          <label htmlFor="summary-from">Начальная дата</label>
          <input
            id="summary-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="summary-to">Конечная дата</label>
          <input
            id="summary-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={handleSummary}
          disabled={summaryStatus === 'loading'}
        >
          {summaryStatus === 'loading'
            ? 'Вычисляем...'
            : 'Рассчитать сводку'}
        </button>

        {summaryStatus === 'error' && (
          <p style={{ color: 'red' }}>
            Ошибка: {summaryError}
          </p>
        )}

        {summaryStatus === 'success' && summary && (
          <div>
            <p>Прочитано: {summary.read}</p>
            <p>Читаю: {summary.reading}</p>
            <p>В планах: {summary.planned}</p>
          </div>
        )}
      </section>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="book-search">
            Поиск по названию или автору
          </label>
          <input
            id="book-search"
            type="text"
            value={filters.query}
            onChange={(e) =>
              setFilters({ ...filters, query: e.target.value })
            }
            placeholder="Введите название или автора"
          />
        </div>

        <div className="form-group">
          <label htmlFor="book-genre-filter">Фильтр по жанру</label>
          <select
            id="book-genre-filter"
            value={filters.genreId}
            disabled={load.status !== 'success'}
            onChange={(e) =>
              setFilters({ ...filters, genreId: e.target.value })
            }
          >
            <option value="">Все жанры</option>

            {load.status === 'success' &&
              load.data.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
          </select>
        </div>

        <button type="submit">Применить фильтры</button>

        <button type="button" onClick={handleReset}>
          Сбросить фильтры
        </button>
      </form>

      {books.length === 0 ? (
        hasFilters ? (
          <p>По заданным параметрам книги не найдены.</p>
        ) : (
          <p>Книг пока нет. Добавь первую книгу!</p>
        )
      ) : (
        <div className="book-list">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </section>
  )
}
