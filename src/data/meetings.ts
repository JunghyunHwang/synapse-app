// ============================================================
// 도메인 데이터 계층.
//
// 화면(페이지)이 쓰는 타입과, 백엔드 API 를 호출해 그 타입으로
// 변환해 주는 get* 함수들을 모아둔 곳이다.
// 페이지는 백엔드 DTO(숫자 id, ISO 날짜 등)를 직접 몰라도 되고,
// 백엔드 응답 모양이 바뀌면 이 파일만 고치면 된다.
//
// 프로젝트·회의록 모두 실제 백엔드 API 에 연결돼 있다.
// (회의록 상세는 백엔드가 안건별로 파싱해 주는 sections 를 안건 카드로 렌더링한다.
//  sections 가 비어있으면 rawSummary(.md 원문)를 그대로 마크다운으로 보여준다.)
// ============================================================

import { fetchMeeting, fetchMeetings, fetchMeetingSections, fetchProjects, postProject } from '../api'
import type { MeetingDetailDto, MeetingSectionDto, MeetingSummaryDto, SectionKeywordDto } from '../api'

export interface Project {
  id: string
  name: string
  description?: string
}

// 회의록 목록의 한 항목 (가벼운 요약)
export interface MeetingListItem {
  id: string
  projectId: string
  title: string
  date: string // 화면 표기용 "2026.07.01"
}

// 안건 카드 한 장 — 회의록 상세 화면에서 안건 하나를 카드로 그리는 데 쓰인다.
export interface MeetingAgendaSection {
  title: string
  content: string // 해당 안건 본문(마크다운)
  timestampRange?: string
}

// 회의록 상세 — sections 가 안건별 카드의 소스, rawSummary 는 sections 가 비어있을 때의 폴백.
export interface MeetingDetail extends MeetingListItem {
  rawSummary: string
  createdAt: string
  sections: MeetingAgendaSection[]
}

// keyword 검색 결과 한 건 — 키워드를 포함한 안건 섹션.
export interface MeetingSearchResult {
  meetingTitle: string
  content: string
  meetingUrl: string
}

// ------------------------------------------------------------
// 변환 헬퍼 (백엔드 DTO → 화면 타입)
// ------------------------------------------------------------

// 백엔드 LocalDate("2026-07-01") 를 화면 표기 "2026.07.01" 로.
function formatDate(isoDate: string): string {
  return isoDate.replaceAll('-', '.')
}

function toListItem(dto: MeetingSummaryDto): MeetingListItem {
  return {
    id: String(dto.meetingId),
    projectId: String(dto.projectId),
    title: dto.title,
    date: formatDate(dto.meetingDate),
  }
}

function toSection(dto: MeetingSectionDto): MeetingAgendaSection {
  return {
    title: dto.agendaTitle,
    content: dto.content,
    timestampRange: dto.timestampRange ?? undefined,
  }
}

function toSearchResult(dto: SectionKeywordDto): MeetingSearchResult {
  return {
    meetingTitle: dto.meetingTitle,
    content: dto.content,
    meetingUrl: dto.meetingUrl,
  }
}

function toDetail(dto: MeetingDetailDto): MeetingDetail {
  return {
    ...toListItem(dto),
    rawSummary: dto.rawSummary,
    createdAt: dto.createdAt,
    sections: dto.sections.map(toSection),
  }
}

// ------------------------------------------------------------
// 프로젝트
// ------------------------------------------------------------

export async function getProjects(): Promise<Project[]> {
  const list = await fetchProjects()
  return list.map((p) => ({ id: String(p.id), name: p.name }))
}

export async function getProject(projectId: string): Promise<Project | undefined> {
  return (await getProjects()).find((p) => p.id === projectId)
}

// 프로젝트 생성 후, 프론트에서 쓰는 Project 형태로 변환해 돌려준다(id 는 문자열로 통일).
export async function createProject(name: string): Promise<Project> {
  const created = await postProject(name)
  return { id: String(created.id), name: created.name }
}

// ------------------------------------------------------------
// 회의록
// ------------------------------------------------------------

// 프로젝트의 회의록 목록. 정렬(최신순, 날짜 내림차순)은 백엔드가 기본으로 처리하므로
// 여기서는 응답 순서를 그대로 유지한 채 화면 타입으로 변환만 한다.
export async function getMeetingsByProject(projectId: string): Promise<MeetingListItem[]> {
  const list = await fetchMeetings(projectId)
  return list.map(toListItem)
}

// 회의록 상세. 목록과 달리 rawSummary(.md 원문) 까지 포함한다.
export async function getMeeting(projectId: string, meetingId: string): Promise<MeetingDetail> {
  const dto = await fetchMeeting(projectId, meetingId)
  return toDetail(dto)
}

// 프로젝트 내 회의록 안건 섹션을 keyword 로 검색.
export async function searchMeetingSections(projectId: string, keyword: string): Promise<MeetingSearchResult[]> {
  const list = await fetchMeetingSections(projectId, keyword)
  return list.map(toSearchResult)
}
