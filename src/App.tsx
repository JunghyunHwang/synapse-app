import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'
import { HomePage } from './pages/HomePage'
import { ProjectPage } from './pages/ProjectPage'
import { MeetingPage } from './pages/MeetingPage'

// 라우팅
//  /login                                    로그인 (공개)
//  /                                         홈(환영) · 사이드바에서 프로젝트 선택  ┐
//  /projects/:projectId                      회의록 목록                          │ 로그인 필요
//  /projects/:projectId/meetings/:meetingId  안건별 정리 회의록                    ┘
//  로그인 후에는 AppLayout(좌측 사이드바)이 아래 모든 페이지를 감싼다.
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/projects/:projectId" element={<ProjectPage />} />
            <Route path="/projects/:projectId/meetings/:meetingId" element={<MeetingPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
