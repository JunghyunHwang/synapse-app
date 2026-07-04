import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getHealth } from './api'
import { Memos } from './Memos'
import './App.css'

function App() {
  // 백엔드 /health 를 호출해 프론트<->백 연결을 눈으로 확인하는 예시
  const { data, error, isLoading } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
  })

  // Part A: 가장 기본 상태(useState) 연습 — 버튼을 누르면 count 가 1씩 늘고,
  // 상태가 바뀌면 React 가 이 컴포넌트를 다시 그려서 숫자가 갱신된다.
  const [count, setCount] = useState(0)

  return (
    <div style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>Synapse</h1>

      <h2>Backend health check</h2>
      {isLoading && <p>확인 중...</p>}
      {error && <p style={{ color: 'crimson' }}>연결 실패: {String(error)}</p>}
      {data && <p style={{ color: 'green' }}>백엔드 응답: {data}</p>}

      <h2>카운터 (useState 연습)</h2>
      <button onClick={() => setCount(count + 1)}>클릭 수: {count}</button>

      <hr style={{ margin: '2rem 0' }} />

      <Memos />
    </div>
  )
}

export default App
