// API 호출 공통 모듈.
// dev: BASE='/api' -> Vite proxy가 백엔드로 전달 (CORS 없음)
// prod: BASE='https://api.내도메인.com' 처럼 .env로 주입 -> 백엔드 직접 호출 (CORS 필요)
const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api'

export async function getHealth(): Promise<string> {
  const res = await fetch(`${BASE}/health`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

// 백엔드 Memo 와 짝이 맞는 타입. 서버가 주는 JSON 모양을 TS 로 적어둔 것.
export interface Memo {
  id: number
  content: string
  createdAt: string
}

// 메모 목록 조회 (GET /memos)
export async function getMemos(): Promise<Memo[]> {
  const res = await fetch(`${BASE}/memos`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// 메모 생성 (POST /memos, 본문 { content })
export async function createMemo(content: string): Promise<Memo> {
  const res = await fetch(`${BASE}/memos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
