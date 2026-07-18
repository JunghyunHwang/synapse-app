import { useCallback, useState, type ReactNode } from 'react'
import { login as apiLogin, logout as apiLogout, type LoginRequest } from '../api'
import { AuthContext } from './context'

const USER_KEY = 'synapse_user'

// 인증 상태를 제공하는 Provider.
// 실제 인증 토큰(JWT)은 백엔드가 내려주는 HttpOnly 쿠키에 있어 JS 로는 읽을 수 없다.
// 따라서 프론트는 "로그인에 성공했다"는 사실(userId)만 localStorage 에 저장해
// 새로고침해도 로그인 상태로 보이게 한다. 실제 API 인가는 쿠키가 담당한다.
// (쿠키가 만료되면 보호 API 가 401 을 반환하므로, 추후 전역 401 처리에서 signOut 하면 된다.)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [userName, setUserName] = useState<string | null>(() => localStorage.getItem(USER_KEY))

  const signIn = useCallback(async (req: LoginRequest) => {
    const res = await apiLogin(req)
    localStorage.setItem(USER_KEY, res.userId)
    setUserName(res.userId)
  }, [])

  const signOut = useCallback(() => {
    // UI 로그아웃은 즉시 반영하고, 백엔드 세션 쿠키(JWT) 삭제는 best-effort 로 요청한다.
    // (네트워크 실패로 쿠키가 남으면 만료 전까지 유효하지만, 화면은 이미 로그아웃 상태)
    localStorage.removeItem(USER_KEY)
    setUserName(null)
    void apiLogout().catch(() => {})
  }, [])

  return (
    <AuthContext.Provider value={{ userName, isAuthenticated: !!userName, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
