# Chandelier: 기능

[← README](../../../README.ko.md) · [영어판](../../features.md)

- **빠름.** 상주하는 브리지 프로세스와 Illustrator에 한 번만 불러오는 보조 런타임. 호출마다 명령과 인수만 보냅니다.
  `batch`는 한 번의 왕복으로 최대 1 000단계를 실행합니다.
- **짧은 제작 루프.** 문서 생성, 견본과 스타일 배치 하나, 내용 배치 하나, 확인 한 번(`preview {reference, preflight: true}`),
  마무리 한 번(`documents save {export: [...]}`) — 페이지당 Illustrator 호출 약 8번.
- **도구로 부족할 때도 모든 기능.** `run_script`는 보조 라이브러리(`AIA.text`, `AIA.swatch`, `AIA.at(artboard, …)` …)와
  함께 ExtendScript를 실행하고, 인수를 받는 재실행 가능한 `.jsx` 빌더와 준비된 레시피(달력 월, 라벨 시트, 명함, 스타일
  가이드, 컬러 칩, 스캔되는 EAN-13 / QR 코드)도 있습니다.
- **자기 작업을 확인함.** `preview`는 대지, 객체, 영역의 이미지를 돌려줍니다. 참조 이미지를 주면 내용이 얼마나
  이동·확대되었는지 알려 주고, 차이(이동량, 누락, 추가, 변경)를 해당 객체와 함께 나열합니다. 이미지와 PDF 파일도 직접
  살펴보므로(크기, 좌표 격자가 있는 확대, 색상 샘플) 에이전트가 Python 이미지 라이브러리를 설치할 필요가 없습니다. MCP Apps를 지원하는 클라이언트에서는
  미리보기가 채팅 옆에도 표시되며 프리플라이트와 내보내기 버튼이 있습니다.
