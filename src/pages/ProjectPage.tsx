import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  getProject,
  getMeetingsByProject,
  searchMeetingSections,
  type MeetingListItem,
  type MeetingSearchResult,
} from '../data/meetings'
import { uploadMeetingFile } from '../api'

// 회의록 목록 페이지 (/projects/:projectId)
// 선택한 프로젝트의 회의록을 최신순으로 나열하고, 누르면 상세로 이동한다.
export function ProjectPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
  })

  const { data: meetings, isLoading, error } = useQuery({
    queryKey: ['meetings', projectId],
    queryFn: () => getMeetingsByProject(projectId),
  })

  if (!loadingProject && !project) {
    return (
      <div className="page">
        <Link to="/" className="back-link">← 프로젝트 목록</Link>
        <p className="state-msg">해당 프로젝트를 찾을 수 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="crumbs reveal in">
        <Link to="/">프로젝트</Link>
        <span className="sep">/</span>
        <span>{project?.name ?? '…'}</span>
      </div>

      <header className="page-head reveal in">
        <div className="eyebrow"><span className="dot" />회의록 목록</div>
        <h1 className="title">{project?.name}</h1>
        {project?.description && <p className="lede">{project.description}</p>}
      </header>

      <div className="list-toolbar reveal in">
        <div className="search-box search-trigger" onClick={() => setSearchOpen(true)}>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
            <circle cx="7" cy="7" r="5.2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M11 11l3.3 3.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="회의록 검색"
            readOnly
            onFocus={() => setSearchOpen(true)}
          />
        </div>
        <button type="button" className="new-meeting-btn" onClick={() => setUploadOpen(true)}>
          + 새 회의록 업로드
        </button>
      </div>

      {isLoading && <p className="state-msg">불러오는 중...</p>}
      {error && <p className="state-msg">회의록을 불러오지 못했습니다: {String(error)}</p>}

      {meetings && meetings.length === 0 && (
        <div className="empty-note">아직 등록된 회의록이 없습니다.</div>
      )}

      <div className="meeting-list">
        {meetings?.map((m) => (
          <MeetingCard key={m.id} meeting={m} onOpen={() => navigate(`/projects/${projectId}/meetings/${m.id}`)} />
        ))}
      </div>

      {uploadOpen && <UploadModal projectId={projectId} onClose={() => setUploadOpen(false)} />}
      {searchOpen && <SearchModal projectId={projectId} onClose={() => setSearchOpen(false)} />}
    </div>
  )
}

// 업로드 바를 감싸는 모달. 오버레이 클릭·ESC·닫기 버튼으로 닫힌다.
function UploadModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    // 모달이 떠 있는 동안 뒤 배경 스크롤 방지
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="회의록 업로드"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>회의록 업로드</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>
        <MeetingUpload projectId={projectId} onUploaded={onClose} />
      </div>
    </div>
  )
}

// md 파일을 골라 백엔드로 업로드하는 바. 업로드가 성공하면 onUploaded 로 모달을 닫는다.
function MeetingUpload({ projectId, onUploaded }: { projectId: string; onUploaded: () => void }) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)

  const mutation = useMutation({
    mutationFn: (f: File) => uploadMeetingFile(projectId, f),
    onSuccess: () => {
      // 업로드가 성공하면 회의록 목록 캐시를 무효화해 방금 올린 회의록이 바로 보이게 한다.
      queryClient.invalidateQueries({ queryKey: ['meetings', projectId] })
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      onUploaded()
    },
  })

  return (
    <div className="upload-bar">
      <input
        ref={inputRef}
        type="file"
        accept=".md,text/markdown"
        hidden
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button type="button" className="upload-pick" onClick={() => inputRef.current?.click()}>
        파일 선택
      </button>
      <span className="upload-file mono">{file ? file.name : '선택된 .md 파일 없음'}</span>
      <button
        type="button"
        className="upload-btn"
        disabled={!file || mutation.isPending}
        onClick={() => file && mutation.mutate(file)}
      >
        {mutation.isPending ? '업로드 중...' : '업로드'}
      </button>
      {mutation.isError && <span className="upload-status err">{String(mutation.error)}</span>}
    </div>
  )
}

