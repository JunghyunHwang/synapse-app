import { useCallback, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'

const COLLAPSED_KEY = 'synapse_sidebar_collapsed'
const NARROW_QUERY = '(max-width: 860px)'

// 로그인된 모든 페이지를 감싸는 영속 레이아웃.
// 좌측에 사이드바를, 우측 본문에 <Outlet/>(현재 라우트의 페이지)을 둔다.
// 이 컴포넌트는 라우트가 바뀌어도 언마운트되지 않으므로,
// 접힘/펼침 상태가 페이지 이동 후에도 그대로 유지된다.
export function AppLayout() {
  // 사용자가 명시적으로 접었는지 여부. localStorage 에서 한 번만 읽어 첫 렌더에 반영(깜빡임 없음).
  const [collapsed, setCollapsed] = useState<boolean>(
    () => localStorage.getItem(COLLAPSED_KEY) === 'true',
  )

  // 데스크톱 우선: 좁은 화면에선 사용자의 저장값과 무관하게 아이콘 레일로 자동 축소.
  // (저장값은 건드리지 않고, 화면이 좁은 동안만 표시를 덮어쓴다.)
  const [narrow, setNarrow] = useState<boolean>(
    () => typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches,
  )

  useEffect(() => {
    const mql = window.matchMedia(NARROW_QUERY)
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem(COLLAPSED_KEY, String(next)) // 새로고침에도 유지
      return next
    })
  }, [])

  // 실제로 화면에 반영할 접힘 상태 = 사용자가 접었거나 OR 화면이 좁을 때.
  const effectiveCollapsed = collapsed || narrow

  return (
    <div className={`app-layout${effectiveCollapsed ? ' collapsed' : ''}`}>
      <Sidebar collapsed={effectiveCollapsed} onToggle={toggle} />
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
