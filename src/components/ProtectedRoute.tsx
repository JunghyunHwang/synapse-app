import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { AppLayout } from './AppLayout'

// 로그인하지 않은 사용자는 /login 으로 보낸다.
// 로그인한 경우 좌측 사이드바가 있는 AppLayout 으로 하위 페이지를 감싼다.
// (예전에는 여기서 상단 바 + 로그아웃을 그렸지만, 이제 그 역할은 사이드바 하단으로 옮겼다.)
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    // 로그인 후 원래 가려던 곳으로 되돌리기 위해 현재 위치를 넘긴다.
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <AppLayout />
}
