import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getMemos, createMemo } from './api'

/**
 * 메모 목록을 보여주고, 새 메모를 추가하는 컴포넌트.
 * - useQuery   : 서버에서 목록을 "읽기"
 * - useMutation: 서버에 "쓰기"(생성) 후, 목록을 자동 갱신
 * - useState   : 입력창 글자를 담는 로컬 상태
 */
export function Memos() {
  const queryClient = useQueryClient()
  const [text, setText] = useState('') // 입력창에 지금 타이핑 중인 글자

  // 목록 읽기
  const { data: memos, isLoading, error } = useQuery({
    queryKey: ['memos'],
    queryFn: getMemos,
  })

  // 생성하기
  const mutation = useMutation({
    mutationFn: createMemo,
    onSuccess: () => {
      // 생성 성공 -> 'memos' 쿼리를 무효화하면 React Query가 목록을 자동으로 다시 불러온다
      queryClient.invalidateQueries({ queryKey: ['memos'] })
      setText('') // 입력창 비우기
    },
  })

  return (
    <div>
      <h2>메모 (useQuery + useMutation 연습)</h2>

      <form
        onSubmit={(e) => {
          e.preventDefault() // 폼 기본 동작(새로고침) 막기
          if (text.trim()) mutation.mutate(text.trim()) // 생성 실행
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="메모 입력..."
        />
        <button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? '추가 중...' : '추가'}
        </button>
      </form>

      {isLoading && <p>불러오는 중...</p>}
      {error && <p style={{ color: 'crimson' }}>에러: {String(error)}</p>}
      <ul>
        {memos?.map((m) => (
          // 목록을 그릴 땐 각 항목에 고유한 key 가 필요하다 (React가 항목을 구분하려고)
          <li key={m.id}>{m.content}</li>
        ))}
      </ul>
    </div>
  )
}