// 검색 모달 — 입력창 바로 아래에서 keyword 를 포함한 안건 섹션들을 실시간으로 보여준다.
// 결과를 클릭하면 해당 회의록의 해당 안건(#agenda-N)으로 바로 이동한다.
function SearchModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')

  // 타이핑이 멎고 300ms 뒤에만 검색을 보내 매 입력마다 요청이 나가는 것을 막는다.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword.trim()), 300)
    return () => clearTimeout(timer)
  }, [keyword])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  const isSearching = debouncedKeyword.length > 0

  const { data: results, isLoading, error } = useQuery({
    queryKey: ['meeting-sections', projectId, debouncedKeyword],
    queryFn: () => searchMeetingSections(projectId, debouncedKeyword),
    enabled: isSearching,
  })

  const goToResult = (result: MeetingSearchResult) => {
    // meetingUrl 은 백엔드가 "/projects/{projectId}/meetings/{meetingId}#agenda-{sortOrder}" 형태로 내려준다.
    navigate(result.meetingUrl)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="회의록 검색"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>회의록 검색</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        <div className="search-box">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
            <circle cx="7" cy="7" r="5.2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M11 11l3.3 3.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            autoFocus
            type="text"
            className="search-input"
            placeholder="검색어를 입력하세요"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        <div className="search-modal-results">
          {!isSearching && <p className="state-msg">검색어를 입력하면 포함된 안건을 찾아드려요.</p>}
          {isSearching && isLoading && <p className="state-msg">검색 중...</p>}
          {isSearching && !!error && <p className="state-msg">검색에 실패했습니다: {String(error)}</p>}
          {isSearching && results && results.length === 0 && (
            <div className="empty-note">‘{debouncedKeyword}’를 포함한 내용을 찾지 못했습니다.</div>
          )}
          {results?.map((r, i) => (
            <SearchResultRow
              key={`${r.meetingTitle}-${i}`}
              result={r}
              keyword={debouncedKeyword}
              onSelect={() => goToResult(r)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// 검색 결과 한 줄 — content 전체 대신, keyword 앞뒤 50자만 잘라 보여준다(길면 어디 있는지 안 보이므로).
function SearchResultRow({
  result,
  keyword,
  onSelect,
}: {
  result: MeetingSearchResult
  keyword: string
  onSelect: () => void
}) {
  const { before, match, after } = buildSnippet(result.content, keyword)
  return (
    <button type="button" className="search-result-row" onClick={onSelect}>
      <div className="search-result-title">{result.meetingTitle}</div>
      <p className="search-result-snippet">
        {before}
        <mark>{match}</mark>
        {after}
      </p>
    </button>
  )
}

const SNIPPET_CONTEXT = 50

// keyword 가 등장하는 위치를 기준으로 앞뒤 SNIPPET_CONTEXT 자만 잘라낸다.
function buildSnippet(content: string, keyword: string): { before: string; match: string; after: string } {
  const idx = keyword ? content.toLowerCase().indexOf(keyword.toLowerCase()) : -1
  if (idx === -1) {
    const truncated = content.length > SNIPPET_CONTEXT * 2 ? content.slice(0, SNIPPET_CONTEXT * 2) + '…' : content
    return { before: truncated, match: '', after: '' }
  }
  const start = Math.max(0, idx - SNIPPET_CONTEXT)
  const end = Math.min(content.length, idx + keyword.length + SNIPPET_CONTEXT)
  return {
    before: (start > 0 ? '…' : '') + content.slice(start, idx),
    match: content.slice(idx, idx + keyword.length),
    after: content.slice(idx + keyword.length, end) + (end < content.length ? '…' : ''),
  }
}

function MeetingCard({ meeting, onOpen }: { meeting: MeetingListItem; onOpen: () => void }) {
  return (
    <div
      className="meeting-card reveal in"
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
    >
      <div className="mc-main">
        <div className="mc-top">
          <span className="chip">회의록</span>
          <span className="mc-date mono">{meeting.date}</span>
        </div>
        <h3>{meeting.title}</h3>
      </div>
      <span className="arrow" aria-hidden>
        <svg width="9" height="14" viewBox="0 0 9 14" fill="none">
          <path d="M1 1l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  )
}
