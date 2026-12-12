import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Gem, Loader2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { APP_NAME, DEMO_CREDENTIALS, RAW_CSV_NAME } from '@/lib/config'
import { loadMeta } from '@/lib/data'
import { formatNumber } from '@/lib/format'
import { prefetchDashboardPage } from '@/lib/prefetch'
import type { DatasetMeta } from '@/lib/schema'

export function LoginPage() {
  const { authenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [meta, setMeta] = useState<DatasetMeta | null>(null)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/'

  useEffect(() => {
    let active = true

    loadMeta()
      .then((result) => {
        if (active) setMeta(result)
      })
      .catch(() => {
        if (active) setMeta(null)
      })

    prefetchDashboardPage()

    return () => {
      active = false
    }
  }, [])

  if (authenticated) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    const result = await login(username, password, remember)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error ?? 'เข้าสู่ระบบไม่สำเร็จ')
      return
    }

    navigate(redirectTo, { replace: true })
  }

  async function handleDemoSignIn() {
    setUsername(DEMO_CREDENTIALS.username)
    setPassword(DEMO_CREDENTIALS.password)
    setError(null)
    setSubmitting(true)

    const result = await login(
      DEMO_CREDENTIALS.username,
      DEMO_CREDENTIALS.password,
      remember,
    )
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error ?? 'เข้าสู่ระบบไม่สำเร็จ')
      return
    }

    navigate(redirectTo, { replace: true })
  }

  const metaLine = meta ? `${formatNumber(meta.rowCount)} ใบเสร็จ` : null

  return (
    <div className="flex min-h-dvh flex-col bg-background px-6 py-8 text-foreground">
      <header className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-on-brand">
          <Gem className="size-4" aria-hidden="true" />
        </span>
        <span className="text-[length:var(--text-sm)] font-semibold text-ink">{APP_NAME}</span>
      </header>

      <main className="flex flex-1 items-center justify-center py-10">
        <div className="card-surface w-full max-w-[400px] p-8 shadow-[0_8px_30px_rgb(16_24_40/0.06)]" data-block="login-card">
          <h1 className="text-[length:var(--text-h1)] leading-tight font-semibold text-ink">เข้าสู่ระบบ</h1>
          <p className="mt-2 text-sm text-ink-soft">
            ใช้บัญชีสาธิตเพื่อเข้าใช้งานแดชบอร์ดยอดขายซูเปอร์มาร์เก็ต
          </p>

          <form className="mt-7 flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="username" className="field-label">
                ชื่อผู้ใช้
              </Label>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                placeholder="demo"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                aria-invalid={error !== null}
                disabled={submitting}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password" className="field-label">
                รหัสผ่าน
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={error !== null}
                  disabled={submitting}
                  className="pr-12"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="size-4 accent-[var(--brand-strong)]"
                />
                จดจำฉัน
              </label>
              <a href="#forgot-password" className="text-link text-sm">
                ลืมรหัสผ่าน?
              </a>
            </div>

            {error ? (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <Button type="submit" className="h-11 w-full gap-2 text-sm" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  กำลังเข้าสู่ระบบ
                </>
              ) : (
                'เข้าสู่ระบบ'
              )}
            </Button>
          </form>

          <div className="mt-6 flex items-baseline justify-between gap-3 border-t border-border pt-4">
            <p className="num text-[length:var(--text-micro)] text-ink-soft">
              {DEMO_CREDENTIALS.username} / {DEMO_CREDENTIALS.password}
            </p>
            <button
              type="button"
              onClick={handleDemoSignIn}
              disabled={submitting}
              className="text-link shrink-0 text-[length:var(--text-micro)] disabled:pointer-events-none disabled:opacity-50"
            >
              {submitting ? 'กำลังเข้า…' : 'ใช้บัญชีนี้'}
            </button>
          </div>
        </div>
      </main>

      <footer className="flex flex-col gap-1 text-[length:var(--text-micro)] text-ink-soft sm:flex-row sm:items-center sm:justify-between">
        <span className="num">{metaLine ?? '—'}</span>
        <span>{RAW_CSV_NAME} · ข้อมูลยอดขายและพฤติกรรมลูกค้า</span>
      </footer>
    </div>
  )
}
