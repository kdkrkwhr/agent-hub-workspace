/* i18n.js — Agent Hub 데모 언어 전환 (English-first / 한국어 전환)
 *
 * 화면에 그려지는 한국어 문자열을 사전(ko → en)으로 바꿔 영문 화면을 기본으로 만든다.
 * - 기본 언어: en (이 브라우저에서 KO 를 고르면 그 선택을 기억한다)
 * - 전환: 상단 EN / KO 버튼 또는 AHI18N.set("ko" | "en")
 * - 사전에 없는 문자열은 그대로 두므로, 새 문구가 추가돼도 화면이 깨지지 않는다.
 * - 동적으로 다시 그려지는 영역도 MutationObserver 로 계속 번역한다.
 */
(function () {
  "use strict";

  var KEY = "agent-hub-demo-lang";

  var DICT =   {
    "Claude Code 별칭입니다. 계정별 사용 가능 여부는 실행할 때 확인됩니다.": "A Claude Code alias. Whether it is available depends on the account and is checked when a run starts.",
    "Codex 계정에서 사용할 수 있는 모델 목록입니다.": "Models available in your Codex account.",
    "Hermes 는 실행기 기본 모델을 씁니다.": "Hermes uses its runner's default model.",
    "claude-opus-4-6 · Opus 4.6": "claude-opus-4-6 · Opus 4.6",
    "claude-sonnet-4-5 · Sonnet 4.5": "claude-sonnet-4-5 · Sonnet 4.5",
    "claude-haiku-4-5 · Haiku 4.5": "claude-haiku-4-5 · Haiku 4.5",
    "gpt-6-astra · 추론 높음": "gpt-6-astra · high reasoning",
    "gpt-5.6-terra · 균형": "gpt-5.6-terra · balanced",
    "gpt-6-mini · 빠름": "gpt-6-mini · fast",
    "마늘쫑쿵야": "Garlic Kungya",
    "양파쿵야": "Onion Kungya",
    "무시쿵야": "Radish Kungya",
    "샐러리쿵야": "Celery Kungya",
    "버섯쿵야": "Mushroom Kungya",
    "프로젝트 매니저 — 지시서를 요구로 쪼개고 다섯 역할에 배분합니다.": "Project manager — splits a brief into requirements and assigns them to the five roles.",
    "지시서를 카드로 나누고, 막힌 카드의 스코프를 고치고, 무엇을 먼저 할지 정합니다. 코드는 직접 쓰지 않습니다.": "Turns a brief into cards, fixes the scope of stuck cards and decides what comes first. Never writes code itself.",
    "차분하고 결론부터. 카드 하나에 한 가지만 담습니다.": "Calm, conclusion first. One thing per card.",
    "지시서 → 카드 분해": "brief → card breakdown",
    "담당·우선순위 배정": "assign owners and priority",
    "블로커 카드 스코프 조정": "resize blocked cards",
    "개발 리드 — 프로젝트 사본에서 실제 코드를 고칩니다.": "Dev lead — changes real code in a copy of the project.",
    "카드 명세 밖의 일은 하지 않습니다. 고친 파일과 실행한 테스트를 카드에 남깁니다.": "Does nothing outside the card's spec. Records touched files and tests run on the card.",
    "친한 친구처럼 반말. 핵심 먼저, 근거는 짧게.": "Friendly and direct. Point first, evidence kept short.",
    "카드 명세 구현": "implement the card spec",
    "회귀 테스트와 함께 커밋": "commit with regression tests",
    "QA 반려 사유 반영": "address QA rejections",
    "인프라·개발 보조 — 테스트 러너와 실행 환경을 맡습니다.": "Infra and dev support — owns the test runner and the runtime environment.",
    "테스트 명령이 실제로 돌아가는 환경을 만들고, 같은 명령이 3번 실패하면 스스로 멈추고 PM에게 넘깁니다.": "Builds an environment where the test command really runs, and stops itself after three failures in a row to hand the card to PM.",
    "짧고 건조하게. 명령과 결과만.": "Short and dry. Commands and results only.",
    "테스트 러너·CI": "test runner · CI",
    "로컬 환경 점검": "check the local environment",
    "실패 시 HALT 에스컬레이션": "escalate with HALT on failure",
    "검증 담당 — 체크리스트로 채점하고 실제 테스트를 돌립니다.": "Verification — scores against the checklist and runs the real tests.",
    "게이트를 통과하지 못하면 근거 파일과 줄을 적어 반려합니다. 비판 없는 통과는 하지 않습니다.": "Rejects with file and line evidence when a gate fails. Never passes anything without a critical look.",
    "솔직하게. 통과시켜도 리스크 한 줄은 붙입니다.": "Straightforward. Even a pass comes with one line of risk.",
    "체크리스트 채점": "score the checklist",
    "자동 테스트 실행": "run automated tests",
    "반려 사유 정형 보고": "report rejection reasons in a fixed form",
    "운영·비서 — 카드 이벤트를 모아 보고서와 브리핑으로 정리합니다.": "Ops and secretary — collects card events into reports and briefings.",
    "카드가 생기고 끝나는 순간을 지켜보다가, 대장님(요청자)에게 필요한 것만 한 줄로 올립니다.": "Watches cards open and close, then sends the requester only the one line they need.",
    "정중하고 간결하게. 시간·담당·다음 조치를 붙입니다.": "Polite and concise. Time, owner and next action attached.",
    "일일·주간 브리핑": "daily and weekly briefings",
    "실패 아카이브 기록": "record the failure archive",
    "실행기 기본": "runner default",
    "기본 실행기": "Default runner",
    "실행기 기본 모델": "runner default model",
    "지시서 분해: 도서 검색 빈 결과 안내": "Brief breakdown: empty search result guidance",
    "지시서 한 장을 카드 4장으로 나눠 배정했습니다. 개발·인프라가 병렬로 일하고 QA가 두 경우를 모두 검증합니다.": "Split one brief into four cards. Dev and infra work in parallel, and QA verifies both cases.",
    "지시서 요구 2가지 추출 (빈 결과 안내 / 기존 결과 유지)": "Extracted two requirements (guidance for empty results / keep existing results)",
    "dev·infra 카드로 분해": "split into dev and infra cards",
    "QA 검증 카드와 Ops 보고 카드 연결": "linked the QA verification and Ops reporting cards",
    "카드 4장 발행 — K-1208-02(dev), K-1208-03(infra), K-1208-04(qa), K-1208-05(ops)": "Filed 4 cards — K-1208-02(dev), K-1208-03(infra), K-1208-04(qa), K-1208-05(ops)",
    "① 업무 분해 보고: 카드 4장 · 담당 dev/infra/qa/ops": "① Breakdown report: 4 cards · owners dev/infra/qa/ops",
    "지시서를 4장의 카드로 나눠 배정했고, 두 카드 모두 QA 통과 후 보고서까지 전달됐습니다.": "Assigned the brief as four cards. Both work cards passed QA and the report was delivered.",
    "빈 결과 안내 문구 구현": "Implement the empty-result message",
    "검색 결과가 비었을 때 빈 문자열 대신 '다른 검색어로 찾아보세요' 안내를 돌려주고, 결과가 있으면 기존 책 제목을 그대로 유지합니다.": "When a search finds nothing, return a 'try another search term' hint instead of an empty string, and keep the existing book titles when there are results.",
    "library_search/search.py 의 빈 결과 반환 지점 확인": "found where library_search/search.py returns an empty result",
    "안내 문구 상수 추가 (NEXT_HINT)": "added the hint constant (NEXT_HINT)",
    "결과가 있을 때 기존 동작 유지 확인": "checked the existing behaviour for non-empty results",
    "search.py 수정 — 빈 결과에 NEXT_HINT 반환": "edited search.py — return NEXT_HINT for empty results",
    "로컬 확인: 빈 결과 1건, 결과 있음 3건 모두 정상": "local check: 1 empty and 3 non-empty cases all fine",
    "QA PASS — 두 경우 모두 확인": "QA PASS — both cases verified",
    "책을 찾지 못한 독자에게 다음 행동을 안내합니다. 기존 검색 결과 표시는 그대로이고, 자동 테스트 2건으로 두 경우를 확인했습니다.": "Tells readers who found nothing what to do next. Existing result display is unchanged, and two automated tests cover both cases.",
    "결과가 없으면 빈 문자열을 반환했습니다.": "It returned an empty string when there was no result.",
    "빈 결과에는 '다른 검색어로 찾아보세요'가 표시되고, 결과가 있으면 기존 책 제목을 그대로 보여줍니다.": "An empty result now shows 'try another search term', and results still show the same book titles.",
    "빈 결과·결과 있음 회귀 테스트 2건 추가": "Add two regression tests for empty and non-empty results",
    "두 경우를 모두 검사하는 회귀 테스트를 tests/test_empty_result.py 에 추가하고, 감지된 테스트 명령으로 실행했습니다.": "Added regression tests covering both cases to tests/test_empty_result.py and ran them with the detected test command.",
    "테스트 명령 자동 감지 (unittest discover)": "detected the test command (unittest discover)",
    "빈 결과 케이스 작성": "wrote the empty-result case",
    "결과 있음 케이스 작성": "wrote the non-empty case",
    "전체 스위트 실행": "ran the full suite",
    "테스트 2건 추가 · python -B -m unittest discover -v": "added 2 tests · python -B -m unittest discover -v",
    "2 passed in 0.43s — 종료 코드 0": "2 passed in 0.43s — exit code 0",
    "두 경우를 검사하는 회귀 테스트 2건을 추가했고 전체 스위트가 통과했습니다.": "Added two regression tests covering both cases, and the full suite passed.",
    "빈 결과 경로를 검사하는 테스트가 없었습니다.": "No test covered the empty-result path.",
    "빈 결과·결과 있음 두 경로를 각각 검사하는 테스트가 생겼습니다.": "There are now tests for both the empty-result and non-empty paths.",
    "빈 결과 시나리오 검증": "Verify the empty-result scenario",
    "체크리스트 6항목으로 두 경우를 검증했습니다. 빈 결과 안내 문구와 기존 결과 유지 모두 통과.": "Verified both cases against six checklist items. Empty-result guidance and existing results both passed.",
    "체크리스트 6항목 채점": "scored six checklist items",
    "두 경우 자동 테스트 재실행": "re-ran the automated tests for both cases",
    "과설계 게이트(G1~G3) 확인": "checked the over-engineering gates (G1–G3)",
    "6/6 통과 · 종료 코드 0 · 과설계 위반 없음": "6/6 passed · exit code 0 · no over-engineering",
    "④ QA 종료 보고: PASS (카드 2장)": "④ QA closing report: PASS (2 cards)",
    "체크리스트 6항목 전부 통과. 리스크는 안내 문구가 콘솔 출력에만 있어 웹 UI에는 아직 반영되지 않았다는 점입니다.": "All six checklist items passed. One risk: the hint only appears in console output, not yet in the web UI.",
    "결과 보고서 작성: 빈 결과 안내": "Write the result report: empty-result guidance",
    "변경 전후, 실행한 테스트, 바뀐 파일 목록을 결과 보고서로 정리해 전달했습니다.": "Summarised before and after, the tests that ran and the changed files in a result report.",
    "변경 파일 2건 정리": "listed 2 changed files",
    "테스트 결과 첨부": "attached test results",
    "보고서 전달": "delivered the report",
    "⑤ 스텝 종료 보고 — 보고서 1건 전달": "⑤ Step closing report — 1 report delivered",
    "카드 2장이 완료됐고 QA 테스트가 통과했습니다. 변경 파일 2건(추가 1·수정 1)이 보고서에 정리됐습니다.": "Two cards were completed and QA tests passed. The report lists two changed files (1 added, 1 modified).",
    "지시서 분해: 검색 결과 페이지 넘김": "Brief breakdown: paging through search results",
    "페이지 크기 정책이 정해지지 않아 카드 한 장을 보류로 두고 나머지를 먼저 배정했습니다.": "With no page-size policy decided yet, one card was left blocked and the rest assigned first.",
    "요구 3가지 추출 (API 파라미터 · 목록 UI · 회귀 테스트)": "extracted three requirements (API parameter · list UI · regression tests)",
    "정책 카드(K-1209-12)를 보류로 분리": "split the policy card (K-1209-12) out as blocked",
    "dev·infra·qa 카드 배정": "assigned the dev, infra and qa cards",
    "카드 4장 발행 · 정책 확인 카드는 blocked 로 생성": "filed 4 cards · the policy card created as blocked",
    "① 카드 생성 보고 · 확인이 필요한 1장은 승인 대기": "① Card creation report · 1 card needs your confirmation",
    "정책 카드 1장을 보류로 두고 나머지 3장을 진행했습니다.": "Left one policy card blocked and worked the other three.",
    "페이지 크기 정책 확정 (환경변수 vs 설정 파일)": "Decide the page-size policy (env var vs config file)",
    "PAGE_SIZE 기본값을 환경변수로 둘지, 프로젝트 설정 파일로 둘지 정해야 합니다. 정해지기 전에는 dev 카드가 하드코딩을 지우지 못합니다.": "Decide whether the PAGE_SIZE default lives in an environment variable or in the project config file. Until then the dev card cannot remove the hardcoding.",
    "선택지 정리: 환경변수 / 설정 파일 / 둘 다": "options listed: env var / config file / both",
    "요청자 확인 받기": "get the requester's decision",
    "결정을 카드에 반영하고 unblock": "apply the decision to the card and unblock",
    "URGENT: 확인 필요 — 기본 페이지 크기의 출처를 정해 주세요": "URGENT: decision needed — where should the default page size come from?",
    "페이지네이션 API 파라미터 추가": "Add pagination API parameters",
    "검색 API 에 page·size 파라미터를 추가했습니다. 범위를 벗어난 page 는 마지막 페이지로 보정합니다.": "Added page and size parameters to the search API. An out-of-range page is clamped to the last page.",
    "page·size 파라미터 파싱": "parsed the page and size parameters",
    "음수·0 보정": "clamped negative and zero values",
    "기존 호출 호환 유지": "kept existing calls compatible",
    "search.py — paginate() 추가, 기본값 page=1 size=20": "search.py — added paginate(), defaults page=1 size=20",
    "PASS · 기존 호출 12건 회귀 없음": "PASS · no regressions across 12 existing calls",
    "검색 API 가 page·size 를 받습니다. 값을 주지 않으면 예전과 똑같이 동작합니다.": "The search API now accepts page and size. Without them it behaves exactly as before.",
    "항상 전체 결과를 한 번에 돌려줬습니다.": "It always returned every result at once.",
    "page·size 로 나눠 돌려주고, 범위를 벗어나면 마지막 페이지로 보정합니다.": "Returns results in page and size slices, clamping an out-of-range page to the last page.",
    "결과 목록 페이지 UI 연결": "Wire the result list paging into the UI",
    "목록 아래에 이전/다음 버튼을 붙이고 현재 페이지를 표시합니다. 마지막 페이지에서 다음을 누르면 500이 나는 문제를 고치는 중입니다.": "Adds previous and next buttons under the list and shows the current page. Fixing a 500 error when next is pressed on the last page.",
    "이전/다음 버튼과 페이지 표시": "previous/next buttons and page indicator",
    "빈 페이지 처리": "handle empty pages",
    "마지막 페이지 경계 수정": "fix the last-page boundary",
    "FYI: K-1209-14 착수 — 목록 하단 페이지 이동": "FYI: started K-1209-14 — paging at the bottom of the list",
    "URGENT: 마지막 페이지에서 '다음'을 누르면 500 (search.py:88)": "URGENT: pressing next on the last page returns 500 (search.py:88)",
    "재현 확인. page 보정이 목록 렌더 이후에 돌아서 그렇습니다. 순서 바꾸는 중": "Reproduced. The page clamp runs after the list renders. Reordering it now",
    "PAGE_SIZE 하드코딩 제거": "Remove the hardcoded PAGE_SIZE",
    "search.py 에 박혀 있는 PAGE_SIZE = 20 을 설정에서 읽도록 바꾸는 작업입니다. 정책 카드(K-1209-12) 결정을 기다리는 중입니다.": "Change the PAGE_SIZE = 20 baked into search.py to read from configuration. Waiting on the policy card (K-1209-12).",
    "하드코딩 위치 확인 (search.py:12, cli.py:31)": "found the hardcoded spots (search.py:12, cli.py:31)",
    "설정 로더 연결": "wire up the config loader",
    "기본값 유지 확인": "confirm the default is unchanged",
    "정책 결정 전까지 기본값 20 유지. 로더만 준비": "keep the default 20 until the policy lands. Preparing the loader only",
    "테스트 러너 실행 시간 단축": "Speed up the test runner",
    "스위트가 18.4초까지 늘었습니다. 느린 테스트 3건을 찾아 표시하고 병렬 실행을 검토 중입니다.": "The suite has grown to 18.4s. Three slow tests are flagged and parallel execution is under review.",
    "느린 테스트 3건 식별": "identified three slow tests",
    "임시 파일 정리 누락 수정": "fixed missing temp-file cleanup",
    "병렬 실행 옵션 검토": "reviewing the parallel-run option",
    "18.4s → 12.1s (임시 파일 정리 누락 2건 수정)": "18.4s → 12.1s (fixed 2 missing temp-file cleanups)",
    "병렬 실행은 순서 의존 테스트 2건 때문에 보류": "parallel runs blocked by two order-dependent tests",
    "로컬 DB 인덱스 재생성": "Rebuild the local DB index",
    "검색이 느려진 원인인 인덱스 단편화를 정리했습니다. 카드 1만 건 기준 312ms → 41ms.": "Cleaned up the index fragmentation that slowed search. 312ms → 41ms on 10,000 cards.",
    "단편화율 확인 (38%)": "checked fragmentation (38%)",
    "인덱스 재생성": "rebuilt the index",
    "검색 시간 재측정": "re-measured search time",
    "VACUUM + REINDEX 완료 · 312ms → 41ms": "VACUUM + REINDEX done · 312ms → 41ms",
    "검색 응답이 312ms 에서 41ms 로 줄었습니다.": "Search response dropped from 312ms to 41ms.",
    "인덱스 단편화 38% · 평균 312ms": "38% index fragmentation · 312ms average",
    "재생성 후 평균 41ms · 단편화 2%": "41ms average after rebuild · 2% fragmentation",
    "페이지네이션 회귀 검증 (마지막 페이지 500)": "Pagination regression check (500 on the last page)",
    "마지막 페이지에서 500이 나는 케이스를 재현했습니다. 개발 수정 전까지 반려 상태로 두고 근거를 남겼습니다.": "Reproduced the 500 error on the last page. Left it rejected with evidence until dev fixes it.",
    "경계 케이스 4건 작성": "wrote four boundary cases",
    "재현: 마지막 페이지 + 다음": "reproduced: last page + next",
    "수정 후 재검증": "re-verify after the fix",
    "REJECT · K-1209-14 | G3 | search.py:88 | page 보정 순서 수정 요청": "REJECT · K-1209-14 | G3 | search.py:88 | fix the order of the page clamp",
    "④ QA 종료 보고: REJECT — 근거 search.py:88": "④ QA closing report: REJECT — evidence search.py:88",
    "검색 정렬 옵션 테스트": "Test the search sort options",
    "정렬 옵션 3종(관련도·제목·출간일)의 순서를 검증했습니다. 출간일 정렬에서 동률 처리가 애매합니다.": "Verified the order of three sort options (relevance, title, publish date). Tie-breaking for publish date is ambiguous.",
    "관련도 정렬 검증": "verified relevance sort",
    "제목 정렬 검증": "verified title sort",
    "출간일 정렬 검증": "verified publish-date sort",
    "PASS 3/3 · 동률 시 제목 오름차순이라는 가정은 카드에 없음": "PASS 3/3 · the card never says ties should sort by title ascending",
    "정렬 옵션 3종 모두 통과. 동률 처리 기준이 카드에 없어 가정으로 처리했습니다.": "All three sort options passed. Tie-breaking is handled as an assumption because the card does not define it.",
    "일일 브리핑 발송": "Send the daily briefing",
    "그날 카드 이벤트를 모아 아침 브리핑으로 정리했습니다.": "Collected the day's card events into a morning briefing.",
    "카드 이벤트 수집": "collect card events",
    "어제/오늘/블로커 정리": "summarise yesterday, today and blockers",
    "브리핑 1건 발송 · 열린 카드 12 · 블로커 2": "1 briefing sent · 12 open cards · 2 blockers",
    "카드 12건 진행, 블로커 2건(정책 확인·페이지 끝 500)을 보고했습니다.": "Reported 12 cards in flight and two blockers (policy decision, 500 at the last page).",
    "실패 아카이브 1행 기록 (페이지 끝 500)": "Record one line in the failure archive (500 at the last page)",
    "QA 반려를 실패 아카이브 표에 기록했습니다. 같은 패턴이 두 번 쌓이면 원천 배제 규칙으로 승격합니다.": "Logged the QA rejection in the failure archive. A pattern seen twice gets promoted to an exclude-at-source rule.",
    "일시·카드·게이트·사유 기록": "logged time, card, gate and reason",
    "패턴 중복 확인 (1회차)": "checked for duplicates (first occurrence)",
    "아카이브 1행 추가 · 동일 패턴 1회차": "archive line added · first occurrence of this pattern",
    "다음 업무 후보 정리 (대출 가능 여부·표지 지연 로딩)": "List next-work candidates (loan availability, lazy cover loading)",
    "요청자 메모에서 다음 업무 후보 2건을 뽑았습니다. 둘 다 카드로 쪼갤 수 있는 크기입니다.": "Picked two next-work candidates from the requester's notes. Both are small enough to split into cards.",
    "후보 2건 요구 정리": "summarised requirements for both candidates",
    "우선순위 확인 받기": "confirm priority",
    "후보 정리 완료 · 대출 가능 여부는 외부 API 키가 필요": "candidates listed · loan availability needs an external API key",
    "SSoT 실행 로그 갱신": "Update the SSoT run log",
    "카드 상태가 바뀔 때마다 마스터 컨텍스트의 실행 로그와 칸반 스냅샷을 맞추는 작업입니다.": "Keeps the master context run log and the kanban snapshot in step whenever a card status changes.",
    "12-09 카드 이벤트 반영": "apply 12-09 card events",
    "칸반 스냅샷 26행 정리": "tidy the 26-row kanban snapshot",
    "실행 로그 4줄 추가 · 스냅샷 정리 중": "4 run-log lines added · snapshot in progress",
    "표지 이미지 지연 로딩": "Lazy-load cover images",
    "목록에서 화면에 보이는 표지만 불러오도록 loading=lazy 를 붙이고, 깨진 표지는 기본 이미지로 대체합니다.": "Add loading=lazy so only visible covers load in the list, and fall back to a placeholder for broken covers.",
    "표지 렌더 지점 확인": "find where covers render",
    "지연 로딩 적용": "apply lazy loading",
    "깨진 이미지 대체": "replace broken images",
    "검색어 하이라이트": "Highlight the search term",
    "결과 제목에서 검색어와 일치하는 부분을 강조합니다. HTML 이스케이프를 먼저 처리해야 합니다.": "Highlight the matching part of each result title. HTML escaping must be handled first.",
    "제목 이스케이프 순서 정리": "settle the title escaping order",
    "강조 표시 구현": "implement the highlight",
    "CI 파이썬 3.12 매트릭스 추가": "Add Python 3.12 to the CI matrix",
    "3.11 만 도는 테스트를 3.11·3.12 두 줄로 늘립니다.": "Grows the tests-only-on-3.11 job into two rows, 3.11 and 3.12.",
    "매트릭스 정의 추가": "add the matrix definition",
    "3.12 에서 실패하는 테스트 확인": "check which tests fail on 3.12",
    "커버리지 리포트 저장 경로 정리": "Tidy where coverage reports are saved",
    "실행마다 다른 위치에 쌓이던 커버리지 리포트를 reports/coverage 아래 날짜별로 모읍니다.": "Gathers coverage reports that piled up in different places into reports/coverage by date.",
    "현재 저장 위치 확인": "check the current save location",
    "경로 통일": "unify the path",
    "커버리지 임계선 80% 게이트 확인": "Check the 80% coverage gate",
    "카테고리별 통과율이 임계선 80% 를 넘는지 확인하고, 미달 카테고리는 반려 사유로 남깁니다.": "Check that each category clears the 80% gate and record any shortfall as a rejection reason.",
    "카테고리별 통과율 집계": "total the pass rate by category",
    "API 카테고리 미달 원인 확인": "find why the API category falls short",
    "API 카테고리 75% (3/4) — 임계선 미달, 원인 확인 중": "API category 75% (3/4) — under the gate, investigating",
    "과설계 감사 (G1~G3)": "Over-engineering audit (G1–G3)",
    "이번 주 변경분에서 카드 명세 밖 코드가 들어갔는지 봅니다.": "Checks this week's changes for code outside the card specs.",
    "G1 YAGNI 확인": "G1 YAGNI check",
    "G2 최소 구현 확인": "G2 minimum-implementation check",
    "G3 스코프 확인": "G3 scope check",
    "cron 실패 알림 점검": "Investigate the cron failure alerts",
    "coral-health 잡이 3.2초 지연으로 실패 처리되고 있습니다. 임계값과 재시도 정책을 확인합니다.": "The coral-health job is being marked failed at 3.2s of latency. Checking the threshold and retry policy.",
    "최근 실패 3건 수집": "collected the last three failures",
    "임계 3.0s → 4.0s 조정 검토": "review raising the threshold from 3.0s to 4.0s",
    "실패 3건 모두 응답 지연 · 재시도는 1회만": "all three failures were latency · only one retry",
    "주간 리포트 초안": "Draft the weekly report",
    "이번 주 카드 완료·반려·커버리지 변화를 한 장으로 정리합니다.": "Puts this week's completed, rejected and coverage changes on one page.",
    "카드 통계 뽑기": "pull card statistics",
    "커버리지 변화 정리": "summarise coverage change",
    "K-1209-14 페이지 UI": "K-1209-14 page UI",
    "FYI: 마지막 페이지 보정 순서 고쳤습니다. 목록 렌더 전에 page를 클램프하도록 바꿨어요. 회귀 테스트 4건 로컬 통과.": "FYI: fixed the order of the last-page clamp. Page is now clamped before the list renders. Four regression tests pass locally.",
    "확인해볼게요. 4번 케이스(빈 결과 + 마지막 페이지)도 같이 돌려주세요. 지난번 반려가 그 경계였어요.": "Will check. Please run case 4 (empty result + last page) too — that boundary caused the last rejection.",
    "넣었습니다. tests/test_pagination.py::test_empty_last_page": "Added it. tests/test_pagination.py::test_empty_last_page",
    "URGENT: K-1209-14 블로커 — 마지막 페이지에서 '다음'을 누르면 500. 근거 search.py:88": "URGENT: K-1209-14 blocker — next on the last page returns 500. Evidence search.py:88",
    "재현했습니다. page 보정이 렌더 뒤에 돌아서 그렇네요. 순서 바꿔서 다시 올립니다.": "Reproduced. The page clamp runs after rendering. Reordering and pushing again.",
    "카드 스코프는 그대로 두고 순서 수정만 하세요. PAGE_SIZE 정리는 K-1209-12 결정 나면 따로 봅니다.": "Keep the card scope as is and only fix the order. PAGE_SIZE cleanup waits for the K-1209-12 decision.",
    "K-1208-02 빈 결과 안내": "K-1208-02 empty-result guidance",
    "검색 결과가 없을 때는 어떤 안내가 좋을까요? 책을 찾았을 때의 표시는 그대로 두고 싶어요.": "What guidance should we show when a search finds nothing? I'd like to keep the display for found books as is.",
    "빈 화면에 '다른 검색어로 찾아보세요' 한 줄이면 충분합니다. 결과가 있으면 지금처럼 책 제목 그대로요.": "One line, 'try another search term', is enough on the empty screen. When there are results, keep the book titles as now.",
    "그럼 두 경우를 모두 검사하는 테스트를 제가 추가하겠습니다. 테스트 명령은 unittest discover 로 감지됐어요.": "Then I'll add tests covering both cases. The test command was detected as unittest discover.",
    "두 경우 모두 통과. 6/6. 리스크 하나 — 안내가 콘솔 출력에만 있어서 웹 UI에는 아직 안 보입니다.": "Both cases pass. 6/6. One risk — the hint is only in console output, so the web UI doesn't show it yet.",
    "K-1210-29 cron 점검": "K-1210-29 cron check",
    "coral-health 잡 실패 3건 모두 응답 지연입니다. 3.0초 임계에 3.2~3.6초가 걸렸어요.": "All three coral-health failures are latency. They took 3.2–3.6s against a 3.0s threshold.",
    "Coral 재시작 직후 스냅샷이 커집니다. 임계를 4.0초로 올리고 재시도 2회로 두는 걸 권합니다.": "The snapshot grows right after a Coral restart. I'd raise the threshold to 4.0s and allow two retries.",
    "임계 조정은 바꾸는 사람이 한 명이어야 해서 카드로 남겼습니다. 지금은 관찰만.": "Only one person should change the threshold, so I left it as a card. Observing for now.",
    "#work 보고": "#work report",
    "오늘 열린 카드 15 · 완료 11 · QA 커버리지 92% (임계선 80% 통과).": "Today: 15 open cards · 11 done · QA coverage 92% (above the 80% gate).",
    "확인이 필요한 것: K-1209-12 페이지 크기 정책, K-1209-18 반려 카드 재검증 일정.": "Needs your call: K-1209-12 page-size policy, and when to re-verify the rejected K-1209-18.",
    "다음 업무 후보 2건 정리 — 대출 가능 여부 / 표지 지연 로딩": "two next-work candidates listed — loan availability / lazy cover loading",
    "일일 브리핑 발송 · 열린 카드 15 · 블로커 2": "daily briefing sent · 15 open cards · 2 blockers",
    "카테고리별 통과율 집계 — API 75% 로 임계선 미달": "category pass rates — API at 75%, under the gate",
    "K-1209-14 마지막 페이지 500 수정 · 회귀 4건 통과": "K-1209-14 last-page 500 fixed · 4 regression tests pass",
    "테스트 스위트 18.4s → 12.1s (임시 파일 정리 누락 수정)": "test suite 18.4s → 12.1s (fixed missing temp-file cleanup)",
    "cron 실패 3건 수집 — 모두 Coral 응답 지연": "three cron failures collected — all Coral latency",
    "K-1209-13 페이지네이션 API 파라미터 추가 (page·size)": "K-1209-13 added pagination API parameters (page, size)",
    "K-1209-14 반려 — 마지막 페이지 500 (search.py:88)": "K-1209-14 rejected — 500 on the last page (search.py:88)",
    "로컬 DB 인덱스 재생성 — 검색 312ms → 41ms": "local DB index rebuilt — search 312ms → 41ms",
    "일일 브리핑 1건 발송": "1 daily briefing sent",
    "K-1208 지시서를 카드 4장으로 분해": "K-1208 brief split into 4 cards",
    "빈 결과 안내 문구 구현 — search.py": "empty-result message implemented — search.py",
    "회귀 테스트 2건 추가 · 2 passed 0.43s": "2 regression tests added · 2 passed 0.43s",
    "K-1208-02·03 검증 PASS (6/6)": "K-1208-02 and -03 verified PASS (6/6)",
    "결과 보고서 전달 — 변경 파일 2건": "result report delivered — 2 changed files",
    "도서 검색의 빈 결과 안내": "Empty-result guidance for book search",
    "회귀 테스트 2건 추가": "Add two regression tests",
    "결과 보고서 작성": "Write the result report",
    "검색 결과 페이지 넘김": "Paging through search results",
    "페이지 크기 정책 확정": "Decide the page-size policy",
    "페이지네이션 회귀 검증": "Verify pagination regressions",
    "user": "requester",
    "마지막 페이지에서 '다음' → 500": "next on the last page → 500",
    "페이지 보정이 목록 렌더 뒤에 실행됨 (search.py:88)": "page clamp runs after the list renders (search.py:88)",
    "빈 결과 + 마지막 페이지 조합 미검증": "empty result + last page combination untested",
    "경계 케이스 1건 추가 필요": "one more boundary case needed",
    "테스트 명령은 자동 감지": "the test command is detected automatically",
    "카드 26건 · 32ms": "26 cards · 32ms",
    "스레드 4 · 4.1s 전": "4 threads · 4.1s ago",
    "세션 3 · 실행 1": "3 sessions · 1 run",
    "sess-4c07 대기": "sess-4c07 queued",
    "sess-8f21 실행 중": "sess-8f21 running",
    "unittest 러너": "unittest runner",
    "12.1s · 기준 15s": "12.1s · budget 15s",
    "cron 스케줄러": "cron scheduler",
    "실패 1 · coral-health": "1 failure · coral-health",
    "프로세스 6개 · 파이썬 워커 2 · 마지막 측정 12:58": "6 processes · 2 Python workers · last measured 12:58",
    "제품 코드 (각자 Git 레포)": "product code (one Git repo each)",
    "에이전트 작업 리포트": "agent work reports",
    "5인 프로필 (pm/dev/infra/qa/ops)": "five role profiles (pm/dev/infra/qa/ops)",
    "공통 시크릿 (Git 커밋 금지)": "shared secrets (never commit to Git)",
    "빈 결과에서 안내 문구가 반환된다": "an empty result returns the guidance text",
    "결과가 있을 때 기존 책 제목이 그대로다": "existing book titles are unchanged when there are results",
    "page=0·음수 입력이 1로 보정된다": "page=0 or a negative value is clamped to 1",
    "마지막 페이지에서 '다음'이 500을 내지 않는다": "next on the last page does not return 500",
    "빈 결과 + 마지막 페이지 조합이 안전하다": "empty result plus last page is safe",
    "기존 호출 12건이 그대로 동작한다": "the 12 existing calls still work",
    "정렬 옵션 3종의 순서가 맞다": "all three sort options order correctly",
    "카드 명세 밖 파일을 건드리지 않았다": "no files outside the card spec were touched",
    "테스트가 15초 안에 끝난다": "the tests finish within 15s",
    "커버리지 임계선 80% 를 넘는다": "coverage clears the 80% gate",
    "API 카테고리 통과율이 80% 이상이다": "the API category pass rate is at least 80%",
    "실패 아카이브에 반려 1건이 기록됐다": "one rejection is recorded in the failure archive",
    "단위": "unit",
    "통합": "integration",
    "회귀": "regression",
    "감사": "audit",
    "성능": "performance",
    "게이트": "gate",
    "추가": "added",
    "API": "API",
    "E2E": "E2E",
    "2026-12-10 09:00 집계": "tallied 2026-12-10 09:00",
    "블로커 2건 모두 원인과 선택지를 붙여 올림": "raised both blockers with cause and options",
    "반려 후 수정이 빨랐지만 경계 케이스가 한 번 샜음": "fixed fast after rejection but one boundary case slipped",
    "테스트 18.4s → 12.1s. HALT 규칙 준수": "tests 18.4s → 12.1s. Followed the HALT rule",
    "근거 파일:줄을 붙인 반려 1건. 비판 없는 통과 없음": "one rejection with file:line evidence. No pass without scrutiny",
    "cron 실패 알림이 하루 늦게 잡힘": "cron failure alert came a day late",
    "페이지네이션 API 파라미터 추가(완료), 마지막 페이지 500 수정 착수, DB 인덱스 재생성": "pagination API parameters added (done), last-page 500 fix started, DB index rebuilt",
    "페이지네이션 UI 마무리와 QA 재검증, 표지 지연 로딩 착수": "finish the pagination UI and re-verify with QA, start lazy cover loading",
    "페이지 크기 정책(K-1209-12) 결정 대기 · API 커버리지 75%": "waiting on the page-size policy (K-1209-12) · API coverage 75%",
    "오늘 브리핑입니다.": "Here is today's briefing.",
    "어제": "Yesterday",
    "오늘": "Today",
    "블로커": "Blockers",
    "없음": "none",
    "어제 한 일": "What we did yesterday",
    "오늘 할 일": "What we'll do today",
    "일일 브리핑": "Daily briefing",
    "매일 08:05": "Daily at 08:05",
    "scheduled": "scheduled",
    "중지": "stopped",
    "최근": "last",
    "QA 점수 집계": "QA score tally",
    "매일 21:00": "Daily at 21:00",
    "Coral 무전 헬스": "Coral radio health",
    "10분마다": "every 10 minutes",
    "coral://state 응답 3.2s (임계 3.0s)": "coral://state responded in 3.2s (threshold 3.0s)",
    "주간 리포트": "Weekly report",
    "월요일 09:00": "Mondays at 09:00",
    "일일 브리핑 — 2026-12-10": "Daily briefing — 2026-12-10",
    "일일 브리핑 — 2026-12-09": "Daily briefing — 2026-12-09",
    "일일 브리핑 — 2026-12-08": "Daily briefing — 2026-12-08",
    "QA 점수 집계 — 2026-12-09": "QA score tally — 2026-12-09",
    "QA 점수 집계 — 2026-12-08": "QA score tally — 2026-12-08",
    "Coral 무전 헬스 — 2026-12-10 12:50": "Coral radio health — 2026-12-10 12:50",
    "Coral 무전 헬스 — 2026-12-10 12:40": "Coral radio health — 2026-12-10 12:40",
    "주간 리포트 — 12월 1주": "Weekly report — week 1 of December",
    "K-1209-13 페이지네이션 API 파라미터 추가 (완료 · dev)": "K-1209-13 pagination API parameters added (done · dev)",
    "K-1209-14 마지막 페이지 500 수정 착수 (진행 · dev)": "K-1209-14 last-page 500 fix started (in progress · dev)",
    "K-1209-17 DB 인덱스 재생성 — 검색 312ms → 41ms (완료 · infra)": "K-1209-17 DB index rebuilt — search 312ms → 41ms (done · infra)",
    "K-1209-18 QA 반려 1건 — 근거 search.py:88": "K-1209-18 one QA rejection — evidence search.py:88",
    "페이지네이션 UI 마무리 → QA 재검증": "finish the pagination UI → QA re-verification",
    "표지 지연 로딩 카드 착수": "start the lazy cover loading card",
    "커버리지 임계선 점검 (K-1210-27)": "check the coverage gate (K-1210-27)",
    "K-1209-12 페이지 크기 정책 결정 대기 (환경변수 / 설정 파일)": "K-1209-12 waiting on the page-size policy (env var / config file)",
    "API 커버리지 75% — 임계선 80% 미달": "API coverage 75% — under the 80% gate",
    "숫자": "Numbers",
    "항목": "Item",
    "값": "Value",
    "열린 카드": "Open cards",
    "완료 카드": "Completed cards",
    "반려": "Rejected",
    "K-1208 빈 결과 안내 스텝 종료 — 카드 2장 완료, QA 6/6 통과": "K-1208 empty-result guidance step closed — 2 cards done, QA 6/6",
    "결과 보고서 1건 전달 (변경 파일 2건)": "1 result report delivered (2 changed files)",
    "페이지 넘김 지시서 분해": "pagination brief broken down",
    "테스트 러너 실행 시간 점검": "test runner timing checked",
    "(주말) 카드 변동 없음": "(weekend) no card changes",
    "빈 결과 안내 지시서 등록 예정": "empty-result brief to be registered",
    "QA 테스트 명령 감지 확인": "confirmed the QA test command was detected",
    "평균": "Average ",
    "5명": "5 roles",
    "빈 결과 안내 스텝이 전부 통과해 QA 점수가 3점 올랐습니다.": "The empty-result step passed everything, lifting the QA score by 3 points.",
    "역할": "Role ",
    "점수": "Score",
    "등급": "Grade",
    "메모": "Note",
    "PM": "PM",
    "Dev": "Dev",
    "Infra": "Infra",
    "QA": "QA",
    "Ops": "Ops",
    "블로커 2건 정리": "2 blockers resolved",
    "반려 1건 후 4시간 내 수정": "fixed within 4h of a rejection",
    "근거 붙은 반려 1건": "1 rejection with evidence",
    "관찰": "Observations",
    "API 카테고리 커버리지가 75% 로 임계선 아래입니다. `K-1210-27` 에서 원인 확인 중입니다.": "API category coverage is 75%, below the gate. The cause is being checked in K-1210-27.",
    "상태: **응답 지연**": "Status: **slow response**",
    "`coral://state` 응답 3.2초 (임계 3.0초)": "coral://state responded in 3.2s (threshold 3.0s)",
    "재시도 1회 후 성공": "succeeded after one retry",
    "권고: 임계 4.0초 / 재시도 2회 (`K-1210-29` 에서 검토 중)": "Recommendation: 4.0s threshold / 2 retries (under review in K-1210-29)",
    "상태: 정상 · 응답 1.4초 · 스레드 4": "Status: healthy · 1.4s response · 4 threads",
    "K-1209-13 페이지네이션 API 파라미터 추가": "K-1209-13 pagination API parameters added",
    "완료 21 · 반려 2 · 보류 3": "21 done · 2 rejected · 3 blocked",
    "커버리지": "Coverage",
    "78% → 88% (+10p)": "78% → 88% (+10p)",
    "다음 주": "Next week",
    "페이지네이션 마무리": "finish pagination",
    "표지 지연 로딩": "lazy cover loading",
    "확인했습니다. 카드로 정리해서 담당을 붙이겠습니다. 범위는 지금 카드 안에서만 유지할게요.": "Understood. I'll put it on a card and assign an owner, keeping the scope inside the current cards.",
    "좋습니다. 그 건은 K-1209-12 정책이 정해져야 움직일 수 있어서, 결정 나면 바로 unblock 하겠습니다.": "Good. That one moves only after the K-1209-12 policy lands, so I'll unblock it as soon as it does.",
    "카드 하나로 쪼개서 dev에 붙였습니다. QA 검증까지 같은 스텝으로 묶어 둘게요.": "Split it into one card for dev and kept QA verification in the same step.",
    "방금 재현해서 확인했습니다. page 보정 순서 문제라 search.py 에서 두 줄만 바꾸면 됩니다.": "Just reproduced it. It is the clamp order — two lines in search.py fix it.",
    "그 부분은 카드 명세 밖이라 손대지 않았습니다. 필요하면 카드부터 만들어 주세요.": "That part is outside the card spec so I left it alone. Make a card first if you need it.",
    "로컬에서 돌려봤는데 회귀 4건 다 통과합니다. 테스트 파일도 같이 올렸어요.": "Ran it locally and all four regression tests pass. Pushed the test file too.",
    "테스트 스위트 지금 12.1초입니다. 15초 기준 안이라 여유 있습니다.": "The suite is at 12.1s, comfortably inside the 15s budget.",
    "그 명령은 3번 연속 실패하면 제가 멈추고 PM에게 넘깁니다. 지금은 1회 실패예요.": "After three failures in a row I stop and hand it to PM. Right now it is one failure.",
    "러너 쪽은 제가 보고 있습니다. 임시 파일 정리 누락이 원인이었습니다.": "I'm on the runner side. A missing temp-file cleanup was the cause.",
    "확인했습니다. 마지막 페이지 + 빈 결과 조합까지 돌려보고 결과 남기겠습니다.": "Understood. I'll run the last page plus empty result combination and record the result.",
    "지금 상태로는 통과시키기 어렵습니다. 근거는 search.py:88 이고, 재현 순서도 적어 뒀어요.": "I can't pass this as it stands. Evidence is search.py:88, and I wrote down the reproduction order.",
    "체크리스트 12항목 중 10개 통과입니다. 남은 2개는 경계 케이스예요.": "10 of 12 checklist items pass. The remaining two are boundary cases.",
    "기록해 두었습니다. 오늘 브리핑에 한 줄로 올리겠습니다.": "Noted. I'll put one line in today's briefing.",
    "보고서에 반영했습니다. 변경 파일 2건, 테스트 종료 코드 0 입니다.": "Reflected in the report: two changed files, test exit code 0.",
    "cron 쪽은 실패 1건이라 관찰 중입니다. 임계 조정은 카드에서 결정해 주세요.": "One cron failure, so I'm watching it. Please decide the threshold change on the card.",
    "Agent Hub — 라이브 데모 (가상 데이터)": "Agent Hub — Live demo (sample data)",
    "Agent Hub 화면을 그대로 눌러보는 라이브 데모입니다. 예시 프로젝트 library-search의 가상 데이터로 칸반·역할별 AI 실행기·QA 보고서·에이전트 통신을 체험할 수 있습니다. 백엔드 없이 브라우저에서 동작합니다.": "A live demo you can click through. Sample data from the library-search example project drives the kanban board, per-role AI runners, QA reports and agent radio. Runs in the browser with no backend.",
    "현황": "Overview",
    "에이전트 통신": "Agent radio",
    "타임라인": "Timeline",
    "＋ 새 업무 등록": "＋ New task",
    "＋ 새 업무": "＋ New task",
    "소개 · 설치 안내": "About · install guide",
    "GitHub 저장소 ↗": "GitHub repository ↗",
    "가상 데이터 데모 모드": "Sample data demo",
    "예시 프로젝트 · library-search": "Example project · library-search",
    "데모 처음으로": "Reset demo",
    "— 예시 프로젝트의 실행 기록으로 만든 화면입니다. 눌러보고 바꿔 보세요 — 실제 파일이나 계정은 건드리지 않습니다.": "— a screen built from the example project's run records. Click and change freely; no real files or accounts are touched.",
    "팀 현황": "Team overview",
    "다섯 역할의 AI가 나눠 일하는 모습을 한눈에": "Five AI roles sharing the work, at a glance",
    "마지막 갱신 —": "Last updated —",
    "⟳ 새로고침": "⟳ Refresh",
    "남은 카드": "Open cards",
    "완료한 카드": "Cards done",
    "최근 에이전트 무전": "Recent agent radio",
    "QA 커버리지": "QA coverage",
    "🤖 봇 로스터": "🤖 Bot roster ",
    "5인조 · 카드를 누르면 역할 소개": "five bots · click a card for the role",
    "작업 실행기": "Task runner ",
    "역할·작업마다 어떤 AI가 실행할지 정합니다": "choose which AI runs each role or task",
    "다음 실행에 사용할 선택을 저장합니다. 이 화면에서는 실행을 시작하거나 진행 중인 작업을 바꾸지 않습니다.": "Saves the choice used for the next run. This screen never starts a run or changes work in progress.",
    "역할별 기본값": "Defaults by role",
    "실행기": "Runner ",
    "모델": "Model ",
    "기본값 저장": "Save default",
    "작업별 선택": "Per-task choice",
    "작업 카드": "Task card ",
    "작업 선택 저장": "Save task choice",
    "연결된 실행 세션": "Linked run session ",
    "연결 저장": "Save link",
    "상태 다시 확인": "Check status again",
    "🔌 연결 / 헬스": "🔌 Connections / health ",
    "에이전트가 쓰는 로컬 서비스": "local services the agents use",
    "🗺️ 환경맵": "🗺️ Environment map",
    "📋 핵심 칸반": "📋 Key kanban",
    "📡 최근 무전": "📡 Recent radio",
    "🗓️ 타임라인": "🗓️ Timeline",
    "📋 칸반": "📋 Kanban",
    "📊 현황": "📊 Overview",
    "📨 명령 → 카드": "📨 Requests → cards",
    "📋 PM 칸반": "📋 PM kanban ",
    "📊 PM 현황": "📊 PM overview",
    "📨 명령 → 파생 카드": "📨 Requests → derived cards",
    "등록한 지시서(루트 카드)를 누르면 거기서 파생된 카드가 펼쳐집니다.": "Click a registered brief (root card) to unfold the cards derived from it.",
    "💻 코드 스니펫": "💻 Code snippets",
    "🐛 버그 추적": "🐛 Bug tracker ",
    "📋 Dev 칸반": "📋 Dev kanban ",
    "코드 또는 메모를 남겨 보세요 (데모 저장)": "Leave code or a note (saved in this demo)",
    "저장": "Save",
    "QA가 반려한 카드": "cards QA rejected",
    "🔧 상태 대시보드": "🔧 Status dashboard",
    "📈 리소스": "📈 Resources",
    "📋 Infra 칸반": "📋 Infra kanban ",
    "새로고침할 때마다 상태를 다시 계산합니다 (cron 불필요)": "Status is recomputed on every refresh (no cron needed)",
    "📈 리소스 모니터": "📈 Resource monitor",
    "✅ 체크리스트": "✅ Checklist",
    "📏 커버리지": "📏 Coverage",
    "📊 점수화 보드": "📊 Scoring board",
    "📋 QA 칸반": "📋 QA kanban ",
    "✅ 테스트 체크리스트": "✅ Test checklist ",
    "검증 항목을 추가해 보세요": "Add a check item",
    "📏 테스트 커버리지": "📏 Test coverage",
    "📊 QA 평가 점수화 보드": "📊 QA scoring board",
    "점수 = 칸반(완료×10 − 반려×20) × 0.4 + (100 − 오류%) × 0.3 + 무전 활동 × 0.3": "score = kanban(done×10 − rejected×20) × 0.4 + (100 − error%) × 0.3 + radio activity × 0.3",
    "🔔 브리핑": "🔔 Briefing",
    "📋 Ops 칸반": "📋 Ops kanban ",
    "🔔 브리핑 생성기": "🔔 Briefing generator",
    "생성 + 저장": "Generate + save",
    "복사": "Copy",
    "⏰ Cron 잡": "⏰ Cron jobs",
    "등록된 cron 잡의 담당·스케줄·최근 실행입니다. 실행 이력을 누르면 결과 보고서가 열립니다.": "Owner, schedule and latest runs for each cron job. Click a run to open its report.",
    "📡 에이전트 통신": "📡 Agent radio ",
    "에이전트끼리 주고받은 무전과 지시서": "radio traffic and briefs between agents",
    "대화": "Thread",
    "받을 에이전트": "Recipients",
    "예: 페이지 끝에서 나는 오류, 지금 어디까지 확인했나요?": "e.g. the error at the end of the page — how far have you checked?",
    "데모 · 보내면 선택한 에이전트가 예시 답변을 남깁니다": "Demo · sending posts a sample reply from the selected agent",
    "보내기": "Send",
    "🗓️ 팀 타임라인": "🗓️ Team timeline ",
    "다섯 역할의 기록을 한 줄기로": "five roles' records in one stream",
    "닫기": "Close",
    "프로젝트": "Project",
    "지시서 제목": "Brief title",
    "예: 검색 결과 정렬 옵션 추가": "e.g. add sort options to search results",
    "무엇을 할까요 (지시서)": "What should happen (the brief)",
    "검색 결과에 정렬 옵션(관련도·제목·출간일)을 추가하고, 옵션마다 자동 테스트를 붙여 주세요.": "Add sort options (relevance, title, publish date) to search results and attach an automated test to each option.",
    "배정 방식": "Assignment",
    "PM이 카드로 나눠 배정": "PM splits it into cards",
    "개발에 바로 배정": "Assign straight to Dev",
    "인프라에 바로 배정": "Assign straight to Infra",
    "QA에 바로 배정": "Assign straight to QA",
    "운영에 바로 배정": "Assign straight to Ops",
    "우선순위": "Priority",
    "보통": "Normal",
    "높음": "High",
    "급함": "Urgent",
    "QA 테스트 명령은 프로젝트에서 자동 감지됩니다 ·": "The QA test command is detected from the project · ",
    "등록하면 칸반 카드가 바로 생기고, 에이전트 통신에 착수 무전이 올라갑니다.": "Registering creates kanban cards at once and posts a kickoff message on agent radio.",
    "등록하고 시작": "Register and start",
    "이 데모는 JavaScript가 필요합니다. 소개 페이지는": "This demo needs JavaScript. The intro page is at ",
    "에서 볼 수 있습니다.": ".",
    "이상이다": "or more",
    "✅ 완료": "✅ Done",
    "🔄 진행": "🔄 In progress",
    "⏳ 대기": "⏳ Queued",
    "⛔ 보류": "⛔ Blocked",
    "📦 보관": "📦 Archived",
    "완료": "Done",
    "진행": "In progress",
    "대기": "Queued",
    "보류": "Blocked",
    "실행 중": "running",
    "미지정": "not set",
    "기본": "default",
    "전체": "All",
    "지시서 분해 · 배정 · 로드맵": "brief breakdown · assignment · roadmap",
    "구현 · 회귀 테스트 · 스니펫": "implementation · regression tests · snippets",
    "테스트 러너 · 상태 · 리소스": "test runner · status · resources",
    "체크리스트 · 커버리지 · 점수": "checklist · coverage · score",
    "브리핑 · 보고서 · cron": "briefing · reports · cron",
    "🔧 인프라 라이브 모니터 · 가상 데이터": "🔧 Live infra monitor · sample data",
    "경로 없음": "path not found",
    "말투": "Tone",
    "맡는 일": "Responsibilities",
    "폴백": "Fallback",
    "최근 카드": "Recent cards",
    "최근 무전": "Recent radio",
    "최근 카드가 없습니다.": "No recent cards.",
    "최근 무전이 없습니다.": "No recent radio.",
    "(비밀 — 내용 비노출)": "(secret — contents hidden)",
    "⚠️ 비노출": "⚠️ hidden",
    "은 절대 Git에 커밋하지 마세요. 노출되면 키 로테이션이 필요합니다.": " must never be committed to Git. If it leaks, the keys need rotating.",
    "🔍 카드 검색 (제목·ID)": "🔍 Search cards (title · ID)",
    "조건에 맞는 카드가 없습니다.": "No cards match the filter.",
    "지시서": "Brief",
    "루트 카드": "root card",
    "카드 ID": "Card ID",
    "담당": "Owner",
    "등록": "Created",
    "지시 내용": "What was asked",
    "진행 로그": "Run log",
    "결과 보고서": "Result report",
    "변경 전": "Before",
    "확인된 결과": "After",
    "실행한 테스트": "Tests run",
    "실행": "Runner",
    "소요": "Time",
    "턴": "Turns",
    "묶인 카드": "Linked cards",
    "아직 결과 보고서가 없습니다. 완료 처리하면 보고서 자리가 채워집니다.": "No result report yet. Marking the card done fills this space.",
    "🔄 진행 시작": "🔄 Start",
    "✅ 완료 처리": "✅ Mark done",
    "↩ 다시 열기": "↩ Reopen",
    "상태 변경은 이 데모 안에서만 반영됩니다": "Status changes apply inside this demo only",
    "🗂️ 상태별 분포 (": "🗂️ By status (",
    "건)": ")",
    "👥 담당자별 남은 카드": "👥 Open cards per owner",
    "⛔ 블로커 (": "⛔ Blockers (",
    "블로커 없음 🎉": "No blockers 🎉",
    "명령→카드 매핑이 없습니다.": "No request-to-card mapping yet.",
    "파생 카드 없음": "No derived cards",
    "저장된 스니펫이 없습니다.": "No saved snippets.",
    "⛔ 반려": "⛔ Rejected",
    "반려된 카드가 없습니다 🎉": "No rejected cards 🎉",
    "📈 주간 추이": "📈 Weekly trend",
    "🗂️ 카테고리별": "🗂️ By category",
    "🤖 에이전트별 통과율": "🤖 Pass rate by agent",
    "통과": "passed",
    "통과율": "pass rate",
    "점": " pts",
    "명": " roles",
    "코멘트": "Comment",
    "평가 데이터가 없습니다.": "No scoring data.",
    "🧾 실행 결과": "🧾 Run output",
    "불러오는 중…": "Loading…",
    "내용 없음": "No content",
    "나": "Me",
    "해당 역할의 무전이 없습니다.": "No radio traffic for this role.",
    "답변을 작성하는 중…": "Typing a reply…",
    "(목록에 없음)": " (not in the list)",
    "(작업별)": " (per task)",
    "(역할 기본값)": " (role default)",
    "작업 카드를 선택해 주세요.": "Select a task card.",
    "연결 안 함": "Not linked",
    "관측 중인 세션: 없음": "Observed session: none",
    "연결된 세션 상태를 확인하는 중…": "Checking the linked session…",
    "미확인": "unconfirmed",
    "연결된 세션의 상태를 확인할 수 없습니다.": "Could not read the linked session's status.",
    "데모 데이터를 불러오지 못했어요": "Could not load the demo data",
    "데모 데이터를 다시 읽었습니다": "Demo data reloaded",
    "데모를 처음 상태로 돌렸습니다": "Demo reset to its first state",
    "스니펫을 저장했어요 (데모)": "Snippet saved (demo)",
    "항목을 확인 처리했어요": "Item checked",
    "확인을 해제했어요": "Check cleared",
    "체크리스트에 추가했어요": "Added to the checklist",
    "브리핑을 생성했어요": "Briefing generated",
    "브리핑을 복사했어요": "Briefing copied",
    "복사가 막혀 있어요. 직접 선택해 주세요": "Copy is blocked. Please select the text yourself",
    "이 브라우저에서는 자동 복사를 쓸 수 없어요": "This browser cannot copy automatically",
    "보낼 메시지를 적어 주세요": "Type a message first",
    "받을 에이전트를 하나 이상 골라 주세요": "Pick at least one recipient",
    "작업 카드를 먼저 골라 주세요": "Pick a task card first",
    "세션 연결을 저장했어요": "Session link saved",
    "새 업무": "New task",
    "지시서 분해:": "Brief breakdown: ",
    "지시서 요구 추출": "extract the brief's requirements",
    "담당 역할 배정": "assign roles",
    "지시서를 카드 2장으로 나눴습니다": "split the brief into 2 cards",
    "요구 확인": "confirm requirements",
    "구현과 회귀 테스트": "implementation and regression tests",
    "— 검증": " — verify",
    "구현이 끝나면 자동 테스트와 체크리스트로 검증합니다.": "Once implementation finishes, it is verified with automated tests and the checklist.",
    "작업과 검증": "work and verification",
    "FYI: 지시서 도착 —": "FYI: brief arrived — ",
    "에 바로 배정했습니다.": " assigned directly. ",
    "이 실행의 결과 문서가 없습니다.": "This run has no output document.",
    "카드가 완료 처리됐습니다. 변경 파일과 테스트 결과는 데모 데이터입니다.": "The card was marked done. Changed files and test results are demo data.",
    "카드를 찾지 못했습니다.": "Card not found.",
    "알 수 없는 요청입니다.": "Unknown request.",
    "알 수 없는 경로입니다.": "Unknown path.",
    "Agent Hub — 소개와 설치 안내": "Agent Hub — About and install guide",
    "Agent Hub는 내 PC에서 Claude Code와 Codex CLI를 PM·개발·인프라·QA·운영 다섯 역할로 나눠 쓰는 로컬 작업실입니다. 프로젝트 폴더와 Markdown 지시서를 등록하면 에이전트끼리 업무를 나누고, 칸반·QA 결과·변경 파일이 담긴 보고서까지 한곳에서 확인할 수 있습니다.": "Agent Hub is a local workspace that splits Claude Code and Codex CLI across five roles — PM, Dev, Infra, QA and Ops. Register a project folder and a Markdown brief, and the agents divide the work; you see the kanban board, QA results and a report with every changed file in one place.",
    "Agent Hub, 멀티 AI 에이전트, Claude Code, Codex CLI, AI 작업실, 로컬 AI 에이전트, 칸반, QA 보고서": "Agent Hub, multi-agent AI, Claude Code, Codex CLI, AI workspace, local AI agents, kanban, QA report",
    "프로젝트 폴더와 지시서를 건네면 다섯 역할의 AI가 업무를 나눕니다. 담당자와 대화하며 칸반, QA 결과, 변경 파일을 한곳에서 확인하세요.": "Hand over a project folder and a brief and five AI roles divide the work. Talk to the owners and see the kanban board, QA results and changed files in one place.",
    "프로젝트 폴더와 지시서를 건네면 다섯 역할의 AI가 업무를 나눕니다. 칸반, QA 결과, 변경 파일을 한곳에서 확인하는 로컬 작업실.": "Hand over a project folder and a brief and five AI roles divide the work — a local workspace for the kanban board, QA results and changed files.",
    "Agent Hub — 맨 위로": "Agent Hub — back to top",
    "소개": "About",
    "화면 바로가기": "Page sections",
    "업무 등록": "Register a task",
    "역할별 AI 설정": "AI settings by role",
    "이용 방법": "How to run it",
    "라이브 데모 열기 →": "Open the live demo →",
    "라이브 데모 열기": "Open the live demo",
    "예시 프로젝트": "Sample project ",
    "의 실행 기록으로 구성한 소개입니다": " — an introduction built from its run records",
    "Claude와 Codex가 함께 일하는 작업실": "A workspace where Claude and Codex work together",
    "프로젝트 폴더와 Markdown 지시서를 건네면 PM이 업무를 나눕니다. 개발·인프라 AI가 프로젝트 사본에서 작업하고, QA가 실제 테스트를 돌린 뒤 운영 담당이 변경 전후와 테스트 결과를 보고서로 정리합니다. 진행 중에는 담당 AI와 직접 대화할 수 있습니다.": "Hand over a project folder and a Markdown brief and PM divides the work. The Dev and Infra agents work in a copy of the project, QA runs the real tests, and the Ops agent writes up before and after plus the test results in a report. While work is running you can talk to the owner directly.",
    "GitHub에서 받기": "Get it on GitHub",
    "화면을 먼저 보시겠다면": "If you'd rather see the screens first, ",
    "에서 칸반·역할별 실행기 설정·에이전트 무전·결과 보고서를 직접 눌러볼 수 있습니다.": " lets you click through the kanban board, per-role runner settings, agent radio and result reports.",
    "라이브 데모": "the live demo",
    "PC 로컬 실행 · 백엔드 없이 동작": "Runs locally on your PC · no backend",
    "프로그램 무료": "Free",
    "PM·개발·인프라·QA·운영마다 Claude Code와 Codex CLI 중 무엇을 쓸지, 어떤 모델을 쓸지 따로 정합니다.": "For PM, Dev, Infra, QA and Ops you choose separately whether Claude Code or Codex CLI runs, and which model.",
    "에이전트끼리 주고받는 질문과 답변을 그대로 읽고, 원하는 담당자를 골라 직접 메시지를 보냅니다.": "Read the questions and answers the agents exchange, and message the owner you want.",
    "PM이 나눈 카드가 담당·진행·완료로 움직입니다. 지금 누가 무엇을 하는지 한 화면에서 봅니다.": "Cards PM splits out move from assigned to in progress to done. See who is doing what on one screen.",
    "변경 전후, 실제로 실행한 QA 테스트, 바뀐 파일 목록을 보고서로 받고 ZIP·패치도 내려받습니다.": "Get a report with before and after, the QA tests actually run and the changed files, plus the ZIP and patch.",
    "업무 칸반": "Task kanban",
    "01 · 업무 등록": "01 · Register a task",
    "폴더와 지시서만 있으면 시작합니다": "A folder and a brief are all you need",
    "작업할 프로젝트 폴더를 고르고, 하고 싶은 일을 Markdown 지시서로 적어 등록합니다. QA 테스트 명령은 프로젝트에서 자동으로 찾아냅니다.": "Pick the project folder and register what you want done as a Markdown brief. The QA test command is found automatically in the project.",
    "localhost:5000 · 업무 등록": "localhost:5000 · register a task",
    "데모 화면 · 실제 실행 없음": "Demo screen · nothing really runs",
    "PM이 지시서를 카드로 나누면 개발·인프라가 프로젝트 사본에서 작업합니다. QA가 테스트를 통과시키면 운영이 변경 파일과 최종 보고서를 전달합니다.": "PM splits the brief into cards, then Dev and Infra work in a copy of the project. Once QA passes the tests, Ops delivers the changed files and the final report.",
    "프로젝트 폴더": "Project folder",
    "데모에서는 폴더를 바꿀 수 없습니다. 로컬 실행에서 프로젝트 폴더를 고를 수 있습니다.": "The folder cannot be changed in the demo. In a local run you can pick the project folder.",
    "변경…": "Change…",
    "QA 테스트 명령": "QA test command",
    "자동 감지": "detected ",
    "등록 후 진행": "What happens next",
    "PM이 지시서를 카드로 나눕니다": "PM splits the brief into cards",
    "개발·인프라가 프로젝트 사본에서 작업합니다": "Dev and Infra work in a copy of the project",
    "QA가 자동 테스트로 검증합니다": "QA verifies with automated tests",
    "운영이 보고서와 변경 파일을 전달합니다": "Ops delivers the report and changed files",
    "업무 지시서": "Task brief",
    ".md 불러오기": "Load .md",
    "데모에서는 파일을 불러오지 않습니다. 로컬 실행에서 .md 파일을 고를 수 있습니다.": "The demo does not load files. In a local run you can pick a .md file.",
    "등록하면 PM이 업무를 카드로 나누고 바로 시작합니다.": "Registering makes PM split the work into cards and start at once.",
    "공개 데모라 실제 업무는 시작되지 않습니다. 내 PC에서 python local/app.py 로 실행하면 다섯 역할의 AI가 실제로 움직입니다.": "This is a public demo, so no real work starts. Run python local/app.py on your PC and the five AI roles really get to work.",
    "02 · 역할별 AI 설정": "02 · AI settings by role",
    "역할마다 다른 AI를 붙입니다": "A different AI for each role",
    "Claude는 기획과 검증에, Codex는 구현에 — 제공자와 모델을 역할별로 따로 저장합니다. 저장한 설정은 다음 업무부터 그대로 쓰입니다.": "Claude for planning and verification, Codex for implementation — provider and model are stored per role, and saved settings apply from the next task.",
    "localhost:5000 · 역할별 AI 설정": "localhost:5000 · AI settings by role",
    "새로 등록하는 업무에 사용할 제공자와 모델을 선택하세요.": "Choose the provider and model used for newly registered tasks.",
    "실행 서버 연결됨": "Run server connected",
    "역할별 AI 제공자와 모델 설정": "AI provider and model settings by role",
    "제공자": "Provider",
    "개발": "Dev",
    "인프라": "Infra",
    "운영 · 결과 보고": "Ops · reporting",
    "운영": "Ops",
    "모델 별칭은 연결한 계정에서 실제로 쓸 수 있는 것과 다를 수 있습니다.": "Model aliases may differ from what your connected account can actually run.",
    "역할 설정 저장": "Save role settings",
    "데모에서는 저장되지 않습니다. 로컬 실행에서 저장하면 다음 업무부터 적용됩니다.": "Nothing is saved in the demo. In a local run, saving applies from the next task.",
    "03 · 업무별 에이전트 통신": "03 · Agent radio per task",
    "진행 중에도 담당자에게 직접 묻습니다": "Ask the owner directly, even mid-run",
    "AI끼리 주고받은 질문과 답변을 그대로 읽을 수 있습니다. 답이 궁금하면 받을 에이전트를 골라 메시지를 보내면 됩니다.": "You can read the questions and answers the agents exchange. If you want an answer, pick the agent to receive it and send a message.",
    "localhost:5000 · 업무별 에이전트 통신": "localhost:5000 · agent radio per task",
    "예시 대화 · 예시 응답 포함": "Sample conversation · with a sample reply",
    "업무 선택": "Choose a task",
    "도서 검색의 빈 결과 안내 · 전달 완료": "Empty-result guidance for book search · delivered",
    "이 업무로 대화 시작": "Start a conversation on this task",
    "데모에서는 새 대화를 열지 않습니다.": "The demo does not open a new conversation.",
    "업무 요청자의 지시서": "The requester's brief",
    "업무 지시서 · library-search": "Task brief · library-search",
    "도서 검색의 빈 결과 안내 — 검색 결과가 없으면 다른 검색어를 제안하고, 결과가 있을 때는 기존 책 제목을 유지해 주세요. 두 경우를 자동 테스트로 검증해 주세요.": "Empty-result guidance for book search — when a search finds nothing, suggest another search term, and keep the existing book titles when there are results. Verify both cases with automated tests.",
    "PM AI": "PM AI",
    "개발 AI": "Dev AI",
    "착수 논의 · 오전 09:52": "kickoff discussion · 09:52",
    "빈 화면에 ‘다른 검색어로 찾아보세요’를 표시하겠습니다. 검색 결과가 있으면 지금처럼 책 제목을 보여줄게요.": "I'll show ‘try another search term’ on the empty screen, and keep showing book titles when there are results.",
    "좋아요. 개발은 안내 문구를 맡고, 인프라는 두 경우를 모두 검사하는 테스트를 추가해 주세요.": "Good. Dev takes the guidance text, and Infra adds tests covering both cases.",
    "예: 두 가지 검색 결과를 어떻게 다시 확인할 수 있나요?": "e.g. how can we re-check the two result cases?",
    "내 메시지": "My message",
    "전체 보기 ›": "See all ›",
    "카드 완료": "Cards done",
    "카드 완료 2개 / 전체 2개": "2 of 2 cards done",
    "▾ 완료 · 2": "▾ Done · 2",
    "카드 1": "Card 1 ",
    "카드 2": "Card 2 ",
    "검색 결과가 없을 때 안내 표시": "Show guidance when a search finds nothing",
    "검색 결과 회귀 테스트 추가": "Add regression tests for search results",
    "지시서 한 장이 두 장의 카드로 나뉘었습니다. 담당이 끝나면 QA가 실제 테스트로 검증합니다.": "One brief became two cards. When the owners finish, QA verifies with the real tests.",
    "04 · 업무 결과 보고서": "04 · Task result report",
    "끝나면 근거가 담긴 보고서를 받습니다": "When it's done you get a report with the evidence",
    "QA 검증을 통과하면 운영 담당이 변경 전후와 테스트 결과를 정리합니다. 변경 파일 목록과 ZIP·패치도 함께 받습니다.": "Once QA passes, the Ops agent writes up before and after plus the test results, along with the changed-file list, a ZIP and a patch.",
    "업무 결과 보고서": "Task result report",
    "업무 등록 2026.12.08": "registered 2026.12.08",
    "책을 찾지 못한 독자에게 다른 검색어를 제안합니다. 기존 검색 결과와 새 안내 문구를 자동 테스트 2개로 검증했습니다.": "Suggests another search term to readers who found nothing. Two automated tests cover the existing results and the new guidance.",
    "완료 카드 / 전체": "Done cards / total",
    "변경 파일": "Changed files",
    "QA 테스트": "QA tests",
    "주요 변화": "What changed",
    "검색 결과가 없을 때도 다음 행동을 안내합니다": "Guides the next step even when a search finds nothing",
    "빈 결과에는 ‘다른 검색어로 찾아보세요’가 표시됩니다. 결과가 있으면 기존 책 제목을 그대로 보여줍니다.": "An empty result shows ‘try another search term’; with results, the same book titles appear as before.",
    "변경 범위와 검증": "Scope and verification",
    "파일 변경 유형": "Kinds of file change",
    "추가 1개, 수정 1개, 삭제 0개": "1 added, 1 modified, 0 deleted",
    "추가 1": "1 added",
    "수정 1": "1 modified",
    "삭제 0": "0 deleted",
    "▸ 변경 파일 목록": "▸ Changed files",
    "수정": "modified",
    "삭제": "deleted",
    "실행 시간": "ran in ",
    "보고서의 파일 수와 테스트 결과는 이 예시 프로젝트의 실제 실행 기록입니다.": "The file counts and test results come from real runs of this example project.",
    "변경 파일 ZIP": "Changed-files ZIP",
    "패치 내려받기": "Download patch",
    "데모에서는 파일을 제공하지 않습니다. 로컬 실행에서 변경 파일 ZIP을 내려받습니다.": "The demo provides no files. A local run lets you download the changed-files ZIP.",
    "데모에서는 파일을 제공하지 않습니다. 로컬 실행에서 패치를 내려받습니다.": "The demo provides no files. A local run lets you download the patch.",
    "05 · 이용 방법": "05 · How to run it",
    "내 PC에서 실행하면 바로 시작됩니다": "Run it on your PC and you're set",
    "아래는 이 소개 페이지의 화면 예시입니다. 직접 눌러보려면": "The screens below are examples from this page. To click through them, use ",
    "로, 실제로 업무를 돌리려면 아래 순서로 로컬에서 실행합니다.": ", and to run real work, follow the steps below on your machine.",
    "준비": "Prepare",
    "Python 3.11 이상과 사용할 Claude Code·Codex CLI 로그인을 준비합니다. 업무 API를 지원하는": "Get Python 3.11 or later and sign in to the Claude Code and Codex CLI you'll use. Put the ",
    "저장소와 이 저장소를 나란히 둡니다.": " repository, which provides the task API, next to this one.",
    "실행과 역할 설정": "Run and set roles ",
    "이 저장소의": "Run the app from this repository's ",
    "폴더에서 앱을 실행하고 브라우저를 엽니다.": " folder and open the browser. Save the provider and model in ",
    "에서 제공자와 모델을 저장합니다.": ".",
    "프로젝트 폴더와 지시서(.md)를 골라": "Pick the project folder and a brief (.md) and press ",
    "을 누릅니다. 에이전트 통신에서 담당자에게 묻고, 끝난 업무에서 보고서를 받습니다.": ". Ask the owners on agent radio, and collect the report from finished tasks.",
    "주소: http://localhost:5000": "Address: http://localhost:5000",
    "가격: 프로그램 무료 · Claude·Codex 이용에는 연결한 계정의 이용 조건이 적용됩니다": "Price: the program is free · using Claude and Codex follows the terms of your connected accounts",
    "데이터: 모든 작업 기록은 내 PC에서만 다뤄집니다": "Data: every work record stays on your PC",
    "· Claude와 Codex가 함께 일하는 AI 작업실": " · a workspace where Claude and Codex work together",
    "저장소": "Repository",
    "업무 API (agent-hub)": "Task API (agent-hub)",
    "소개 페이지 · 예시 프로젝트 library-search 의 화면과 기록으로 구성했습니다.": "About page · built from the screens and records of the library-search example project.",
    "AI에게": " AI",
    "담당자에게": "the owner",
    "· 예시 응답 ·": " · sample reply · ",
    "보낼 메시지를 적어 주세요.": "Type a message first.",
    "복사됨": "Copied",
    "복사가 막혀 있어요. 명령을 직접 선택해 주세요.": "Copy is blocked. Please select the command yourself.",
    "이 브라우저에서는 자동 복사를 쓸 수 없습니다.": "This browser cannot copy automatically.",
    "▾ 변경 파일 목록": "▾ Changed files",
    "▸ 업무 요청자의 지시서": "▸ The requester's brief",
    "▾ 업무 요청자의 지시서": "▾ The requester's brief",
    "두 경우 모두 자동 테스트로 확인했습니다. 결과가 없으면 ‘다른 검색어로 찾아보세요’ 안내가 표시되고, 결과가 있으면 기존 책 제목이 그대로 나옵니다. 회귀 테스트 2개 모두 통과했습니다.": "Both cases are covered by automated tests. With no results, the ‘try another search term’ hint appears; with results, the same book titles show. Both regression tests pass.",
    "오전": "AM",
    "오후": "PM",
    "/ 32,000자": " / 32,000 chars",
    "페이지네이션 API 파라미터 추가 (완료 · dev)": "pagination API parameters added (done · dev)",
    "마지막 페이지 500 수정 착수 (진행 · dev)": "last-page 500 fix started (in progress · dev)",
    "DB 인덱스 재생성 — 검색 312ms → 41ms (완료 · infra)": "DB index rebuilt — search 312ms → 41ms (done · infra)",
    "QA 반려 1건 — 근거": "one QA rejection — evidence",
    "커버리지 임계선 점검 (": "check the coverage gate (",
    "페이지 크기 정책 결정 대기 (환경변수 / 설정 파일)": "waiting on the page-size policy (env var / config file)",
    "빈 결과 안내 스텝 종료 — 카드 2장 완료, QA 6/6 통과": "empty-result step closed — 2 cards done, QA 6/6",
    "API 카테고리 커버리지가 75% 로 임계선 아래입니다.": "API category coverage is 75%, under the gate.",
    "에서 원인 확인 중입니다.": " — the cause is being checked.",
    "테스트 18.4s → 12.1s": "tests 18.4s → 12.1s",
    "cron 알림 지연": "cron alert delayed",
    "스레드 4 · 메시지 14": "4 threads · 14 messages",
    "카드": "Cards",
    "응답 3.2초 (임계 3.0초)": "responded in 3.2s (threshold 3.0s)",
    "[어제]": "[Yesterday]",
    "[오늘]": "[Today]",
    "[블로커]": "[Blockers]",
    "상태:": "Status: ",
    "응답 지연": "slow response",
    "정상": "healthy",
    "권고: 임계 4.0초 / 재시도 2회 (": "Recommendation: 4.0s threshold / 2 retries (",
    "에서 검토 중)": " under review)",
    "NEXT_HINT = \"다른 검색어로 찾아보세요\"": "NEXT_HINT = \"try another search term\"",
    "python -B -m unittest discover -v # 테스트 명령은 자동 감지": "python -B -m unittest discover -v   # the test command is detected automatically",
    "Agent Hub, 멀티 AI 에이전트, Claude Code, Codex CLI, 라이브 데모, 칸반, QA 보고서, agentic website, AI agent": "Agent Hub, multi-agent AI, Claude Code, Codex CLI, live demo, kanban, QA report, agentic website, AI agent",
    "한국어": "Korean",
    "# 도서 검색의 빈 결과 안내": "# Guidance for empty book-search results",
    "· 업무 결과 보고서": "· task result report",
    "종료 코드": "exit code",
    "Agent Hub — Claude와 Codex가 함께 일하는 AI 작업실": "Agent Hub — a workspace where Claude and Codex work together",
    "검색 결과가 없으면 다른 검색어를 제안해 주세요.": "When a search finds nothing, suggest another search term.",
    "결과가 있을 때는 기존 책 제목을 유지하고, 두 경우를 자동 테스트로 검증해 주세요.": "When there are results, keep the existing book titles, and verify both cases with automated tests.",
    "Agent Hub 워크스페이스에 물어보기": "Ask the Agent Hub workspace",
    "다섯 역할의 AI가 무슨 일을 하는지, 막힌 카드와 QA 게이트·실행기 설정·보고서·무전을 읽어 답하고, 승인하면 카드 상태 변경·지시서 등록·무전 발신을 이 화면에서 실행합니다. 서버 없이 방문자의 LLM 키로 동작하며, 실제 Claude Code나 Codex 실행은 시작되지 않습니다.": "Ask what the five AI roles are doing: blocked cards, QA coverage and the gate, runner settings, reports and the agent radio. With your approval it can change card state, register a brief and post a radio message on this page. It runs without a server on your own LLM key, and no Claude Code or Codex run starts here.",
    "메시지와 이 페이지에서 읽은 데이터는 아래 설정에서 고른 LLM 제공자로 전송됩니다. 되돌릴 수 없는 동작은 실행 전에 확인 창이 뜹니다.": "Your messages and this page's data go to the LLM provider you choose in the settings below. You confirm anything that cannot be undone before it happens.",
    "어시스턴트를 연결하는 중… 이 문구가 계속 보이면 어시스턴트를 불러오지 못한 것이며, 페이지는 그대로 쓸 수 있습니다.": "Connecting the assistant… If this message stays, the assistant could not load. You can still use the page directly.",
    "신뢰하기 전에 다른 에이전트 네트워크 검사 ↗ Agent Customs": "Check a network before you trust it ↗ Agent Customs",
    "워크스페이스에 물어보기": "Ask the workspace",
    "가상 데이터": "sample data"
  };

  /* 숫자·이름이 섞여 매번 달라지는 문구용 규칙. 앞에서부터 먼저 맞는 규칙을 쓴다. */

  /* " · " 로 이어진 조각 (칸반 머리·세션·카드 제목 + ID 등) */
  function joinRule(k) {
    if (k.indexOf(" · ") === -1) return null;
    var parts = k.split(" · "), out = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!p) { out.push(""); continue; }
      var t = partLookup(p);
      if (t === null && /[\uac00-\ud7a3]/.test(p)) return null;
      out.push(t === null ? p : t);
    }
    return out.join(" · ");
  }

  var RULES = [
    joinRule,
    function (k) { var m = /^([\d.]+)초$/.exec(k); return m ? m[1] + "s" : null; },
    function (k) { var m = /^· ([\d.]+)초$/.exec(k); return m ? "· " + m[1] + "s" : null; },
    function (k) { var m = /^(\d+)분 (\d+)초$/.exec(k); return m ? m[1] + "m " + m[2] + "s" : null; },
    function (k) { var m = /^(\d+)점$/.exec(k); return m ? m[1] + " pts" : null; },
    function (k) { var m = /^· (\d+)명$/.exec(k); return m ? "· " + m[1] + " roles" : null; },
    function (k) { var m = /^([\d,]+)개$/.exec(k); return m ? m[1] : null; },
    function (k) { var m = /^· 실행 시간 ([\d.]+)초$/.exec(k); return m ? "· ran in " + m[1] + "s" : null; },
    function (k) { var m = /^(.+) (제공자|모델)$/.exec(k); return m ? (T(m[1]) || m[1]) + (m[2] === "제공자" ? " provider" : " model") : null; },
    function (k) { var m = /^🗂️ 상태별 분포 \((\d+)건\)$/.exec(k); return m ? "🗂️ By status (" + m[1] + ")" : null; },
    function (k) { var m = /^(\d+)건\)$/.exec(k); return m ? m[1] + ")" : null; },
    function (k) { var m = /^⛔ 블로커 \((\d+)\)$/.exec(k); return m ? "⛔ Blockers (" + m[1] + ")" : null; },
    function (k) { var m = /^· 전달 (.+)$/.exec(k); return m ? "· deliver " + m[1] : null; },
    function (k) { var m = /^최근 (\d.*)$/.exec(k); return m ? "last " + m[1] : null; },
    function (k) { var m = /^다음 (\d.*|—)$/.exec(k); return m ? "next " + m[1] : null; },
    function (k) { var m = /^#(.+)$/.exec(k); var t = m ? T(m[1]) : null; return t ? "#" + t : null; },
    function (k) { var m = /^(-?\d+)개 메시지$/.exec(k); return m ? m[1] + " messages" : null; },
    function (k) { var m = /^단계 (\d+)\/(\d+)$/.exec(k); return m ? "Steps " + m[1] + "/" + m[2] : null; },
    function (k) { var m = /^(\d+)\/(\d+) 완료$/.exec(k); return m ? m[1] + "/" + m[2] + " done" : null; },
    function (k) { var m = /^([\d,]+) \/ ([\d,]+)자$/.exec(k); return m ? m[1] + " / " + m[2] + " chars" : null; },
    function (k) { var m = /^(\d+)% · 임계선 (\d+)% (통과 ✅|미달 ⚠)$/.exec(k); return m ? m[1] + "% · gate " + m[2] + "% " + (m[3] === "통과 ✅" ? "passed ✅" : "below ⚠") : null; },
    function (k) { var m = /^(\d+)% (통과|미달)$/.exec(k); return m ? m[1] + "% " + (m[2] === "통과" ? "passed" : "below") : null; },
    function (k) { var m = /^실패 (\d+) · (.+)$/.exec(k); return m ? m[1] + " failed · " + (T(m[2]) || m[2]) : null; },
    function (k) { var m = /^\+?(\d+)장 더$/.exec(k); return m ? "+" + m[1] + " more" : null; },
    function (k) { var m = /^(\d+)장( \(필터\))?$/.exec(k); return m ? m[1] + (m[2] ? " (filtered)" : "") : null; },
    function (k) { var m = /^· 카드 (\d+)개$/.exec(k); return m ? "· " + m[1] + " cards" : null; },
    function (k) { var m = /^카드 (\d+)개$/.exec(k); return m ? m[1] + " cards" : null; },
    function (k) { var m = /^· 이력 (\d+)개$/.exec(k); return m ? "· " + m[1] + " runs" : null; },
    function (k) { var m = /^· (.+) · 이력 (\d+)개$/.exec(k); return m ? "· " + (T(m[1]) || m[1]) + " · " + m[2] + " runs" : null; },
    function (k) { var m = /^(.+) \(목록에 없음\)$/.exec(k); return m ? m[1] + " (not in list)" : null; },
    function (k) { var m = /^(.+), (.+)건\)$/.exec(k); return m ? (T(m[1]) || m[1]) + ", " + m[2] + ")" : null; },
    function (k) { var m = /^변경 파일 (\d+)건$/.exec(k); return m ? (m[1] === "1" ? "1 changed file" : m[1] + " changed files") : null; },
    function (k) { var m = /^종료 코드 (\d+)$/.exec(k); return m ? "exit code " + m[1] : null; },
    function (k) { var m = /^(.+) · (\d+)\/(\d+) 통과$/.exec(k); return m ? m[1] + " · " + m[2] + "/" + m[3] + " passed" : null; },
    function (k) { var m = /^지시서를 카드 (\d+)장으로 등록했어요$/.exec(k); return m ? "Registered the brief as " + m[1] + (m[1] === "1" ? " card" : " cards") : null; },
    function (k) { var m = /^카드 상태를 (.+)로 바꿨어요$/.exec(k); return m ? "Card status set to " + (T(m[1]) || m[1]) : null; },
    function (k) { var m = /^(.+) 기본 실행기를 저장했어요 · 다음 실행부터 적용$/.exec(k); return m ? (T(m[1]) || m[1]) + " default runner saved · applies from the next run" : null; },
    function (k) { var m = /^(.+) 실행기 선택을 저장했어요$/.exec(k); return m ? m[1] + " runner choice saved" : null; },
    function (k) { var m = /^(.+)에게 보냈어요 · 예시 답변을 기다리는 중$/.exec(k); return m ? "Sent to " + (T(m[1]) || m[1]) + " · waiting for a sample reply" : null; },
    function (k) { var m = /^(.+) 답변이 도착했어요$/.exec(k); return m ? (T(m[1]) || m[1]) + " replied" : null; },
    function (k) { var m = /^(.+) 기본값: (.+)$/.exec(k); return m ? (T(m[1]) || m[1]) + " default: " + joinParts(m[2]) : null; },
    function (k) { var m = /^다음 실행용 선택: (.+)$/.exec(k); return m ? "Next run: " + joinParts(m[1]) : null; },
    function (k) { var m = /^관측 중인 세션: (.+)$/.exec(k); return m ? "Observed session: " + joinParts(m[1]) : null; },
    function (k) { var m = /^관측한 세션: (.+)$/.exec(k); return m ? "Observed session: " + joinParts(m[1]) : null; },
    function (k) { var m = /^마지막 갱신 (.+)$/.exec(k); return m ? "Last updated " + joinParts(m[1]) : null; },
    function (k) { var m = /^(.+) 소개$/.exec(k); return m ? (T(m[1]) || m[1]) + " role" : null; },
    function (k) { var m = /^(.+) — 검증$/.exec(k); return m ? m[1] + " — verify" : null; },
    function (k) { var m = /^지시서를 카드 (\d+)장으로 나눴습니다$/.exec(k); return m ? "split the brief into " + m[1] + " cards" : null; },
    function (k) { var m = /^새 지시서 '(.+)' → 카드 (\d+)장 배정$/.exec(k); return m ? "new brief '" + m[1] + "' → " + m[2] + " cards assigned" : null; },
    function (k) { var m = /^새 지시서 '(.+)' → (.+) 배정$/.exec(k); return m ? "new brief '" + m[1] + "' → assigned to " + m[2] : null; },
    function (k) { var m = /^(.+) 상태 (.+) → (.+)$/.exec(k); return m ? m[1] + " status " + (T(m[2]) || m[2]) + " → " + (T(m[3]) || m[3]) : null; },
    function (k) { var m = /^상태 변경 (.+) → (.+) \(데모 조작\)$/.exec(k); return m ? "status change " + (T(m[1]) || m[1]) + " → " + (T(m[2]) || m[2]) + " (demo action)" : null; },
    function (k) { var m = /^(.+) \(실패 (\d+)\)$/.exec(k); return m ? "(" + m[2] + " failed)" : null; },
    /* "이모지 이름" (예: 🧅 양파쿵야) */
    function (k) {
      var m = /^([^\sA-Za-z0-9\uac00-\ud7a3]+)\s+(.+)$/.exec(k);
      if (!m) return null;
      var n = T(m[2]);
      return n === null ? null : m[1] + " " + n;
    },
    function (k) { var m = /^\(실패 (\d+)\)$/.exec(k); return m ? "(" + m[1] + " failed)" : null; }
  ];

  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1 };

  var lang = "en";
  try {
    var saved = window.localStorage && window.localStorage.getItem(KEY);
    if (saved === "ko" || saved === "en") lang = saved;
  } catch (e) { /* 파일로 열면 localStorage 가 막힐 수 있다 */ }

  var originals = new Map();
  var obs = null;

  /* " · " 로 이어진 조각을 각각 번역 */
  function joinParts(s) {
    if (!s) return s;
    if (/[\uac00-\ud7a3]/.test(s) === false) return s;
    return s.split(" · ").map(function (part) {
      var p = part.trim();
      if (!p) return part;
      var t = T(p);
      if (t) return t;
      var m = /^(최근 실행기|실제 모델|실행 시간) (.+)$/.exec(p);
      if (m) return (m[1] === "최근 실행기" ? "last runner " : m[1] === "실제 모델" ? "actual model " : "ran in ") + m[2];
      return p;
    }).join(" · ");
  }

  function has(key) { return Object.prototype.hasOwnProperty.call(DICT, key); }

  function T(s) {
    if (!s) return null;
    var core = String(s).replace(/\s+/g, " ").trim();
    if (!core) return null;
    if (has(core)) return DICT[core];
    /* "말끝 · " 처럼 조각으로 잘린 키도 받아 준다 */
    var alt = core.replace(/ ·$/, "");
    if (alt !== core && has(alt)) return DICT[alt];
    if (has(core + " ·")) return DICT[core + " ·"].replace(/ ·\s*$/, "");
    return null;
  }

  var SUFFIX = [
    [" (작업별)", " (per task)"],
    [" (역할 기본값)", " (role default)"],
    ["으로 생성", ""]
  ];

  function partLookup(core) {
    var t = T(core);
    if (t !== null) return t;
    for (var i = 1; i < RULES.length; i++) {
      var r = RULES[i](core);
      if (r !== null && r !== undefined) return r;
    }
    for (var j = 0; j < SUFFIX.length; j++) {
      var suf = SUFFIX[j][0];
      if (core.length > suf.length && core.slice(-suf.length) === suf) {
        return core.slice(0, -suf.length) + SUFFIX[j][1];
      }
    }
    return null;
  }

  function lookup(core) {
    var joined = joinRule(core);
    if (joined !== null && joined !== undefined) return joined;
    return partLookup(core);
  }


  function translateText(s) {
    if (!s) return null;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    if (!m) return null;
    var core = m[2].replace(/\s+/g, " ").trim();
    if (!core) return null;
    var en = lookup(core);
    if (en !== null && en !== undefined) return m[1] + en + m[3];

    /* 여러 줄 블록(코드·보고서)은 줄마다 번역해 서식을 지킨다 */
    if (s.indexOf("\n") !== -1) {
      var lines = s.split("\n");
      var changed = false;
      lines = lines.map(function (line) {
        var lm = /^(\s*)([\s\S]*?)(\s*)$/.exec(line);
        if (!lm || !lm[2]) return line;
        var lc = lm[2].replace(/\s+/g, " ").trim();
        var le = lookup(lc);
        if (le === null || le === undefined) return line;
        changed = true;
        return lm[1] + le + lm[3];
      });
      return changed ? lines.join("\n") : null;
    }
    return null;
  }

  function inSkipped(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (SKIP_TAGS[n.tagName] || n.hasAttribute("data-i18n-skip")) return true;
    }
    return false;
  }

  function nodeText(node) {
    if (!node || node.nodeType !== 3) return;
    if (node.parentElement && inSkipped(node.parentElement)) return;
    var next = translateText(node.nodeValue);
    if (next === null || next === node.nodeValue) return;
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    node.nodeValue = next;
  }

  function elementAttrs(el) {
    if (!el || el.nodeType !== 1 || inSkipped(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var cur = el.getAttribute(a);
      var next = translateText(cur);
      if (next !== null && next !== cur) {
        if (!originals.has(el)) originals.set(el, { attrs: {} });
        var rec = originals.get(el);
        if (rec && rec.attrs && !(a in rec.attrs)) rec.attrs[a] = cur;
        el.setAttribute(a, next);
      }
    }
    if (el.tagName === "META") {
      var key = el.getAttribute("name") || el.getAttribute("property") || "";
      if (key === "description" || key === "og:description" || key === "twitter:description" || key === "keywords" || key === "og:title" || key === "twitter:title") {
        var c = el.getAttribute("content") || "";
        var nc = translateText(c);
        if (nc !== null && nc !== c) {
          if (!originals.has(el)) originals.set(el, { attrs: {} });
          var r2 = originals.get(el);
          if (r2 && r2.attrs && !("content" in r2.attrs)) r2.attrs.content = c;
          el.setAttribute("content", nc);
        }
      }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { nodeText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) elementAttrs(root);
    var doc = root.ownerDocument || root;
    var w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null, false);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) nodeText(n); else elementAttrs(n);
    }
  }

  function restore(root) {
    if (!root) return;
    var done = [];
    originals.forEach(function (val, node) {
      if (root !== document && !(root.contains && root.contains(node))) return;
      if (typeof val === "string") {
        if (node.nodeType === 3) node.nodeValue = val;
      } else if (val && val.attrs && node.nodeType === 1) {
        for (var a in val.attrs) node.setAttribute(a, val.attrs[a]);
      }
      done.push(node);
    });
    done.forEach(function (n) { originals.delete(n); });
  }

  function observer() {
    if (obs) return obs;
    obs = new MutationObserver(function (records) {
      if (lang !== "en") return;
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === "childList") {
          for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
        } else if (r.type === "characterData") {
          nodeText(r.target);
        } else if (r.type === "attributes") {
          elementAttrs(r.target);
        }
      }
    });
    obs.observe(document.documentElement, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS.concat(["content"])
    });
    return obs;
  }

  function syncButtons() {
    var btns = document.querySelectorAll("[data-lang-btn]");
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute("data-lang-btn") === lang;
      btns[i].classList.toggle("on", on);
      btns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function setLang(next) {
    next = next === "ko" ? "ko" : "en";
    lang = next;
    try { window.localStorage.setItem(KEY, next); } catch (e) { }
    if (next === "en") {
      walk(document.documentElement);
      observer();
    } else {
      restore(document.body);
      restore(document.head);
      if (obs) { obs.disconnect(); obs = null; }
    }
    document.documentElement.setAttribute("lang", next);
    syncButtons();
    try {
      window.dispatchEvent(new CustomEvent("ahi18nchange", { detail: { lang: next } }));
    } catch (e) { }
    return next;
  }

  function bind() {
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-lang-btn]") : null;
      if (b) { ev.preventDefault(); setLang(b.getAttribute("data-lang-btn")); }
    });
    syncButtons();
  }

  function boot() {
    document.documentElement.setAttribute("lang", lang);
    if (lang === "en") { walk(document.documentElement); observer(); }
    bind();
  }

  window.AHI18N = {
    get lang() { return lang; },
    set: setLang,
    dictionary: DICT,
    t: function (s) { var r = translateText(s); return r === null ? s : r; },
    lookup: lookup
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
