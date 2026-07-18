import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProject, getMeetingsByProject, type MeetingListItem } from '../data/meetings'
import { uploadMeetingFile } from '../api'

// 회의록 목록 페이지 (/projects/:projectId)
// 선택한 프로젝트의 회의록을 최신순으로 나열하고, 누르면 상세로 이동한다.
export function ProjectPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const [uploadOpen, setUploadOpen] = useState(false)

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
        {/* 검색은 아직 구현 전 — 자리만 잡아두고 비활성 처리. */}
        <div className="search-box">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
            <circle cx="7" cy="7" r="5.2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M11 11l3.3 3.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="회의록 검색 (준비 중)"
            disabled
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
