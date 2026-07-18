import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/context'

// 로그인 화면. 홈(/) 등 보호된 경로에 미인증 상태로 접근하면 여기로 온다.
export function LoginPage() {
  const { isAuthenticated, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // 로그인 후 원래 가려던 경로로 복귀 (없으면 홈)
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/'

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // 이미 로그인되어 있으면 로그인 화면을 건너뛴다.
  if (isAuthenticated) return <Navigate to="/" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn({ userId: username.trim(), password })
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card reveal in" onSubmit={onSubmit}>
        <div className="eyebrow"><span className="dot" />SYNAPSE · 회의록 아카이브</div>
        <h1 className="login-title">로그인</h1>

        <label className="field">
          <span className="field-label">아이디</span>
          <input
            className="field-input"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="아이디"
            autoFocus
          />
        </label>

        <label className="field">
          <span className="field-label">비밀번호</span>
          <input
            className="field-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
          />
        </label>

        {error && <p className="login-error">{error}</p>}

        <button className="login-btn" type="submit" disabled={busy}>
          {busy ? '확인 중...' : '로그인'}
        </button>
      </form>
    </div>
  )
}
