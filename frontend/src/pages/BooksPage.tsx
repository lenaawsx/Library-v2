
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
// 8
  const [summary, setSummary] = useState<BookSummary | null>(null)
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
  //функция расч
  async function handleSummary() {
    setSummary(null)
    setSummaryStatus('loading')

    try {
      const result = await getBookSummary(books)
      setSummary(result)
      setSummaryStatus('success')
    } catch (error) {
      console.error('Ошибка получения сводки:', error)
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
          <p>Не удалось получить сводку. Проверь работу backend.</p>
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
