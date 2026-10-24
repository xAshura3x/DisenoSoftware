import { randomBytes } from 'node:crypto'
import cookieParser from 'cookie-parser'
import express, { type CookieOptions } from 'express'
import { rateLimit } from 'express-rate-limit'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

type UserRow = {
  id: string
  username: string
  password_hash: string
}

function requireEnvironmentVariable(name: string, message: string): string {
  const value = process.env[name]
  if (!value) throw new Error(message)
  return value
}

const databaseUrl = requireEnvironmentVariable(
  'DATABASE_URL',
  'Falta DATABASE_URL. Configúrala en server/.env.local.',
)
const sessionSecret = requireEnvironmentVariable(
  'SESSION_SECRET',
  'Falta SESSION_SECRET. Configúrala en server/.env.local.',
)
const port = Number(process.env.PORT ?? 3000)

if (sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET debe tener al menos 32 caracteres.')
}

const pool = new Pool({ connectionString: databaseUrl })
const app = express()
const isProduction = process.env.NODE_ENV === 'production'
const sessionCookieName = 'app_session'
const sessionDurationMs = 60 * 60 * 1000
const invalidCredentialsMessage = 'Usuario o contraseña incorrectos.'
const usernamePattern = /^[A-Za-z0-9._-]{3,32}$/
const dummyPasswordHash = bcrypt.hash(randomBytes(32).toString('hex'), 12)

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
  maxAge: sessionDurationMs,
}

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos y vuelve a intentar.' },
})

app.disable('x-powered-by')
app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())

function setSessionCookie(res: express.Response, user: Pick<UserRow, 'id' | 'username'>) {
  const token = jwt.sign({ username: user.username }, sessionSecret, {
    subject: user.id,
    expiresIn: '1h',
  })

  res.cookie(sessionCookieName, token, cookieOptions)
}

function isPostgresUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505'
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('select 1')
    res.json({ status: 'ok', database: 'connected' })
  } catch (error) {
    console.error('Database health check failed:', error)
    res.status(503).json({ status: 'error', database: 'unavailable' })
  }
})

app.post('/api/auth/register', authRateLimit, async (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const confirmPassword =
    typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : ''

  if (!usernamePattern.test(username)) {
    res.status(400).json({
      error: 'El usuario debe tener entre 3 y 32 letras, números, puntos, guiones o guiones bajos.',
    })
    return
  }

  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    res.status(400).json({ error: 'La contraseña debe tener entre 8 y 72 bytes.' })
    return
  }

  if (password !== confirmPassword) {
    res.status(400).json({ error: 'Las contraseñas no coinciden.' })
    return
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12)
    const result = await pool.query<Pick<UserRow, 'id' | 'username'>>(
      `insert into app_private.app_users (username, password_hash)
       values ($1, $2)
       returning id, username`,
      [username, passwordHash],
    )
    const user = result.rows[0]

    if (!user) {
      res.status(500).json({ error: 'No se pudo crear la cuenta.' })
      return
    }

    setSessionCookie(res, user)
    res.status(201).json({ user: { id: user.id, username: user.username } })
  } catch (error) {
    if (isPostgresUniqueViolation(error)) {
      res.status(409).json({ error: 'Ese usuario ya está registrado.' })
      return
    }

    console.error('Registration failed:', error)
    res.status(500).json({ error: 'No se pudo crear la cuenta. Inténtalo nuevamente.' })
  }
})

app.post('/api/auth/login', authRateLimit, async (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!username || !password) {
    res.status(400).json({ error: 'Ingresa tu usuario y contraseña.' })
    return
  }

  try {
    const result = usernamePattern.test(username)
      ? await pool.query<UserRow>(
          `select id, username, password_hash
           from app_private.app_users
           where lower(username) = lower($1)
           limit 1`,
          [username],
        )
      : { rows: [] as UserRow[] }

    const user = result.rows[0]
    const passwordTooLong = Buffer.byteLength(password, 'utf8') > 72
    const passwordHash = user?.password_hash ?? (await dummyPasswordHash)
    const passwordMatches = await bcrypt.compare(password, passwordHash)

    if (!user || !passwordMatches || passwordTooLong) {
      res.status(401).json({ error: invalidCredentialsMessage })
      return
    }

    setSessionCookie(res, user)
    res.json({ user: { id: user.id, username: user.username } })
  } catch (error) {
    console.error('Login failed:', error)
    res.status(500).json({ error: 'No se pudo iniciar sesión. Inténtalo nuevamente.' })
  }
})

app.get('/api/auth/me', (req, res) => {
  const token = req.cookies[sessionCookieName]

  if (typeof token !== 'string') {
    res.status(401).json({ error: 'No hay una sesión iniciada.' })
    return
  }

  try {
    const payload = jwt.verify(token, sessionSecret)

    if (typeof payload === 'string' || !payload.sub || typeof payload.username !== 'string') {
      res.status(401).json({ error: 'La sesión no es válida.' })
      return
    }

    res.json({ user: { id: payload.sub, username: payload.username } })
  } catch {
    res.status(401).json({ error: 'La sesión no es válida.' })
  }
})

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(sessionCookieName, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  })
  res.status(204).end()
})

app.listen(port, () => {
  console.log(`Authentication API listening on http://localhost:${port}`)
})
