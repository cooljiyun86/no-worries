# Project memory

## Product intent & audience

- 할 일(Todo) 목록 앱: 카드 기반으로 할 일을 추가하고 완료 상태를 토글하는 기능.
- 사용자는 한국어로 소통. 한국어 UI/응답이 기본.

## Brand personality & voice

- 다크 테마 기반의 깔끔하고 모던한 개발자 친화적 톤(확정 아님, 초기 화면에서 추론).

## Visual design & UX direction

- Tailwind CSS 4 사용, `@tailwindcss/vite` 플러그인 방식으로 스타일링 구성.
- 다크 배경 + 중립적(neutral) 색조, 커스텀 폰트 기본 테마를 `src/index.css`에서 설정.
- 카드 형태의 UI(`TodoCard`)와 리스트 레이아웃 중심의 화면 구성.

## Decisions, constraints & rationale

- 스택: Vite + React + TypeScript + Tailwind CSS 4 (`@tailwindcss/vite` 플러그인).
- `vite.config.ts`에 플러그인 연결, `src/index.css`에서 `@import "tailwindcss"`로 로드.
- `App.tsx`는 중복 없이 정리: `TodoCard` 컴포넌트 재사용, 상태 로직(추가/토글)과 뷰 분리.
- 검증 기준: 빌드 + 타입 검사 통과, 생성된 CSS(약 7.8kB)로 Tailwind 적용 확인.
- 프로젝트는 원래 빈 폴더에서 시작해 기본 구조를 새로 잡았음.

## Open questions & assumptions

- 다크 테마/색조가 사용자의 명시적 요구인지 아니면 초기 구현 선택인지 미확정.
- 할 일 데이터의 영속화(로컬 스토리지 등)나 백엔드 연동 요구는 아직 없음.
- 인증 요구사항 없음; 추후 보안 저장소 요구 발생 시 참조만 기록할 것.