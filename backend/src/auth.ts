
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
      error: 'Требуется вход',
    })
    return
  }

  const token = header.slice('Bearer '.length).trim()

  if (!token) {
    response.status(401).json({
      error: 'Требуется вход',
    })
    return
  }

  try {
    const { data, error } = await authClient.auth.getUser(token)

    if (error || !data.user) {
      response.status(401).json({
        error: 'Сессия недействительна',
      })
      return
    }

    response.locals.auth = {
      token,
      userId: data.user.id,
    }

    next()
  } catch {
    response.status(401).json({
      error: 'Сессия недействительна',
    })
  }
}
