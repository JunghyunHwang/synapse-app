import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getMeeting } from '../data/meetings'

// 회의록 상세 페이지 (/projects/:projectId/meetings/:meetingId)
// 백엔드가 안건별로 파싱해 주는 sections 를 안건 하나당 카드 하나로 렌더링한다.
// (구 버전 회의록이라 sections 가 비어있으면 rawSummary(.md 원문) 전체를 그대로 보여준다.)
export function MeetingPage() {
  const { projectId = '', meetingId = '' } = useParams()
  const { hash } = useLocation()

  const { data: meeting, isLoading, error } = useQuery({
    queryKey: ['meeting', projectId, meetingId],
    queryFn: () => getMeeting(projectId, meetingId),
  })

  // 데이터가 준비되면 카드가 부드럽게 나타나는 효과 (sample.html 의 IntersectionObserver)
  useReveal(!!meeting)

  // URL에 #agenda-3 같은 해시가 있어도, 카드가 비동기로 로드되기 전엔 브라우저가
  // 스크롤할 대상을 못 찾아 그냥 지나간다. 데이터가 준비된 뒤 직접 한 번 더 스크롤해준다.
  useScrollToHash(!!meeting, hash)

  if (isLoading) {
    return (
      <div className="page">
        <BackLink projectId={projectId} />
        <p className="state-msg">불러오는 중...</p>
      </div>
    )
  }

  if (error || !meeting) {
    return (
      <div className="page">
        <BackLink projectId={projectId} />
        <p className="state-msg">회의록을 찾을 수 없습니다.</p>
      </div>
    )
  }

  const hasSections = meeting.sections.length > 0

  return (
    <div className="page page-meeting">
      <BackLink projectId={projectId} />

      <header className="page-head reveal">
        <div className="eyebrow"><span className="dot" />회의록 · {meeting.date}</div>
        <h1 className="title">{meeting.title}</h1>
      </header>

      <div className="meeting-layout">
        <div className="meeting-main">
          {hasSections ? (
            meeting.sections.map((section, i) => (
              <article key={i} id={`agenda-${i + 1}`} className="card reveal">
                <div className="card-top">
                  <span className="chip grey">안건 {String(i + 1).padStart(2, '0')}</span>
                  {section.timestampRange && (
                    <span className="chip mono">{section.timestampRange}</span>
                  )}
                </div>
                <div className="card-head">
                  <span className="num">{String(i + 1).padStart(2, '0')}</span>
                  <h2>{section.title}</h2>
                </div>
                <hr className="div" />
                <div className="markdown-body">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{section.content}</ReactMarkdown>
                </div>
              </article>
            ))
          ) : (
            <article className="card reveal markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{meeting.rawSummary}</ReactMarkdown>
            </article>
          )}
        </div>

        {/* 넓은 화면(≥1180px)에서만 표시되는 안건 목차 — 좁은 화면에서는 index.css 에서 숨긴다. */}
        {hasSections && (
          <nav className="agenda-toc reveal" aria-label="목차">
            <div className="toc-label">목차</div>
            <ol>
              {meeting.sections.map((section, i) => (
                <li key={i}>
                  <a href={`#agenda-${i + 1}`}>
                    <span className="toc-n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="toc-t">{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>

      <div className="endmark">{meeting.date} 회의록 끝</div>
    </div>
  )
}

function BackLink({ projectId }: { projectId: string }) {
  return (
    // 넓은 화면(index.css 의 1300px 이상)에서는 아이콘만 남은 채 사이드바 옆에 고정되므로,
    // 화살표는 장식용으로 숨기고 링크 자체에 접근성 라벨을 붙인다.
    <Link
      to={`/projects/${projectId}`}
      className="back-link is-sticky"
      aria-label="회의록 목록으로 돌아가기"
    >
      <span aria-hidden="true">←</span>
      <span className="back-link-text">회의록 목록</span>
    </Link>
  )
}

// URL 해시(#agenda-3)로 들어온 진입을 처리하는 훅.
// 최초 진입 시 브라우저의 자동 앵커 스크롤은 데이터가 로드되기 전(카드가 아직 DOM에 없을 때)
// 딱 한 번 시도되고 실패하므로, 카드가 실제로 렌더링된 뒤(ready=true) 한 번 더 스크롤해준다.
// behavior 를 지정하지 않아 html 의 scroll-behavior(및 prefers-reduced-motion 예외)를 그대로 따른다.
function useScrollToHash(ready: boolean, hash: string) {
  useEffect(() => {
    if (!ready || !hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [ready, hash])
}

// sample.html 의 reveal 애니메이션을 React 로 옮긴 훅.
// meeting 데이터가 준비되면 .reveal 요소들을 관찰해 화면에 들어올 때 .in 을 붙인다.
function useReveal(ready: boolean) {
  useEffect(() => {
    if (!ready) return
    const els = document.querySelectorAll('.reveal:not(.in)')
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        })
      },
      { threshold: 0.08 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [ready])
}
