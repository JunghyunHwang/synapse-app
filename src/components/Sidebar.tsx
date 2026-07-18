import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { createProject, getProjects } from '../data/meetings'

// 좌측 내비게이션 사이드바의 "내용".
// 껍데기(펼침/접힘 상태·레이아웃)는 AppLayout 이 담당하고, 여기서는
// 무엇을 보여줄지(프로젝트 목록·사용자·로그아웃)만 그린다.
//
// 참고: 전역 스타일과의 충돌을 피하려고 이 내비 사이드바는 전부 `.app-*` 클래스를 쓴다.
export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean
  onToggle: () => void
}) {
  const navigate = useNavigate()
  const { userName, signOut } = useAuth()
  const queryClient = useQueryClient()

  // 프로젝트 목록은 실제 백엔드 API(getProjects → GET /api/projects)에서 가져온다.
  // TanStack Query 로 캐시되므로 페이지를 오가도 다시 요청하지 않는다.
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  })

  // 프로젝트 생성. 성공하면 ['projects'] 캐시를 무효화해 목록이 자동 갱신된다.
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const createMutation = useMutation({
    mutationFn: (n: string) => createProject(n),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setName('')
      setAdding(false)
    },
  })

  return (
    <nav className={`app-sidebar${collapsed ? ' collapsed' : ''}`} aria-label="프로젝트 내비게이션">
      {/* 상단: 접기/펼치기 토글 */}
      <div className="app-sidebar-head">
        <button
          type="button"
          className="app-sidebar-toggle"
          onClick={onToggle}
          aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          title={collapsed ? '펼치기' : '접기'}
        >
          {/* 햄버거/화살표 대신 간단한 겹선 아이콘 */}
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        {!collapsed && <span className="app-sidebar-title">프로젝트</span>}
      </div>

      {/* 새 프로젝트 추가 (펼친 상태에서만) */}
      {!collapsed && (
        <div className="app-newproj">
          {adding ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const n = name.trim()
                if (n) createMutation.mutate(n)
              }}
            >
              <input
                className="app-newproj-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="프로젝트 이름"
                autoFocus
              />
              <div className="app-newproj-actions">
                <button
                  type="submit"
                  className="app-newproj-add"
                  disabled={!name.trim() || createMutation.isPending}
                >
                  {createMutation.isPending ? '추가 중...' : '추가'}
                </button>
                <button
                  type="button"
                  className="app-newproj-cancel"
                  onClick={() => {
                    setAdding(false)
                    setName('')
                  }}
                >
                  취소
                </button>
              </div>
              {createMutation.isError && (
                <p className="app-newproj-err">추가 실패: {String(createMutation.error)}</p>
              )}
            </form>
          ) : (
            <button type="button" className="app-newproj-toggle" onClick={() => setAdding(true)}>
              + 새 프로젝트
            </button>
          )}
        </div>
      )}

      {/* 프로젝트 목록: 클릭 시 /projects/:id 로 "페이지 이동" */}
      <ul className="app-nav-list">
        {projects?.map((p) => (
          <li key={p.id}>
            <NavLink
              to={`/projects/${p.id}`}
              className={({ isActive }) => `app-nav-item${isActive ? ' active' : ''}`}
              // 접힌 상태에선 이름이 안 보이므로 title 로 툴팁 제공
              title={collapsed ? p.name : undefined}
            >
              {/* 접힘: 머리글자 아이콘 / 펼침: 전체 이름 */}
              <span className="app-nav-icon" aria-hidden>{p.name.charAt(0)}</span>
              {!collapsed && <span className="app-nav-label">{p.name}</span>}
            </NavLink>
          </li>
        ))}
      </ul>

      {/* 하단: 로그인 사용자 + 로그아웃 (기존 useAuth 그대로 사용) */}
      <div className="app-sidebar-foot">
        {userName && (
          <div className="app-user" title={collapsed ? userName : undefined}>
            <span className="app-user-avatar" aria-hidden>{userName.charAt(0).toUpperCase()}</span>
            {!collapsed && <span className="app-user-name">{userName}</span>}
          </div>
        )}
        <button
          type="button"
          className="app-logout"
          onClick={() => {
            signOut()
            navigate('/login', { replace: true })
          }}
          title={collapsed ? '로그아웃' : undefined}
          aria-label="로그아웃"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
            <path d="M6 2H3v12h3M10 11l3-3-3-3M13 8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
          {!collapsed && <span>로그아웃</span>}
        </button>
      </div>
    </nav>
  )
}
