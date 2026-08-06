const BASE = import.meta.env.VITE_API_BASE_URL || '/api'

export interface LoginRequest {
  userId: string
  password: string
}
export interface LoginResponse {
  userId: string
  role: string
}

// 백엔드는 상태변경 요청(POST 등)에 X-XSRF-TOKEN 헤더를 요구한다(CSRF 방어, 현재 켜져 있음).
// XSRF-TOKEN 쿠키(HttpOnly=false)를 JS가 읽어 헤더로 되돌려보내는 double-submit 패턴.
// 쿠키가 없으면 GET /api/auth/csrf 를 한 번 호출해 204 + Set-Cookie 로 받아온 뒤 읽는다.
function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

async function ensureCsrfToken(): Promise<string> {
  let token = readCookie('XSRF-TOKEN')
  if (!token) {
    await fetch(`${BASE}/auth/csrf`, { credentials: 'include' })
    token = readCookie('XSRF-TOKEN')
  }
  return token ?? ''
}

// 로그인. 실제로는 백엔드 POST /auth/login 을 호출한다(백엔드 준비 후 동작).
// 백엔드 준비 전 화면 테스트용으로 VITE_AUTH_MOCK=true 이면 목 로그인으로 동작한다.
export async function login(req: LoginRequest): Promise<LoginResponse> {
  if (import.meta.env.VITE_AUTH_MOCK === 'true') {
    if (!req.userId || !req.password) throw new Error('아이디와 비밀번호를 입력하세요')
    await new Promise((resolve) => setTimeout(resolve, 400)) // 네트워크 흉내
    return { userId: req.userId, role: 'USER' }
  }

  const csrfToken = await ensureCsrfToken()
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': csrfToken },
    credentials: 'include', // 백엔드가 내려주는 인증 쿠키(JWT)를 저장/전송하기 위함
    body: JSON.stringify(req),
  })

  if (res.status === 401) throw new Error('아이디 또는 비밀번호가 올바르지 않습니다')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// 로그아웃. 백엔드 POST /auth/logout 이 인증 쿠키(JWT)를 빈 값+만료로 덮어써 지운다.
