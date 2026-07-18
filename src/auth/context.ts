import { createContext, useContext } from 'react'
import type { LoginRequest } from '../api'

// 인증 상태. 실제 토큰(JWT)은 HttpOnly 쿠키에 있어 JS 로 접근하지 않는다.
// 프론트는 로그인 사용자(userName)와 로그인 여부(isAuthenticated)만 들고 있다.
export interface AuthState {
  userName: string | null
  isAuthenticated: boolean
  signIn: (req: LoginRequest) => Promise<void>
  signOut: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 는 <AuthProvider> 안에서만 사용할 수 있습니다')
  return ctx
}
