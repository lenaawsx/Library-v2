# API Documentation

## GET /api/health

Проверяет доступность backend.

Успешный ответ — `200 OK`:

```json
{
  "status": "ok"
}
```

## POST /api/summary/books

Принимает список книг и возвращает количество книг по каждому статусу.

Тело запроса:

```json
{
  "items": [
    { "status": "read" },
    { "status": "reading" },
    { "status": "planned" }
  ]
}
```

Успешный ответ — `200 OK`:

```json
{
  "read": 1,
  "reading": 1,
  "planned": 1
}
```

Ошибки:
- `400 Bad Request` — некорректное тело запроса или неизвестный статус.
- `404 Not Found` — неизвестный маршрут.
- `500 Internal Server Error` — внутренняя ошибка сервера.

Backend не обращается к Supabase. Данные книг передаются с frontend для расчёта сводки.