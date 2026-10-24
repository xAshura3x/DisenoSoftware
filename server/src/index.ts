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
  status: 'active' | 'inactive'
  role: 'member' | 'admin'
}

type ManagedUserRow = {
  id: string
  username: string
  status: 'active' | 'inactive'
  team_id: string | null
  team_name: string | null
  tasks: Array<{ id: string; title: string; createdAt: string }>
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

function clearSessionCookie(res: express.Response) {
  res.clearCookie(sessionCookieName, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  })
}

async function requireActiveSession(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  const token = req.cookies[sessionCookieName]

  if (typeof token !== 'string') {
    res.status(401).json({ error: 'Inicia sesión para continuar.' })
    return
  }

  let payload: jwt.JwtPayload
  try {
    const verified = jwt.verify(token, sessionSecret)
    if (typeof verified === 'string' || !verified.sub || typeof verified.username !== 'string') {
      clearSessionCookie(res)
      res.status(401).json({ error: 'La sesión no es válida.' })
      return
    }
    payload = verified
  } catch {
    clearSessionCookie(res)
    res.status(401).json({ error: 'La sesión no es válida.' })
    return
  }

  try {
    const result = await pool.query<{
      status: 'active' | 'inactive'
      role: 'member' | 'admin'
    }>(
      'select status, role from app_private.app_users where id = $1',
      [payload.sub],
    )

    const user = result.rows[0]
    if (user?.status !== 'active') {
      clearSessionCookie(res)
      res.status(401).json({ error: 'La cuenta no está activa. Inicia sesión con otra cuenta.' })
      return
    }

    res.locals.authUser = { id: payload.sub, username: payload.username, role: user.role }
    next()
  } catch (error) {
    console.error('Session validation failed:', error)
    res.status(500).json({ error: 'No se pudo validar la sesión.' })
  }
}

function requireAdminSession(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  void requireActiveSession(req, res, () => {
    if (res.locals.authUser.role !== 'admin') {
      res.status(403).json({ error: 'Solo un administrador puede gestionar usuarios.' })
      return
    }
    next()
  })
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
          `select id, username, password_hash, status, role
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

    if (user.status !== 'active') {
      res.status(403).json({ error: 'Esta cuenta está desactivada. Contacta con un administrador.' })
      return
    }

    setSessionCookie(res, user)
    res.json({ user: { id: user.id, username: user.username } })
  } catch (error) {
    console.error('Login failed:', error)
    res.status(500).json({ error: 'No se pudo iniciar sesión. Inténtalo nuevamente.' })
  }
})

app.get('/api/auth/me', requireActiveSession, (_req, res) => {
  res.json({ user: res.locals.authUser })
})

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res)
  res.status(204).end()
})

app.get('/api/users', requireAdminSession, async (_req, res) => {
  try {
    const result = await pool.query<ManagedUserRow>(`
      select
        users.id,
        users.username,
        users.status,
        teams.id as team_id,
        teams.name as team_name,
        coalesce(
          json_agg(
            json_build_object('id', tasks.id, 'title', tasks.title, 'createdAt', tasks.created_at)
            order by tasks.created_at desc
          ) filter (where tasks.id is not null),
          '[]'::json
        ) as tasks
      from app_private.app_users as users
      left join app_private.teams as teams on teams.id = users.team_id
      left join app_private.user_tasks as tasks on tasks.user_id = users.id
      group by users.id, teams.id, teams.name
      order by lower(users.username)
    `)

    res.json({ users: result.rows })
  } catch (error) {
    console.error('User list failed:', error)
    res.status(500).json({ error: 'No se pudo cargar la lista de usuarios.' })
  }
})

app.get('/api/teams', requireAdminSession, async (_req, res) => {
  try {
    const result = await pool.query<{ id: string; name: string }>(
      'select id, name from app_private.teams order by lower(name)',
    )
    res.json({ teams: result.rows })
  } catch (error) {
    console.error('Team list failed:', error)
    res.status(500).json({ error: 'No se pudo cargar la lista de equipos.' })
  }
})

app.post('/api/teams', requireAdminSession, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
  if (name.length < 2 || name.length > 60) {
    res.status(400).json({ error: 'El nombre del equipo debe tener entre 2 y 60 caracteres.' })
    return
  }

  try {
    const result = await pool.query<{ id: string; name: string }>(
      'insert into app_private.teams (name) values ($1) returning id, name',
      [name],
    )
    res.status(201).json({ team: result.rows[0] })
  } catch (error) {
    if (isPostgresUniqueViolation(error)) {
      res.status(409).json({ error: 'Ya existe un equipo con ese nombre.' })
      return
    }
    console.error('Team creation failed:', error)
    res.status(500).json({ error: 'No se pudo crear el equipo.' })
  }
})

app.patch('/api/users/:userId/status', requireAdminSession, async (req, res) => {
  const { userId } = req.params
  const status = req.body?.status

  if (status !== 'active' && status !== 'inactive') {
    res.status(400).json({ error: 'El estado debe ser activo o inactivo.' })
    return
  }

  try {
    const result = await pool.query<{ id: string; status: 'active' | 'inactive' }>(
      'update app_private.app_users set status = $1 where id = $2 returning id, status',
      [status, userId],
    )
    if (!result.rows[0]) {
      res.status(404).json({ error: 'No se encontró ese usuario.' })
      return
    }
    res.json({ user: result.rows[0] })
  } catch (error) {
    console.error('User status update failed:', error)
    res.status(500).json({ error: 'No se pudo modificar el estado del usuario.' })
  }
})

app.patch('/api/users/:userId/team', requireAdminSession, async (req, res) => {
  const { userId } = req.params
  const teamId = req.body?.teamId

  if (teamId !== null && (typeof teamId !== 'string' || !/^[0-9a-f-]{36}$/i.test(teamId))) {
    res.status(400).json({ error: 'Selecciona un equipo válido o deja el usuario sin equipo.' })
    return
  }

  try {
    const result = await pool.query<{ id: string; team_id: string | null }>(
      'update app_private.app_users set team_id = $1 where id = $2 returning id, team_id',
      [teamId, userId],
    )
    if (!result.rows[0]) {
      res.status(404).json({ error: 'No se encontró ese usuario.' })
      return
    }
    res.json({ user: result.rows[0] })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23503') {
      res.status(404).json({ error: 'No se encontró ese usuario o equipo.' })
      return
    }
    console.error('Team assignment failed:', error)
    res.status(500).json({ error: 'No se pudo asignar el equipo.' })
  }
})

app.post('/api/users/:userId/tasks', requireAdminSession, async (req, res) => {
  const { userId } = req.params
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
  if (!title || title.length > 200) {
    res.status(400).json({ error: 'La tarea debe tener entre 1 y 200 caracteres.' })
    return
  }

  try {
    const result = await pool.query<{ id: string; title: string; createdAt: string }>(
      `insert into app_private.user_tasks (user_id, title)
       values ($1, $2)
       returning id, title, created_at as "createdAt"`,
      [userId, title],
    )
    res.status(201).json({ task: result.rows[0] })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23503') {
      res.status(404).json({ error: 'No se encontró ese usuario.' })
      return
    }
    console.error('Task assignment failed:', error)
    res.status(500).json({ error: 'No se pudo asignar la tarea.' })
  }
})

app.listen(port, () => {
  console.log(`Authentication API listening on http://localhost:${port}`)
})
