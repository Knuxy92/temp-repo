import { DEMO_CREDENTIALS, LOGIN_DELAY_MS, SESSION_STORAGE_KEY } from './config'

export interface Session {
  username: string
  signedInAt: string
}

export type LoginResult =
  | { ok: true; session: Session }
  | { ok: false; error: string }

function readSession(): Session | null {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY) ?? sessionStorage.getItem(SESSION_STORAGE_KEY)
  if (!raw) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'username' in parsed &&
      typeof (parsed as Session).username === 'string'
    ) {
      return parsed as Session
    }
    return null
  } catch {
    return null
  }
}

function writeSession(session: Session, persistent: boolean) {
  const storage = persistent ? localStorage : sessionStorage
  const other = persistent ? sessionStorage : localStorage

  other.removeItem(SESSION_STORAGE_KEY)
  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
}

function clearSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY)
  sessionStorage.removeItem(SESSION_STORAGE_KEY)
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function signIn(
  username: string,
  password: string,
  remember: boolean,
): Promise<LoginResult> {
  await delay(LOGIN_DELAY_MS)

  const trimmed = username.trim()

  if (trimmed === '' || password === '') {
    return { ok: false, error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' }
  }

  if (trimmed !== DEMO_CREDENTIALS.username || password !== DEMO_CREDENTIALS.password) {
    return { ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }
  }

  const session: Session = { username: trimmed, signedInAt: new Date().toISOString() }
  writeSession(session, remember)
  return { ok: true, session }
}

export function signOut() {
  clearSession()
}

export function getSession(): Session | null {
  return readSession()
}
