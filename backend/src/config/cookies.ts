import type { CookieOptions } from 'express'

export const nombreCookieSesion = 'vibedocs_session'

export const opcionesCookieSesion: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path: '/',
  maxAge: 8 * 60 * 60 * 1000,
}