- **이미지를 벡터로.** `scene`은 이미지(또는 일부)를 읽어 잉크와 영역을 찾고, 공유 경계를 한 번만 맞춘 뒤, 전역 견본을
  쓰는 편집 가능한 도형을 실행 취소 한 단계로 만듭니다. 편집(병합, 색 변경, 삭제, 텍스트, 그레이디언트)과 결과를
  이미지와 비교하는 `refine`도 있습니다.
  [PerfectVector 공개 트레이스 벤치마크](../../research/benchmarks.md#2k-scene-on-perfectvectors-tracer-benchmark--2026-11-28)
  (이미지 8장, 2026-12-31)에서 0.12는 기준점 7 399개, 픽셀 일치 99.17 %(0.8은 98.81 %, 0.6은 19 118, 96.82 %; PerfectVector는 7 751,
  99.13 %). 유기적인 일러스트용이며, 레이아웃과 글자는 여전히 측정해서 만듭니다.
- **인쇄 준비 완료.** 실제 재단 여백이 있는 CMYK 문서, 전역 프로세스·별색 견본, 단락·문자 스타일, 정확한 재단 상자·
  재단 여백 상자와 출력 의도(FOGRA39, GRACoL…)가 있는 PDF/X-4 내보내기, 자동 트래핑(Illustrator 트랩)과 먹 중복 인쇄, 색상 변환. `preflight`는 중요한
  것(CMYK 속 RGB, 누락 글꼴, 넘친 텍스트, 헤어라인, 저해상도 이미지, 흰색 중복 인쇄, 녹아웃되는 먹, 트랩 없는 경계, 총 잉크량, 칼선과 후가공 판, 작은 반전 글자, 안전 영역과 접지선, 인쇄되지 않는 망점…)을 확인하고 브랜드 규칙도
  검사합니다.
- **인쇄물을 제대로 설정.** 34가지 제품의 사양 — 명함, 엽서, 전단, 레터헤드, 소책자, 3단·2단 접지, 포스터,
  롤업 배너, 현수막, 달력, 스티커, 스티커 시트, 롤 라벨, 도어 행거, 테이블 텐트, 무선 제본 표지: 재단 크기, 재단 여백, 안전 영역, ppi, 접는 선, 페이지 수 —
  그리고 한 번의 호출로 설정: 이름이 붙은 대지, 인쇄되지 않는 안내선(안전 영역, 접는 선, 책등, 와이어 제본 영역,
  아일렛, 숨겨지는 하단)과 `CutContour` 칼선, 원하면 아트 윤곽을 따라.
- **대량 제작.** `data_merge`는 CSV나 JSON으로 템플릿을 채웁니다(모든 텍스트의 `{{name}}`, 사진·색 교체, 선택 요소):
  행마다 대지 하나, 여러 장 배치 시트, 또는 행마다 PDF/PNG. `batch {files}`는 폴더 전체에 같은 단계를 실행합니다.
  `swatches {recolor}`는 모든 색을 브랜드 팔레트(`.ase` 포함)에 맞춥니다.
  에이전트 없이도 `npx chandelier-mcp run job.json`으로 저장된 작업을 스크립트나 CI에서 실행합니다(종료 코드 포함).
- **효과 등.** 편집 가능한 라이브 효과(그림자, 광선, 둥근 모서리, 흐림, 변형…), 불투명도 마스크로 만드는 페이드, 심볼, 이미지 추적. 아랍어, 히브리어,
  인도계 문자도 자동으로 올바르게 조판합니다.
- **레이아웃과 전달.** 리더가 있는 탭, 여러 프레임으로 이어지는 텍스트, 이미지 다시 연결, 그리고
  `documents {action: "package"}`: 파일, 연결된 파일, 보고서를 담은 인쇄소용 폴더. 여러 에이전트가 각자의 문서에서
  동시에 작업할 수 있습니다(모든 호출의 `doc`).
- **안전한 설계.** 요청 없이 Illustrator를 실행하지 않고, 직접 만들지 않았거나 변경을 요청받지 않은 문서는 건드리지
  않으며, 실패한 호출이 만든 것은 치우고, Illustrator의 일시적 오류는 다시 시도하고, 충돌과 시간 초과를 쉬운 말로
  설명합니다.
- **당신 곁에서** *(0.5부터; 0.9에서 실험 단계 종료)*. [Chandelier 패널](panel.md)은 Illustrator 안의 채팅입니다.
  무언가를 선택하고 "이걸 빨간색으로"라고 쓰면 에이전트가 바로 그것만 바꿉니다.
- **에이전트 친화적.** 간결한 응답, 서버 지침으로 한 번만 보내는 규칙, 다음에 할 일을 알려 주는 오류, 그리고 준비된
  프롬프트 10개(지원 클라이언트에서는 슬래시 명령): 디자인 재현, 인쇄물, 달력, 라벨, 바코드,
  데이터 병합, 프리플라이트, 트래핑, 내보내기. 오류에는 고정된 `code`, 이미 실행되었는지(재시도가
  안전한지), 다음에 할 호출이 담깁니다. 읽기 전용 도구는 표시되어 클라이언트가 묻지 않고 허용할 수 있습니다. 파이프라인용:
  모든 스크립트와 배치의 호출 ID(타임아웃 뒤 `status {call}`), 한 번만 실행하는 `key`, 먼저 문서를 확인하는
  `batch {expect_doc}`.

<a id="what-you-can-ask"></a>
## 요청 예시

> `poster.png`의 포스터를 재단 여백 3 mm의 편집 가능한 CMYK A3 문서로, 전역 견본과 단락 스타일을 써서 재현하고
> PDF/X-4로 내보내 줘.

> 16페이지 A5 소책자와 로고가 들어간 원형 도무송 스티커를 인쇄소에 바로 보낼 수 있게 설정해 줘.

> 2027년 벽걸이 달력을 만들어 줘: A4 가로 12페이지, 월요일 시작, ISO 주 번호, 주말은 빨간색.

> 열린 문서를 프리플라이트하고, 오류를 모두 고친 뒤 무엇을 바꿨는지 알려 줘.

> 브랜드 색을 모두 `cmyk(100, 60, 0, 10)`으로 바꾸고 모든 대지의 PNG 미리보기를 내보내 줘.

> `attendees.csv`의 각 행마다 수료증을 만들고 사람마다 이름을 붙인 PDF로 내보내 줘.

> `~/jobs/spring`의 모든 `.ai`를 열어 색을 `brand.ase` 견본에 맞추고 사본을 `~/jobs/out`에 저장해 줘.

<a id="tools"></a>
## 도구

도구 36개(패널 사용 시 `events`를 더해 37개). 문서를 바꾸는 도구는 모두 `batch`의 한 단계로도 쓸 수 있습니다.

| 그룹 | 도구 |
|-------|-------|
| 세션과 문서 | `status` · `configure` · `documents` · `document_info` · `history` |
| 살펴보기 | `find_items` · `get_items` · `get_tree` · `selection` · `fonts` |
| 만들기 | `create_text` · `create_shape` · `create_path` · `place` · `scene`(이미지 → 벡터 도형) |
| 편집 | `edit_text` · `modify_items` · `transform_items` · `duplicate_items` · `arrange_items` · `align_items` · `path_ops` · `delete_items` |
| 구조, 색, 효과 | `layers` · `artboards` · `swatches` · `styles` · `effects` |
| 빌드 | `batch`(여러 파일에도) · `run_script` · `data_merge` · `menu_command` · `symbols` |
| 보기, 확인, 출력 | `preview` · `preflight` · `export` |
| 패널 모드 전용 | `events` — [패널](panel.md)에서 선택하고 쓴 내용, 답은 패널에 |

모든 도구의 좌표: `[x, y, w, h]`, 대지 왼쪽 위 기준, y는 아래로, 세션 단위(pt, mm, in, px). 전체 목록:
[plan § 6](../../plan.md#6-tool-catalogue), 도구별 매개변수·응답·요청/응답 예시: [API reference](../../api/README.md), 에이전트용 사용법: [agent guide](../../agent-guide.md).

<a id="why"></a>
## 왜 Chandelier인가

예전에는 에이전트로 Illustrator를 다루려면 둘 중 하나를 골라야 했습니다. ExtendScript 파일을 쓰거나(빠르지만 결과가
보이지 않고 번거로움), MCP 서버 도구를 하나씩 호출하거나(편하지만 수백 번의 느린 호출). Chandelier는 둘 다입니다.
타입이 있는 도구, 배치, 완전한 스크립트 실행을 하나의 빠른 연결로 제공하고, 실제 인쇄 작업에 필요한 기능도 갖췄습니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="../../assets/readme/speed-light.svg" width="100%">
</picture>

새 Claude 에이전트로 같은 작업을 측정했습니다(2026-11-22, Illustrator 29.1, Apple M1):

| 작업 | ExtendScript 파일 | [ie3 MCP](https://github.com/ie3jp/illustrator-mcp-server) | **Chandelier** |
|-----|-------------------:|-----------------------:|---------------:|
| **이미지로 디자인 재현** — 시간 | 2.5분 | 5.0분 | **1.2분** |
| 도구 호출 · 입력 토큰 | 16 · 0.81 M | 103 · 3.21 M | **11 · 0.42 M** |
| **스크린샷으로 12페이지 달력** — 시간 | 2.7분 | 21.4분 | **2.0분** |
| 도구 호출 · 입력 토큰 | 17 · 0.94 M | 365 · 13.3 M | **17 · 0.78 M** |
| **호출당 오버헤드** | 약 150 ms | 약 330 ms | **약 5 ms** |

모든 Chandelier 파일이 품질 체크리스트에서 10점 만점에 9–10점을 받았고, 전역 견본, 단락 스타일, 실제 재단 여백을
갖췄습니다. 방법, 모든 실행, 주의 사항: [벤치마크](../../research/benchmarks.md).