// 상태변경 POST 이므로 CSRF 토큰이 필요하고, 쿠키를 지우려면 credentials 도 실어야 한다.
export async function logout(): Promise<void> {
  if (import.meta.env.VITE_AUTH_MOCK === 'true') return

  const csrfToken = await ensureCsrfToken()
  const res = await fetch(`${BASE}/auth/logout`, {
    method: 'POST',
    headers: { 'X-XSRF-TOKEN': csrfToken },
    credentials: 'include',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

// 백엔드 Memo 와 짝이 맞는 타입. 서버가 주는 JSON 모양을 TS 로 적어둔 것.
export interface Memo {
  id: number
  content: string
  createdAt: string
}

// 메모 목록 조회 (GET /memos)
export async function getMemos(): Promise<Memo[]> {
  const res = await fetch(`${BASE}/memos`, { credentials: 'include' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// 메모 생성 (POST /memos, 본문 { content })
export async function createMemo(content: string): Promise<Memo> {
  const csrfToken = await ensureCsrfToken()
  const res = await fetch(`${BASE}/memos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': csrfToken },
    credentials: 'include',
    body: JSON.stringify({ content }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// ---- 회의록 API (백엔드 /api/projects/{projectId}/meetings) ----
// 백엔드는 회의록을 두 가지 모양으로 내려준다.
//  - 목록(MeetingResponse):       가벼운 요약 { meetingId, projectId, title, meetingDate }
//  - 상세(MeetingDetailResponse): 위 + rawSummary(업로드한 .md 원문 전체) + createdAt + sections
// 상세 화면은 sections(안건별로 파싱된 구조)를 안건 카드로 렌더링한다.
// (sections 가 비어있는 경우를 대비해 rawSummary 도 함께 내려받아 폴백으로 쓴다.)
export interface MeetingSummaryDto {
  meetingId: number
  projectId: number
  title: string
  meetingDate: string // ISO date "2026-07-01" (백엔드 LocalDate)
}

export interface MeetingSectionDto {
  agendaTitle: string
  content: string // 해당 안건의 본문(마크다운) — 배경/주요 내용/결정 사항/주요 대화 등을 포함
  timestampRange: string | null // 원본 대화 시간대, 예: "00:15-02:57"
  sortOrder: number
}

export interface MeetingDetailDto extends MeetingSummaryDto {
  rawSummary: string // 업로드한 회의록 .md 원문
  createdAt: string // ISO datetime (백엔드 LocalDateTime)
  sections: MeetingSectionDto[] // 안건별로 파싱된 섹션(정렬된 상태로 내려옴)
}

// 프로젝트의 회의록 목록 (GET /projects/{projectId}/meetings).
// 백엔드가 로그인 사용자 소유 프로젝트인지 검증하고, 아니면 404.
export async function fetchMeetings(projectId: string): Promise<MeetingSummaryDto[]> {
  const res = await fetch(`${BASE}/projects/${projectId}/meetings`, { credentials: 'include' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// 회의록 상세 (GET /projects/{projectId}/meetings/{meetingId}).
export async function fetchMeeting(projectId: string, meetingId: string): Promise<MeetingDetailDto> {
  const res = await fetch(`${BASE}/projects/${projectId}/meetings/${meetingId}`, {
    credentials: 'include',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// 검색 결과(SectionKeywordResponse) 한 건 — keyword 를 포함한 안건 섹션 하나.
export interface SectionKeywordDto {
  meetingTitle: string
  content: string
  meetingUrl: string
}

// 안건 섹션 키워드 검색 (GET /projects/{projectId}/meetings?keyword=...).
export async function fetchMeetingSections(projectId: string, keyword: string): Promise<SectionKeywordDto[]> {
  const res = await fetch(`${BASE}/projects/${projectId}/meetings?keyword=${encodeURIComponent(keyword)}`, {
    credentials: 'include',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// md 회의록 파일 업로드 (POST /projects/{projectId}/meetings, multipart/form-data).
// 주의: Content-Type 을 직접 지정하지 않는다 — FormData 를 넘기면 브라우저가
//       'multipart/form-data; boundary=...' 를 자동으로 붙여준다. 직접 넣으면 boundary 가 빠져 깨진다.
// 백엔드는 파싱 후 저장하고 201 + MeetingResponse 를 돌려준다(방금 만든 회의록 요약).
export async function uploadMeetingFile(projectId: string, file: File): Promise<MeetingSummaryDto> {
  const csrfToken = await ensureCsrfToken()
  const form = new FormData()
  form.append('file', file) // 백엔드 @RequestParam("file") 와 필드명 일치

  const res = await fetch(`${BASE}/projects/${projectId}/meetings`, {
    method: 'POST',
    headers: { 'X-XSRF-TOKEN': csrfToken }, // Content-Type 은 넣지 않음
    credentials: 'include',
    body: form,
  })
  if (!res.ok) throw new Error(`업로드 실패: HTTP ${res.status}`)
  return res.json()
}

// ---- 프로젝트 API (백엔드 /api/projects) ----
// 백엔드 ProjectResponse 와 짝이 맞는 타입.
export interface ProjectDto {
  id: number
  name: string
  createdAt: string
}

// 내 프로젝트 목록 (GET /projects). 백엔드가 로그인 사용자 소유분만 내려준다.
export async function fetchProjects(): Promise<ProjectDto[]> {
  const res = await fetch(`${BASE}/projects`, { credentials: 'include' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// 프로젝트 생성 (POST /projects, 본문 { projectName }). 상태변경이라 CSRF 토큰 필요.
export async function postProject(projectName: string): Promise<ProjectDto> {
  const csrfToken = await ensureCsrfToken()
  const res = await fetch(`${BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': csrfToken },
    credentials: 'include',
    body: JSON.stringify({ projectName }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
