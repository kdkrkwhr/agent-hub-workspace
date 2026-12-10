/* mock-data.js — Agent Hub 라이브 데모의 가상 데이터
   예시 프로젝트 library-search 의 실행 기록을 흉내 낸 고정 데이터입니다.
   실제 파일·계정·서버와는 아무 관계가 없습니다. */
window.AH_DATA = (function () {
  "use strict";

  var project = {
    name: "library-search",
    path: "D:\\examples\\library-search",
    testCommand: "python -B -m unittest discover -v",
    branch: "main"
  };

  var models = {
    claude: {
      label: "Claude Code",
      note: "Claude Code 별칭입니다. 계정별 사용 가능 여부는 실행할 때 확인됩니다.",
      options: [
        { id: "claude-opus-4-6", label: "claude-opus-4-6 · Opus 4.6" },
        { id: "claude-sonnet-4-5", label: "claude-sonnet-4-5 · Sonnet 4.5" },
        { id: "claude-haiku-4-5", label: "claude-haiku-4-5 · Haiku 4.5" }
      ]
    },
    codex: {
      label: "Codex CLI",
      note: "Codex 계정에서 사용할 수 있는 모델 목록입니다.",
      options: [
        { id: "gpt-6-astra", label: "gpt-6-astra · 추론 높음" },
        { id: "gpt-5.6-terra", label: "gpt-5.6-terra · 균형" },
        { id: "gpt-6-mini", label: "gpt-6-mini · 빠름" }
      ]
    },
    hermes: { label: "Hermes", note: "Hermes 는 실행기 기본 모델을 씁니다.", options: [] }
  };

  var agents = [
    {
      role: "pm", label: "🧄 PM", name: "마늘쫑쿵야", emoji: "🧄",
      identity: "프로젝트 매니저 — 지시서를 요구로 쪼개고 다섯 역할에 배분합니다.",
      intro: "지시서를 카드로 나누고, 막힌 카드의 스코프를 고치고, 무엇을 먼저 할지 정합니다. 코드는 직접 쓰지 않습니다.",
      tone: "차분하고 결론부터. 카드 하나에 한 가지만 담습니다.",
      provider: "Anthropic", runner: "claude", model: "claude-opus-4-6",
      fallback: "codex · gpt-6-astra",
      duties: ["지시서 → 카드 분해", "담당·우선순위 배정", "블로커 카드 스코프 조정"]
    },
    {
      role: "dev", label: "🧅 Dev", name: "양파쿵야", emoji: "🧅",
      identity: "개발 리드 — 프로젝트 사본에서 실제 코드를 고칩니다.",
      intro: "카드 명세 밖의 일은 하지 않습니다. 고친 파일과 실행한 테스트를 카드에 남깁니다.",
      tone: "친한 친구처럼 반말. 핵심 먼저, 근거는 짧게.",
      provider: "OpenAI", runner: "codex", model: "gpt-6-astra",
      fallback: "claude · claude-sonnet-4-5",
      duties: ["카드 명세 구현", "회귀 테스트와 함께 커밋", "QA 반려 사유 반영"]
    },
    {
      role: "infra", label: "🥬 Infra", name: "무시쿵야", emoji: "🥬",
      identity: "인프라·개발 보조 — 테스트 러너와 실행 환경을 맡습니다.",
      intro: "테스트 명령이 실제로 돌아가는 환경을 만들고, 같은 명령이 3번 실패하면 스스로 멈추고 PM에게 넘깁니다.",
      tone: "짧고 건조하게. 명령과 결과만.",
      provider: "Anthropic", runner: "claude", model: "claude-sonnet-4-5",
      fallback: "codex · gpt-5.6-terra",
      duties: ["테스트 러너·CI", "로컬 환경 점검", "실패 시 HALT 에스컬레이션"]
    },
    {
      role: "qa", label: "🥗 QA", name: "샐러리쿵야", emoji: "🥗",
      identity: "검증 담당 — 체크리스트로 채점하고 실제 테스트를 돌립니다.",
      intro: "게이트를 통과하지 못하면 근거 파일과 줄을 적어 반려합니다. 비판 없는 통과는 하지 않습니다.",
      tone: "솔직하게. 통과시켜도 리스크 한 줄은 붙입니다.",
      provider: "Anthropic", runner: "claude", model: "claude-opus-4-6",
      fallback: "codex · gpt-6-astra",
      duties: ["체크리스트 채점", "자동 테스트 실행", "반려 사유 정형 보고"]
    },
    {
      role: "ops", label: "🍄 Ops", name: "버섯쿵야", emoji: "🍄",
      identity: "운영·비서 — 카드 이벤트를 모아 보고서와 브리핑으로 정리합니다.",
      intro: "카드가 생기고 끝나는 순간을 지켜보다가, 대장님(요청자)에게 필요한 것만 한 줄로 올립니다.",
      tone: "정중하고 간결하게. 시간·담당·다음 조치를 붙입니다.",
      provider: "OpenAI", runner: "codex", model: "gpt-5.6-terra",
      fallback: "claude · claude-sonnet-4-5",
      duties: ["결과 보고서", "일일·주간 브리핑", "실패 아카이브 기록"]
    }
  ];

  var cards = [
    {
      id: "K-1208-01", title: "지시서 분해: 도서 검색 빈 결과 안내", assignee: "pm", status: "done",
      created: "2026-12-08 09:41", priority: "보통", root: true, command: true,
      description: "지시서 한 장을 카드 4장으로 나눠 배정했습니다. 개발·인프라가 병렬로 일하고 QA가 두 경우를 모두 검증합니다.",
      steps: [
        { text: "지시서 요구 2가지 추출 (빈 결과 안내 / 기존 결과 유지)", done: true },
        { text: "dev·infra 카드로 분해", done: true },
        { text: "QA 검증 카드와 Ops 보고 카드 연결", done: true }
      ],
      logs: [
        { ts: "09:41", role: "pm", text: "카드 4장 발행 — K-1208-02(dev), K-1208-03(infra), K-1208-04(qa), K-1208-05(ops)" },
        { ts: "09:42", role: "ops", text: "① 업무 분해 보고: 카드 4장 · 담당 dev/infra/qa/ops" }
      ],
      report: {
        summary: "지시서를 4장의 카드로 나눠 배정했고, 두 카드 모두 QA 통과 후 보고서까지 전달됐습니다.",
        files: [], test: null,
        cards: ["K-1208-02", "K-1208-03", "K-1208-04", "K-1208-05"]
      }
    },
    {
      id: "K-1208-02", title: "빈 결과 안내 문구 구현", assignee: "dev", status: "done",
      created: "2026-12-08 09:42", priority: "보통",
      description: "검색 결과가 비었을 때 빈 문자열 대신 '다른 검색어로 찾아보세요' 안내를 돌려주고, 결과가 있으면 기존 책 제목을 그대로 유지합니다.",
      steps: [
        { text: "library_search/search.py 의 빈 결과 반환 지점 확인", done: true },
        { text: "안내 문구 상수 추가 (NEXT_HINT)", done: true },
        { text: "결과가 있을 때 기존 동작 유지 확인", done: true }
      ],
      logs: [
        { ts: "09:58", role: "dev", text: "search.py 수정 — 빈 결과에 NEXT_HINT 반환" },
        { ts: "10:07", role: "dev", text: "로컬 확인: 빈 결과 1건, 결과 있음 3건 모두 정상" },
        { ts: "10:22", role: "qa", text: "QA PASS — 두 경우 모두 확인" }
      ],
      report: {
        summary: "책을 찾지 못한 독자에게 다음 행동을 안내합니다. 기존 검색 결과 표시는 그대로이고, 자동 테스트 2건으로 두 경우를 확인했습니다.",
        changes: [{
          before: "결과가 없으면 빈 문자열을 반환했습니다.",
          after: "빈 결과에는 '다른 검색어로 찾아보세요'가 표시되고, 결과가 있으면 기존 책 제목을 그대로 보여줍니다."
        }],
        files: [
          { type: "수정", path: "library_search/search.py" },
          { type: "추가", path: "tests/test_empty_result.py" }
        ],
        test: { cmd: "python -B -m unittest discover -v", exit: 0, time: "0.43초", passed: 2, total: 2 },
        machine: { runner: "codex", model: "gpt-6-astra", duration: "4분 12초", turns: 7 },
        cards: ["K-1208-02"]
      }
    },
    {
      id: "K-1208-03", title: "빈 결과·결과 있음 회귀 테스트 2건 추가", assignee: "infra", status: "done",
      created: "2026-12-08 09:42", priority: "보통",
      description: "두 경우를 모두 검사하는 회귀 테스트를 tests/test_empty_result.py 에 추가하고, 감지된 테스트 명령으로 실행했습니다.",
      steps: [
        { text: "테스트 명령 자동 감지 (unittest discover)", done: true },
        { text: "빈 결과 케이스 작성", done: true },
        { text: "결과 있음 케이스 작성", done: true },
        { text: "전체 스위트 실행", done: true }
      ],
      logs: [
        { ts: "10:02", role: "infra", text: "테스트 2건 추가 · python -B -m unittest discover -v" },
        { ts: "10:18", role: "infra", text: "2 passed in 0.43s — 종료 코드 0" }
      ],
      report: {
        summary: "두 경우를 검사하는 회귀 테스트 2건을 추가했고 전체 스위트가 통과했습니다.",
        changes: [{
          before: "빈 결과 경로를 검사하는 테스트가 없었습니다.",
          after: "빈 결과·결과 있음 두 경로를 각각 검사하는 테스트가 생겼습니다."
        }],
        files: [{ type: "추가", path: "tests/test_empty_result.py" }],
        test: { cmd: "python -B -m unittest discover -v", exit: 0, time: "0.43초", passed: 2, total: 2 },
        machine: { runner: "claude", model: "claude-sonnet-4-5", duration: "2분 51초", turns: 4 },
        cards: ["K-1208-03"]
      }
    },
    {
      id: "K-1208-04", title: "빈 결과 시나리오 검증", assignee: "qa", status: "done",
      created: "2026-12-08 09:43", priority: "보통",
      description: "체크리스트 6항목으로 두 경우를 검증했습니다. 빈 결과 안내 문구와 기존 결과 유지 모두 통과.",
      steps: [
        { text: "체크리스트 6항목 채점", done: true },
        { text: "두 경우 자동 테스트 재실행", done: true },
        { text: "과설계 게이트(G1~G3) 확인", done: true }
      ],
      logs: [
        { ts: "10:22", role: "qa", text: "6/6 통과 · 종료 코드 0 · 과설계 위반 없음" },
        { ts: "10:23", role: "ops", text: "④ QA 종료 보고: PASS (카드 2장)" }
      ],
      report: {
        summary: "체크리스트 6항목 전부 통과. 리스크는 안내 문구가 콘솔 출력에만 있어 웹 UI에는 아직 반영되지 않았다는 점입니다.",
        files: [], test: { cmd: "python -B -m unittest discover -v", exit: 0, time: "0.43초", passed: 2, total: 2 },
        cards: ["K-1208-04"]
      }
    },
    {
      id: "K-1208-05", title: "결과 보고서 작성: 빈 결과 안내", assignee: "ops", status: "done",
      created: "2026-12-08 09:43", priority: "보통",
      description: "변경 전후, 실행한 테스트, 바뀐 파일 목록을 결과 보고서로 정리해 전달했습니다.",
      steps: [
        { text: "변경 파일 2건 정리", done: true },
        { text: "테스트 결과 첨부", done: true },
        { text: "보고서 전달", done: true }
      ],
      logs: [{ ts: "10:31", role: "ops", text: "⑤ 스텝 종료 보고 — 보고서 1건 전달" }],
      report: {
        summary: "카드 2장이 완료됐고 QA 테스트가 통과했습니다. 변경 파일 2건(추가 1·수정 1)이 보고서에 정리됐습니다.",
        files: [
          { type: "추가", path: "tests/test_empty_result.py" },
          { type: "수정", path: "library_search/search.py" }
        ],
        test: { cmd: "python -B -m unittest discover -v", exit: 0, time: "0.43초", passed: 2, total: 2 },
        cards: ["K-1208-02", "K-1208-03"]
      }
    },
    {
      id: "K-1209-11", title: "지시서 분해: 검색 결과 페이지 넘김", assignee: "pm", status: "done",
      created: "2026-12-09 09:20", priority: "높음", root: true, command: true,
      description: "페이지 크기 정책이 정해지지 않아 카드 한 장을 보류로 두고 나머지를 먼저 배정했습니다.",
      steps: [
        { text: "요구 3가지 추출 (API 파라미터 · 목록 UI · 회귀 테스트)", done: true },
        { text: "정책 카드(K-1209-12)를 보류로 분리", done: true },
        { text: "dev·infra·qa 카드 배정", done: true }
      ],
      logs: [
        { ts: "09:22", role: "pm", text: "카드 4장 발행 · 정책 확인 카드는 blocked 로 생성" },
        { ts: "09:23", role: "ops", text: "① 카드 생성 보고 · 확인이 필요한 1장은 승인 대기" }
      ],
      report: { summary: "정책 카드 1장을 보류로 두고 나머지 3장을 진행했습니다.", files: [], test: null, cards: ["K-1209-13", "K-1209-14", "K-1209-18"] }
    },
    {
      id: "K-1209-12", title: "페이지 크기 정책 확정 (환경변수 vs 설정 파일)", assignee: "pm", status: "blocked",
      created: "2026-12-09 09:22", priority: "보통",
      description: "PAGE_SIZE 기본값을 환경변수로 둘지, 프로젝트 설정 파일로 둘지 정해야 합니다. 정해지기 전에는 dev 카드가 하드코딩을 지우지 못합니다.",
      steps: [
        { text: "선택지 정리: 환경변수 / 설정 파일 / 둘 다", done: true },
        { text: "요청자 확인 받기", done: false },
        { text: "결정을 카드에 반영하고 unblock", done: false }
      ],
      logs: [{ ts: "09:24", role: "pm", text: "URGENT: 확인 필요 — 기본 페이지 크기의 출처를 정해 주세요" }]
    },
    {
      id: "K-1209-13", title: "페이지네이션 API 파라미터 추가", assignee: "dev", status: "done",
      created: "2026-12-09 09:23", priority: "높음",
      description: "검색 API 에 page·size 파라미터를 추가했습니다. 범위를 벗어난 page 는 마지막 페이지로 보정합니다.",
      steps: [
        { text: "page·size 파라미터 파싱", done: true },
        { text: "음수·0 보정", done: true },
        { text: "기존 호출 호환 유지", done: true }
      ],
      logs: [
        { ts: "11:02", role: "dev", text: "search.py — paginate() 추가, 기본값 page=1 size=20" },
        { ts: "11:31", role: "qa", text: "PASS · 기존 호출 12건 회귀 없음" }
      ],
      report: {
        summary: "검색 API 가 page·size 를 받습니다. 값을 주지 않으면 예전과 똑같이 동작합니다.",
        changes: [{ before: "항상 전체 결과를 한 번에 돌려줬습니다.", after: "page·size 로 나눠 돌려주고, 범위를 벗어나면 마지막 페이지로 보정합니다." }],
        files: [
          { type: "수정", path: "library_search/search.py" },
          { type: "추가", path: "tests/test_pagination.py" }
        ],
        test: { cmd: "python -B -m unittest discover -v", exit: 0, time: "0.61초", passed: 5, total: 5 },
        machine: { runner: "codex", model: "gpt-6-astra", duration: "6분 04초", turns: 9 },
        cards: ["K-1209-13"]
      }
    },
    {
      id: "K-1209-14", title: "결과 목록 페이지 UI 연결", assignee: "dev", status: "running",
      created: "2026-12-09 09:23", priority: "높음",
      description: "목록 아래에 이전/다음 버튼을 붙이고 현재 페이지를 표시합니다. 마지막 페이지에서 다음을 누르면 500이 나는 문제를 고치는 중입니다.",
      steps: [
        { text: "이전/다음 버튼과 페이지 표시", done: true },
        { text: "빈 페이지 처리", done: false },
        { text: "마지막 페이지 경계 수정", done: false }
      ],
      logs: [
        { ts: "13:40", role: "dev", text: "FYI: K-1209-14 착수 — 목록 하단 페이지 이동" },
        { ts: "15:12", role: "qa", text: "URGENT: 마지막 페이지에서 '다음'을 누르면 500 (search.py:88)" },
        { ts: "15:20", role: "dev", text: "재현 확인. page 보정이 목록 렌더 이후에 돌아서 그렇습니다. 순서 바꾸는 중" }
      ]
    },
    {
      id: "K-1209-15", title: "PAGE_SIZE 하드코딩 제거", assignee: "dev", status: "running",
      created: "2026-12-09 09:24", priority: "보통",
      description: "search.py 에 박혀 있는 PAGE_SIZE = 20 을 설정에서 읽도록 바꾸는 작업입니다. 정책 카드(K-1209-12) 결정을 기다리는 중입니다.",
      steps: [
        { text: "하드코딩 위치 확인 (search.py:12, cli.py:31)", done: true },
        { text: "설정 로더 연결", done: false },
        { text: "기본값 유지 확인", done: false }
      ],
      logs: [{ ts: "10:05", role: "dev", text: "정책 결정 전까지 기본값 20 유지. 로더만 준비" }]
    },
    {
      id: "K-1209-16", title: "테스트 러너 실행 시간 단축", assignee: "infra", status: "running",
      created: "2026-12-09 09:24", priority: "보통",
      description: "스위트가 18.4초까지 늘었습니다. 느린 테스트 3건을 찾아 표시하고 병렬 실행을 검토 중입니다.",
      steps: [
        { text: "느린 테스트 3건 식별", done: true },
        { text: "임시 파일 정리 누락 수정", done: true },
        { text: "병렬 실행 옵션 검토", done: false }
      ],
      logs: [
        { ts: "16:02", role: "infra", text: "18.4s → 12.1s (임시 파일 정리 누락 2건 수정)" },
        { ts: "16:40", role: "infra", text: "병렬 실행은 순서 의존 테스트 2건 때문에 보류" }
      ]
    },
    {
      id: "K-1209-17", title: "로컬 DB 인덱스 재생성", assignee: "infra", status: "done",
      created: "2026-12-09 10:10", priority: "보통",
      description: "검색이 느려진 원인인 인덱스 단편화를 정리했습니다. 카드 1만 건 기준 312ms → 41ms.",
      steps: [
        { text: "단편화율 확인 (38%)", done: true },
        { text: "인덱스 재생성", done: true },
        { text: "검색 시간 재측정", done: true }
      ],
      logs: [{ ts: "14:15", role: "infra", text: "VACUUM + REINDEX 완료 · 312ms → 41ms" }],
      report: {
        summary: "검색 응답이 312ms 에서 41ms 로 줄었습니다.",
        changes: [{ before: "인덱스 단편화 38% · 평균 312ms", after: "재생성 후 평균 41ms · 단편화 2%" }],
        files: [],
        test: { cmd: "python -B -m unittest discover -v", exit: 0, time: "0.58초", passed: 5, total: 5 },
        cards: ["K-1209-17"]
      }
    },
    {
      id: "K-1209-18", title: "페이지네이션 회귀 검증 (마지막 페이지 500)", assignee: "qa", status: "blocked",
      created: "2026-12-09 09:25", priority: "높음",
      description: "마지막 페이지에서 500이 나는 케이스를 재현했습니다. 개발 수정 전까지 반려 상태로 두고 근거를 남겼습니다.",
      steps: [
        { text: "경계 케이스 4건 작성", done: true },
        { text: "재현: 마지막 페이지 + 다음", done: true },
        { text: "수정 후 재검증", done: false }
      ],
      logs: [
        { ts: "15:12", role: "qa", text: "REJECT · K-1209-14 | G3 | search.py:88 | page 보정 순서 수정 요청" },
        { ts: "15:13", role: "ops", text: "④ QA 종료 보고: REJECT — 근거 search.py:88" }
      ]
    },
    {
      id: "K-1209-19", title: "검색 정렬 옵션 테스트", assignee: "qa", status: "done",
      created: "2026-12-09 15:40", priority: "보통",
      description: "정렬 옵션 3종(관련도·제목·출간일)의 순서를 검증했습니다. 출간일 정렬에서 동률 처리가 애매합니다.",
      steps: [
        { text: "관련도 정렬 검증", done: true },
        { text: "제목 정렬 검증", done: true },
        { text: "출간일 정렬 검증", done: true }
      ],
      logs: [{ ts: "17:02", role: "qa", text: "PASS 3/3 · 동률 시 제목 오름차순이라는 가정은 카드에 없음" }],
      report: {
        summary: "정렬 옵션 3종 모두 통과. 동률 처리 기준이 카드에 없어 가정으로 처리했습니다.",
        files: [], test: { cmd: "python -B -m unittest discover -v", exit: 0, time: "0.57초", passed: 5, total: 5 },
        cards: ["K-1209-19"]
      }
    },
    {
      id: "K-1209-20", title: "일일 브리핑 발송", assignee: "ops", status: "done",
      created: "2026-12-09 18:00", priority: "보통",
      description: "그날 카드 이벤트를 모아 아침 브리핑으로 정리했습니다.",
      steps: [
        { text: "카드 이벤트 수집", done: true },
        { text: "어제/오늘/블로커 정리", done: true }
      ],
      logs: [{ ts: "18:05", role: "ops", text: "브리핑 1건 발송 · 열린 카드 12 · 블로커 2" }],
      report: { summary: "카드 12건 진행, 블로커 2건(정책 확인·페이지 끝 500)을 보고했습니다.", files: [], test: null, cards: ["K-1209-20"] }
    },
    {
      id: "K-1209-21", title: "실패 아카이브 1행 기록 (페이지 끝 500)", assignee: "ops", status: "done",
      created: "2026-12-09 15:14", priority: "보통",
      description: "QA 반려를 실패 아카이브 표에 기록했습니다. 같은 패턴이 두 번 쌓이면 원천 배제 규칙으로 승격합니다.",
      steps: [
        { text: "일시·카드·게이트·사유 기록", done: true },
        { text: "패턴 중복 확인 (1회차)", done: true }
      ],
      logs: [{ ts: "15:20", role: "ops", text: "아카이브 1행 추가 · 동일 패턴 1회차" }]
    },
    {
      id: "K-1210-21", title: "다음 업무 후보 정리 (대출 가능 여부·표지 지연 로딩)", assignee: "pm", status: "ready",
      created: "2026-12-10 08:40", priority: "보통",
      description: "요청자 메모에서 다음 업무 후보 2건을 뽑았습니다. 둘 다 카드로 쪼갤 수 있는 크기입니다.",
      steps: [
        { text: "후보 2건 요구 정리", done: true },
        { text: "우선순위 확인 받기", done: false }
      ],
      logs: [{ ts: "08:41", role: "pm", text: "후보 정리 완료 · 대출 가능 여부는 외부 API 키가 필요" }]
    },
    {
      id: "K-1210-22", title: "SSoT 실행 로그 갱신", assignee: "pm", status: "running",
      created: "2026-12-10 09:05", priority: "보통",
      description: "카드 상태가 바뀔 때마다 마스터 컨텍스트의 실행 로그와 칸반 스냅샷을 맞추는 작업입니다.",
      steps: [
        { text: "12-09 카드 이벤트 반영", done: true },
        { text: "칸반 스냅샷 26행 정리", done: false }
      ],
      logs: [{ ts: "09:07", role: "pm", text: "실행 로그 4줄 추가 · 스냅샷 정리 중" }]
    },
    {
      id: "K-1210-23", title: "표지 이미지 지연 로딩", assignee: "dev", status: "ready",
      created: "2026-12-10 08:41", priority: "보통",
      description: "목록에서 화면에 보이는 표지만 불러오도록 loading=lazy 를 붙이고, 깨진 표지는 기본 이미지로 대체합니다.",
      steps: [
        { text: "표지 렌더 지점 확인", done: false },
        { text: "지연 로딩 적용", done: false },
        { text: "깨진 이미지 대체", done: false }
      ],
      logs: []
    },
    {
      id: "K-1210-24", title: "검색어 하이라이트", assignee: "dev", status: "ready",
      created: "2026-12-10 08:42", priority: "보통",
      description: "결과 제목에서 검색어와 일치하는 부분을 강조합니다. HTML 이스케이프를 먼저 처리해야 합니다.",
      steps: [
        { text: "제목 이스케이프 순서 정리", done: false },
        { text: "강조 표시 구현", done: false }
      ],
      logs: []
    },
    {
      id: "K-1210-25", title: "CI 파이썬 3.12 매트릭스 추가", assignee: "infra", status: "ready",
      created: "2026-12-10 09:10", priority: "보통",
      description: "3.11 만 도는 테스트를 3.11·3.12 두 줄로 늘립니다.",
      steps: [
        { text: "매트릭스 정의 추가", done: false },
        { text: "3.12 에서 실패하는 테스트 확인", done: false }
      ],
      logs: []
    },
    {
      id: "K-1210-26", title: "커버리지 리포트 저장 경로 정리", assignee: "infra", status: "ready",
      created: "2026-12-10 09:11", priority: "보통",
      description: "실행마다 다른 위치에 쌓이던 커버리지 리포트를 reports/coverage 아래 날짜별로 모읍니다.",
      steps: [
        { text: "현재 저장 위치 확인", done: false },
        { text: "경로 통일", done: false }
      ],
      logs: []
    },
    {
      id: "K-1210-27", title: "커버리지 임계선 80% 게이트 확인", assignee: "qa", status: "running",
      created: "2026-12-10 09:30", priority: "높음",
      description: "카테고리별 통과율이 임계선 80% 를 넘는지 확인하고, 미달 카테고리는 반려 사유로 남깁니다.",
      steps: [
        { text: "카테고리별 통과율 집계", done: true },
        { text: "API 카테고리 미달 원인 확인", done: false }
      ],
      logs: [{ ts: "10:12", role: "qa", text: "API 카테고리 75% (3/4) — 임계선 미달, 원인 확인 중" }]
    },
    {
      id: "K-1210-28", title: "과설계 감사 (G1~G3)", assignee: "qa", status: "ready",
      created: "2026-12-10 09:31", priority: "보통",
      description: "이번 주 변경분에서 카드 명세 밖 코드가 들어갔는지 봅니다.",
      steps: [
        { text: "G1 YAGNI 확인", done: false },
        { text: "G2 최소 구현 확인", done: false },
        { text: "G3 스코프 확인", done: false }
      ],
      logs: []
    },
    {
      id: "K-1210-29", title: "cron 실패 알림 점검", assignee: "ops", status: "running",
      created: "2026-12-10 09:00", priority: "높음",
      description: "coral-health 잡이 3.2초 지연으로 실패 처리되고 있습니다. 임계값과 재시도 정책을 확인합니다.",
      steps: [
        { text: "최근 실패 3건 수집", done: true },
        { text: "임계 3.0s → 4.0s 조정 검토", done: false }
      ],
      logs: [{ ts: "09:42", role: "ops", text: "실패 3건 모두 응답 지연 · 재시도는 1회만" }]
    },
    {
      id: "K-1210-30", title: "주간 리포트 초안", assignee: "ops", status: "ready",
      created: "2026-12-10 09:01", priority: "보통",
      description: "이번 주 카드 완료·반려·커버리지 변화를 한 장으로 정리합니다.",
      steps: [
        { text: "카드 통계 뽑기", done: false },
        { text: "커버리지 변화 정리", done: false }
      ],
      logs: []
    }
  ];

  var runnerSettings = {
    roles: {
      pm: { runner: "claude", model: "claude-opus-4-6" },
      dev: { runner: "codex", model: "gpt-6-astra" },
      infra: { runner: "claude", model: "claude-sonnet-4-5" },
      qa: { runner: "claude", model: "claude-opus-4-6" },
      ops: { runner: "codex", model: "gpt-5.6-terra" }
    },
    tasks: {
      "K-1209-14": { runner: "codex", model: "gpt-5.6-terra" },
      "K-1209-16": { runner: "claude", model: "claude-haiku-4-5" }
    },
    sessions: {
      "K-1209-14": "sess-8f21",
      "K-1209-16": "sess-4c07"
    }
  };

  var sessions = [
    { id: "sess-8f21", status: "running", task: "K-1209-14", runner: "codex", model: "gpt-5.6-terra", last: "12:48" },
    { id: "sess-4c07", status: "ready", task: "K-1209-16", runner: "claude", model: "claude-haiku-4-5", last: "11:20" },
    { id: "sess-1d93", status: "done", task: "K-1208-02", runner: "codex", model: "gpt-6-astra", last: "12-08 10:31" }
  ];

  var coral = [
    { thread: "K-1209-14", threadName: "K-1209-14 페이지 UI", ts: "2026-12-10 12:48", agent: "dev", content: "FYI: 마지막 페이지 보정 순서 고쳤습니다. 목록 렌더 전에 page를 클램프하도록 바꿨어요. 회귀 테스트 4건 로컬 통과." },
    { thread: "K-1209-14", threadName: "K-1209-14 페이지 UI", ts: "2026-12-10 12:51", agent: "qa", content: "확인해볼게요. 4번 케이스(빈 결과 + 마지막 페이지)도 같이 돌려주세요. 지난번 반려가 그 경계였어요." },
    { thread: "K-1209-14", threadName: "K-1209-14 페이지 UI", ts: "2026-12-10 12:55", agent: "dev", content: "넣었습니다. tests/test_pagination.py::test_empty_last_page" },
    { thread: "K-1209-14", threadName: "K-1209-14 페이지 UI", ts: "2026-12-09 15:12", agent: "qa", content: "URGENT: K-1209-14 블로커 — 마지막 페이지에서 '다음'을 누르면 500. 근거 search.py:88" },
    { thread: "K-1209-14", threadName: "K-1209-14 페이지 UI", ts: "2026-12-09 15:20", agent: "dev", content: "재현했습니다. page 보정이 렌더 뒤에 돌아서 그렇네요. 순서 바꿔서 다시 올립니다." },
    { thread: "K-1209-14", threadName: "K-1209-14 페이지 UI", ts: "2026-12-09 15:21", agent: "pm", content: "카드 스코프는 그대로 두고 순서 수정만 하세요. PAGE_SIZE 정리는 K-1209-12 결정 나면 따로 봅니다." },

    { thread: "K-1208-02", threadName: "K-1208-02 빈 결과 안내", ts: "2026-12-08 09:52", agent: "dev", content: "검색 결과가 없을 때는 어떤 안내가 좋을까요? 책을 찾았을 때의 표시는 그대로 두고 싶어요." },
    { thread: "K-1208-02", threadName: "K-1208-02 빈 결과 안내", ts: "2026-12-08 09:53", agent: "pm", content: "빈 화면에 '다른 검색어로 찾아보세요' 한 줄이면 충분합니다. 결과가 있으면 지금처럼 책 제목 그대로요." },
    { thread: "K-1208-02", threadName: "K-1208-02 빈 결과 안내", ts: "2026-12-08 09:54", agent: "infra", content: "그럼 두 경우를 모두 검사하는 테스트를 제가 추가하겠습니다. 테스트 명령은 unittest discover 로 감지됐어요." },
    { thread: "K-1208-02", threadName: "K-1208-02 빈 결과 안내", ts: "2026-12-08 10:22", agent: "qa", content: "두 경우 모두 통과. 6/6. 리스크 하나 — 안내가 콘솔 출력에만 있어서 웹 UI에는 아직 안 보입니다." },

    { thread: "K-1210-29", threadName: "K-1210-29 cron 점검", ts: "2026-12-10 09:42", agent: "ops", content: "coral-health 잡 실패 3건 모두 응답 지연입니다. 3.0초 임계에 3.2~3.6초가 걸렸어요." },
    { thread: "K-1210-29", threadName: "K-1210-29 cron 점검", ts: "2026-12-10 09:44", agent: "infra", content: "Coral 재시작 직후 스냅샷이 커집니다. 임계를 4.0초로 올리고 재시도 2회로 두는 걸 권합니다." },
    { thread: "K-1210-29", threadName: "K-1210-29 cron 점검", ts: "2026-12-10 09:46", agent: "ops", content: "임계 조정은 바꾸는 사람이 한 명이어야 해서 카드로 남겼습니다. 지금은 관찰만." },

    { thread: "#work", threadName: "#work 보고", ts: "2026-12-10 10:31", agent: "ops", content: "오늘 열린 카드 15 · 완료 11 · QA 커버리지 92% (임계선 80% 통과)." },
    { thread: "#work", threadName: "#work 보고", ts: "2026-12-10 10:32", agent: "ops", content: "확인이 필요한 것: K-1209-12 페이지 크기 정책, K-1209-18 반려 카드 재검증 일정." }
  ];

  var activities = [
    { date: "2026-12-10", role: "pm", ts: "08:41", text: "다음 업무 후보 2건 정리 — 대출 가능 여부 / 표지 지연 로딩" },
    { date: "2026-12-10", role: "ops", ts: "08:05", text: "일일 브리핑 발송 · 열린 카드 15 · 블로커 2" },
    { date: "2026-12-10", role: "qa", ts: "10:12", text: "카테고리별 통과율 집계 — API 75% 로 임계선 미달" },
    { date: "2026-12-10", role: "dev", ts: "12:48", text: "K-1209-14 마지막 페이지 500 수정 · 회귀 4건 통과" },
    { date: "2026-12-10", role: "infra", ts: "11:20", text: "테스트 스위트 18.4s → 12.1s (임시 파일 정리 누락 수정)" },
    { date: "2026-12-10", role: "ops", ts: "09:42", text: "cron 실패 3건 수집 — 모두 Coral 응답 지연" },
    { date: "2026-12-09", role: "dev", ts: "11:02", text: "K-1209-13 페이지네이션 API 파라미터 추가 (page·size)" },
    { date: "2026-12-09", role: "qa", ts: "15:12", text: "K-1209-14 반려 — 마지막 페이지 500 (search.py:88)" },
    { date: "2026-12-09", role: "infra", ts: "14:15", text: "로컬 DB 인덱스 재생성 — 검색 312ms → 41ms" },
    { date: "2026-12-09", role: "ops", ts: "18:05", text: "일일 브리핑 1건 발송" },
    { date: "2026-12-08", role: "pm", ts: "09:41", text: "K-1208 지시서를 카드 4장으로 분해" },
    { date: "2026-12-08", role: "dev", ts: "09:58", text: "빈 결과 안내 문구 구현 — search.py" },
    { date: "2026-12-08", role: "infra", ts: "10:02", text: "회귀 테스트 2건 추가 · 2 passed 0.43s" },
    { date: "2026-12-08", role: "qa", ts: "10:22", text: "K-1208-02·03 검증 PASS (6/6)" },
    { date: "2026-12-08", role: "ops", ts: "10:31", text: "결과 보고서 전달 — 변경 파일 2건" }
  ];

  var pmCommands = [
    {
      id: "K-1208-01", title: "도서 검색의 빈 결과 안내", created_by: "user", status: "done", created: "2026-12-08 09:41",
      children: [
        { id: "K-1208-02", title: "빈 결과 안내 문구 구현", assignee: "dev", status: "done" },
        { id: "K-1208-03", title: "회귀 테스트 2건 추가", assignee: "infra", status: "done" },
        { id: "K-1208-04", title: "빈 결과 시나리오 검증", assignee: "qa", status: "done" },
        { id: "K-1208-05", title: "결과 보고서 작성", assignee: "ops", status: "done" }
      ]
    },
    {
      id: "K-1209-11", title: "검색 결과 페이지 넘김", created_by: "user", status: "running", created: "2026-12-09 09:20",
      children: [
        { id: "K-1209-12", title: "페이지 크기 정책 확정", assignee: "pm", status: "blocked" },
        { id: "K-1209-13", title: "페이지네이션 API 파라미터 추가", assignee: "dev", status: "done" },
        { id: "K-1209-14", title: "결과 목록 페이지 UI 연결", assignee: "dev", status: "running" },
        { id: "K-1209-18", title: "페이지네이션 회귀 검증", assignee: "qa", status: "blocked" }
      ]
    },
    {
      id: "K-1210-31", title: "표지 이미지 지연 로딩", created_by: "user", status: "ready", created: "2026-12-10 08:40",
      children: [
        { id: "K-1210-23", title: "표지 이미지 지연 로딩", assignee: "dev", status: "ready" }
      ]
    }
  ];

  var devSnippets = [
    { ts: "2026-12-10", lang: "python", code: "def paginate(rows, page=1, size=20):\n    page = max(1, page)\n    start = (page - 1) * size\n    return rows[start:start + size]" },
    { ts: "2026-12-09", lang: "python", code: "NEXT_HINT = \"다른 검색어로 찾아보세요\"\n\nif not results:\n    return NEXT_HINT" },
    { ts: "2026-12-08", lang: "bash", code: "python -B -m unittest discover -v   # 테스트 명령은 자동 감지" }
  ];

  var devBugs = [
    { id: "K-1209-14", title: "마지막 페이지에서 '다음' → 500", note: "페이지 보정이 목록 렌더 뒤에 실행됨 (search.py:88)" },
    { id: "K-1209-18", title: "빈 결과 + 마지막 페이지 조합 미검증", note: "경계 케이스 1건 추가 필요" }
  ];

  var infraStatus = [
    { name: "Kanban API :9119", state: "ok", note: "카드 26건 · 32ms" },
    { name: "Coral :5555", state: "ok", note: "스레드 4 · 4.1s 전" },
    { name: "Agent Hub :8080", state: "ok", note: "세션 3 · 실행 1" },
    { name: "Claude Code", state: "ok", note: "sess-4c07 대기" },
    { name: "Codex CLI", state: "ok", note: "sess-8f21 실행 중" },
    { name: "unittest 러너", state: "warn", note: "12.1s · 기준 15s" },
    { name: "cron 스케줄러", state: "warn", note: "실패 1 · coral-health" }
  ];

  var infraResources = { cpu: 23, mem: 61, disk: 54, note: "프로세스 6개 · 파이썬 워커 2 · 마지막 측정 12:58" };

  var infrastructure = {
    project_root: { path: "D:\\examples\\library-search", branch: "main", exists: true },
    e2e_root: { path: "D:\\develop\\e2e", exists: true, reports_count: 14 },
    hermes_home: { path: "D:\\develop\\e2e\\hermes", exists: true }
  };

  var envTree = {
    roots: [
      {
        label: "PROJECT_ROOT · library-search", desc: "제품 코드 (각자 Git 레포)", exists: true,
        tree: {
          name: "library-search", type: "dir", children: [
            { name: ".gitignore", type: "file" },
            { name: "README.md", type: "file" },
            { name: "pyproject.toml", type: "file" },
            {
              name: "library_search", type: "dir", children: [
                { name: "__init__.py", type: "file" },
                { name: "search.py", type: "file" },
                { name: "cli.py", type: "file" }
              ]
            },
            {
              name: "tests", type: "dir", children: [
                { name: "test_search.py", type: "file" },
                { name: "test_empty_result.py", type: "file" },
                { name: "test_pagination.py", type: "file" }
              ]
            }
          ]
        }
      },
      {
        label: "E2E_ROOT · reports", desc: "에이전트 작업 리포트", exists: true,
        tree: {
          name: "hermes", type: "dir", children: [
            { name: ".hermes-ssot.md", type: "file" },
            { name: ".hermes-failures.md", type: "file" },
            {
              name: "reports", type: "dir", children: [
                { name: "2026-12-08-library-search.md", type: "file" },
                { name: "2026-12-09-pagination.md", type: "file" },
                { name: "2026-12-10-coverage.md", type: "file" }
              ]
            }
          ]
        }
      },
      {
        label: "HERMES_HOME · profiles", desc: "5인 프로필 (pm/dev/infra/qa/ops)", exists: true,
        tree: {
          name: "hermes", type: "dir", children: [
            {
              name: "profiles", type: "dir", children: [
                { name: "pm/SOUL.md", type: "file" },
                { name: "dev/SOUL.md", type: "file" },
                { name: "infra/SOUL.md", type: "file" },
                { name: "qa/SOUL.md", type: "file" },
                { name: "ops/SOUL.md", type: "file" }
              ]
            },
            { name: "cron/jobs.json", type: "file" },
            { name: "kanban.db", type: "file" }
          ]
        }
      },
      { label: "E2E_ROOT · .env.local", desc: "공통 시크릿 (Git 커밋 금지)", exists: true, secret: true }
    ]
  };

  var qaChecklist = [
    { id: "c1", text: "빈 결과에서 안내 문구가 반환된다", cat: "단위", done: true },
    { id: "c2", text: "결과가 있을 때 기존 책 제목이 그대로다", cat: "단위", done: true },
    { id: "c3", text: "page=0·음수 입력이 1로 보정된다", cat: "단위", done: true },
    { id: "c4", text: "마지막 페이지에서 '다음'이 500을 내지 않는다", cat: "통합", done: false },
    { id: "c5", text: "빈 결과 + 마지막 페이지 조합이 안전하다", cat: "통합", done: false },
    { id: "c6", text: "기존 호출 12건이 그대로 동작한다", cat: "회귀", done: true },
    { id: "c7", text: "정렬 옵션 3종의 순서가 맞다", cat: "통합", done: true },
    { id: "c8", text: "카드 명세 밖 파일을 건드리지 않았다", cat: "감사", done: true },
    { id: "c9", text: "테스트가 15초 안에 끝난다", cat: "성능", done: true },
    { id: "c10", text: "커버리지 임계선 80% 를 넘는다", cat: "게이트", done: true },
    { id: "c11", text: "API 카테고리 통과율이 80% 이상이다", cat: "게이트", done: false },
    { id: "c12", text: "실패 아카이브에 반려 1건이 기록됐다", cat: "감사", done: true }
  ];

  var qaCoverage = {
    total: 48, passed: 44, failed: 4, gate: 80,
    byCategory: [
      { cat: "단위", total: 20, passed: 20 },
      { cat: "통합", total: 14, passed: 12 },
      { cat: "E2E", total: 8, passed: 7 },
      { cat: "API", total: 6, passed: 5 }
    ],
    byAgent: [
      { role: "pm", rate: 100 }, { role: "dev", rate: 92 }, { role: "infra", rate: 96 },
      { role: "qa", rate: 94 }, { role: "ops", rate: 88 }
    ],
    trend: [78, 81, 83, 86, 88, 90, 92]
  };

  var qaEval = {
    updated: "2026-12-10 09:00 집계",
    board: [
      { role: "pm", name: "마늘쫑쿵야", score: 94, grade: "A", comment: "블로커 2건 모두 원인과 선택지를 붙여 올림", metrics: { done: 5, blocked: 2, reject: 0, errors: 0 } },
      { role: "dev", name: "양파쿵야", score: 88, grade: "B", comment: "반려 후 수정이 빨랐지만 경계 케이스가 한 번 샜음", metrics: { done: 4, blocked: 0, reject: 1, errors: 0 } },
      { role: "infra", name: "무시쿵야", score: 96, grade: "A", comment: "테스트 18.4s → 12.1s. HALT 규칙 준수", metrics: { done: 3, blocked: 0, reject: 0, errors: 0 } },
      { role: "qa", name: "샐러리쿵야", score: 91, grade: "A", comment: "근거 파일:줄을 붙인 반려 1건. 비판 없는 통과 없음", metrics: { done: 4, blocked: 1, reject: 1, errors: 1 } },
      { role: "ops", name: "버섯쿵야", score: 87, grade: "B", comment: "cron 실패 알림이 하루 늦게 잡힘", metrics: { done: 4, blocked: 0, reject: 0, errors: 2 } }
    ]
  };

  var opsBriefing = {
    yesterday: "페이지네이션 API 파라미터 추가(완료), 마지막 페이지 500 수정 착수, DB 인덱스 재생성",
    today: "페이지네이션 UI 마무리와 QA 재검증, 표지 지연 로딩 착수",
    blocker: "페이지 크기 정책(K-1209-12) 결정 대기 · API 커버리지 75%"
  };

  var cron = [
    {
      id: "daily-briefing", name: "일일 브리핑", schedule: "매일 08:05", enabled: true, state: "scheduled",
      profile: "ops", deliver: "discord:#work", last_run: "2026-12-10 08:05", last_status: "ok",
      next_run: "2026-12-11 08:05", runs_total: 12,
      runs: [
        { ts: "2026-12-10 08:05", run: "2026-12-10-0805.md", size: 1842 },
        { ts: "2026-12-09 08:05", run: "2026-12-09-0805.md", size: 1610 },
        { ts: "2026-12-08 08:05", run: "2026-12-08-0805.md", size: 1488 }
      ]
    },
    {
      id: "qa-eval", name: "QA 점수 집계", schedule: "매일 21:00", enabled: true, state: "scheduled",
      profile: "qa", deliver: "local", last_run: "2026-12-09 21:00", last_status: "ok",
      next_run: "2026-12-10 21:00", runs_total: 9,
      runs: [
        { ts: "2026-12-09 21:00", run: "2026-12-09-2100.md", size: 1124 },
        { ts: "2026-12-08 21:00", run: "2026-12-08-2100.md", size: 1080 }
      ]
    },
    {
      id: "coral-health", name: "Coral 무전 헬스", schedule: "10분마다", enabled: true, state: "scheduled",
      profile: "infra", deliver: "discord:#agent-multi", last_run: "2026-12-10 12:50", last_status: "error",
      last_error: "coral://state 응답 3.2s (임계 3.0s)",
      next_run: "2026-12-10 13:00", runs_total: 41,
      runs: [
        { ts: "2026-12-10 12:50", run: "2026-12-10-1250.md", size: 620 },
        { ts: "2026-12-10 12:40", run: "2026-12-10-1240.md", size: 598 }
      ]
    },
    {
      id: "weekly-report", name: "주간 리포트", schedule: "월요일 09:00", enabled: false, state: "중지",
      profile: "ops", deliver: "discord:#work", last_run: "2026-12-08 09:00", last_status: "ok",
      next_run: "—", runs_total: 4,
      runs: [{ ts: "2026-12-08 09:00", run: "2026-12-08-0900.md", size: 2410 }]
    }
  ];

  var cronOutputs = {
    "daily-briefing/2026-12-10-0805.md": "# 일일 브리핑 — 2026-12-10\n\n## 어제\n- `K-1209-13` 페이지네이션 API 파라미터 추가 (완료 · dev)\n- `K-1209-14` 마지막 페이지 500 수정 착수 (진행 · dev)\n- `K-1209-17` DB 인덱스 재생성 — 검색 312ms → 41ms (완료 · infra)\n- `K-1209-18` QA 반려 1건 — 근거 `search.py:88`\n\n## 오늘\n- 페이지네이션 UI 마무리 → QA 재검증\n- 표지 지연 로딩 카드 착수\n- 커버리지 임계선 점검 (`K-1210-27`)\n\n## 블로커\n- `K-1209-12` 페이지 크기 정책 결정 대기 (환경변수 / 설정 파일)\n- API 커버리지 75% — 임계선 80% 미달\n\n## 숫자\n| 항목 | 값 |\n|---|---|\n| 열린 카드 | 15 |\n| 완료 카드 | 11 |\n| QA 커버리지 | 92% |\n| 반려 | 1 |\n",
    "daily-briefing/2026-12-09-0805.md": "# 일일 브리핑 — 2026-12-09\n\n## 어제\n- `K-1208` 빈 결과 안내 스텝 종료 — 카드 2장 완료, QA 6/6 통과\n- 결과 보고서 1건 전달 (변경 파일 2건)\n\n## 오늘\n- 페이지 넘김 지시서 분해\n- 테스트 러너 실행 시간 점검\n\n## 블로커\n- 없음\n",
    "daily-briefing/2026-12-08-0805.md": "# 일일 브리핑 — 2026-12-08\n\n## 어제\n- (주말) 카드 변동 없음\n\n## 오늘\n- 빈 결과 안내 지시서 등록 예정\n- QA 테스트 명령 감지 확인\n\n## 블로커\n- 없음\n",
    "qa-eval/2026-12-09-2100.md": "# QA 점수 집계 — 2026-12-09\n\n평균 **91점** · 5명\n\n| 역할 | 점수 | 등급 | 메모 |\n|---|---|---|---|\n| PM | 94 | A | 블로커 2건 정리 |\n| Dev | 88 | B | 반려 1건 후 4시간 내 수정 |\n| Infra | 96 | A | 테스트 18.4s → 12.1s |\n| QA | 91 | A | 근거 붙은 반려 1건 |\n| Ops | 87 | B | cron 알림 지연 |\n\n## 관찰\n- API 카테고리 커버리지가 75% 로 임계선 아래입니다. `K-1210-27` 에서 원인 확인 중입니다.\n",
    "qa-eval/2026-12-08-2100.md": "# QA 점수 집계 — 2026-12-08\n\n평균 **90점** · 5명\n\n빈 결과 안내 스텝이 전부 통과해 QA 점수가 3점 올랐습니다.\n",
    "coral-health/2026-12-10-1250.md": "# Coral 무전 헬스 — 2026-12-10 12:50\n\n상태: **응답 지연**\n\n- `coral://state` 응답 3.2초 (임계 3.0초)\n- 스레드 4 · 메시지 14\n- 재시도 1회 후 성공\n\n권고: 임계 4.0초 / 재시도 2회 (`K-1210-29` 에서 검토 중)\n",
    "coral-health/2026-12-10-1240.md": "# Coral 무전 헬스 — 2026-12-10 12:40\n\n상태: 정상 · 응답 1.4초 · 스레드 4\n",
    "weekly-report/2026-12-08-0900.md": "# 주간 리포트 — 12월 1주\n\n## 카드\n- 완료 21 · 반려 2 · 보류 3\n\n## 커버리지\n- 78% → 88% (+10p)\n\n## 다음 주\n- 페이지네이션 마무리\n- 표지 지연 로딩\n"
  };

  var replies = {
    pm: [
      "확인했습니다. 카드로 정리해서 담당을 붙이겠습니다. 범위는 지금 카드 안에서만 유지할게요.",
      "좋습니다. 그 건은 K-1209-12 정책이 정해져야 움직일 수 있어서, 결정 나면 바로 unblock 하겠습니다.",
      "카드 하나로 쪼개서 dev에 붙였습니다. QA 검증까지 같은 스텝으로 묶어 둘게요."
    ],
    dev: [
      "방금 재현해서 확인했습니다. page 보정 순서 문제라 search.py 에서 두 줄만 바꾸면 됩니다.",
      "그 부분은 카드 명세 밖이라 손대지 않았습니다. 필요하면 카드부터 만들어 주세요.",
      "로컬에서 돌려봤는데 회귀 4건 다 통과합니다. 테스트 파일도 같이 올렸어요."
    ],
    infra: [
      "테스트 스위트 지금 12.1초입니다. 15초 기준 안이라 여유 있습니다.",
      "그 명령은 3번 연속 실패하면 제가 멈추고 PM에게 넘깁니다. 지금은 1회 실패예요.",
      "러너 쪽은 제가 보고 있습니다. 임시 파일 정리 누락이 원인이었습니다."
    ],
    qa: [
      "확인했습니다. 마지막 페이지 + 빈 결과 조합까지 돌려보고 결과 남기겠습니다.",
      "지금 상태로는 통과시키기 어렵습니다. 근거는 search.py:88 이고, 재현 순서도 적어 뒀어요.",
      "체크리스트 12항목 중 10개 통과입니다. 남은 2개는 경계 케이스예요."
    ],
    ops: [
      "기록해 두었습니다. 오늘 브리핑에 한 줄로 올리겠습니다.",
      "보고서에 반영했습니다. 변경 파일 2건, 테스트 종료 코드 0 입니다.",
      "cron 쪽은 실패 1건이라 관찰 중입니다. 임계 조정은 카드에서 결정해 주세요."
    ]
  };

  return {
    project: project,
    models: models,
    agents: agents,
    cards: cards,
    runnerSettings: runnerSettings,
    sessions: sessions,
    coral: coral,
    activities: activities,
    pmCommands: pmCommands,
    devSnippets: devSnippets,
    devBugs: devBugs,
    infraStatus: infraStatus,
    infraResources: infraResources,
    infrastructure: infrastructure,
    envTree: envTree,
    qaChecklist: qaChecklist,
    qaCoverage: qaCoverage,
    qaEval: qaEval,
    opsBriefing: opsBriefing,
    cron: cron,
    cronOutputs: cronOutputs,
    replies: replies
  };
})();
