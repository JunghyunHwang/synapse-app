// 홈 (/) — 로그인 직후 첫 화면.
// 프로젝트 목록은 이제 좌측 사이드바에 항상 보이므로, 여기서는
// 카드 그리드를 반복하지 않고 간단한 환영/안내만 보여준다.
export function HomePage() {
  return (
    <div className="page">
      <div className="welcome reveal in">
        <div className="eyebrow"><span className="dot" />SYNAPSE · 회의록 아카이브</div>
        <h1 className="title">환영합니다</h1>
        <p className="lede">
          왼쪽 사이드바에서 <b>프로젝트</b>를 선택하면 해당 프로젝트의 <b>회의록 목록</b>을 볼 수 있습니다.
          각 회의록은 안건별로 배경·주요 내용·결정사항 단위로 정리되어 있습니다.
        </p>
      </div>
    </div>
  )
}
