
import type { RequestHandler } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import type { ParsedQs } from 'qs'

import { authClient } from './supabase.js'

export type AuthLocals = {
  auth: {
    token: string
    userId: string
  }
}

export const requireUser: RequestHandler<
  ParamsDictionary,
  unknown,
  unknown,
  ParsedQs,
  AuthLocals
> = async (request, response, next) => {
  const header = request.get('authorization')

  if (!header?.startsWith('Bearer ')) {
    response.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Требуется вход',
      },
    })
    return
  }

  const token = header.slice('Bearer '.length).trim()

  if (!token) {
    response.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Требуется вход',
      },
    })
    return
  }

  try {
    // Проверяем токен через Supabase Auth
    const { data, error } = await authClient.auth.getUser(token)

    if (error || !data.user) {
      response.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Сессия недействительна',
        },
      })
      return
    }

    // Сохраняем данные проверенного пользователя
    response.locals.auth = {
      token,
      userId: data.user.id,
    }

    next()
  } catch (error) {
    console.error('Ошибка проверки сессии:', error)

    response.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Сессия недействительна',
      },
    })
  }
}
