<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/hero-dark.svg">
    <img alt="Chandelier — light up Illustrator for AI agents" src="docs/assets/brand/hero-light.svg" width="100%">
  </picture>
</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-0F1B2D"></a>
  <a href="https://www.npmjs.com/package/chandelier-mcp"><img alt="npm" src="https://img.shields.io/npm/v/chandelier-mcp?color=0F1B2D"></a>
  <img alt="macOS and Windows" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-0F1B2D">
  <img alt="Adobe Illustrator 2025+" src="https://img.shields.io/badge/Illustrator-2025%2B-0F1B2D">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-0F1B2D">
  <a href="https://glama.ai/mcp/servers/acidka/chandelier"><img alt="Chandelier MCP server on Glama" src="https://glama.ai/mcp/servers/acidka/chandelier/badges/score.svg"></a>
  <a href="https://mcpservers.org/servers/acidka/chandelier"><img alt="Listed on mcpservers.org" src="https://mcpservers.org/badge.svg"></a>
  <a href="https://ko-fi.com/acidka"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.uk.md">Українська</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <b>한국어</b> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>빠른 시작</b></a> ·
  <a href="#features"><b>기능</b></a> ·
  <a href="#what-you-can-ask"><b>요청 예시</b></a> ·
  <a href="#chandelier-panel"><b>Chandelier 패널</b></a> ·
  <a href="#how-it-works"><b>작동 방식</b></a> ·
  <a href="#status"><b>상태</b></a>
</p>

> 영어 [README](README.md)의 번역입니다. 내용이 다르면 영어판이 기준입니다. 프로젝트 문서는 영어로 되어 있습니다.

**Chandelier**는 AI 에이전트(Claude Code, Claude Desktop, Cursor, Codex…)에게 **Adobe Illustrator**에서 쓸 손과 눈을 주는
[MCP](https://modelcontextprotocol.io) 서버입니다. 인쇄용 문서를 만들고, 편집하고, 결과를 보고, 고치고, 내보냅니다. 하나의 지속
연결 덕분에 호출 한 번에 **약 330 ms가 아니라 약 5 ms**가 걸리고, 한 페이지 전체가 **한 번의 호출**입니다.

<p align="center">
  <img alt="데모: Claude가 Chandelier로 Illustrator에서 12페이지 2027년 벽걸이 달력을 만들고, 검토해 제목 색을 고친 뒤 PDF/X-4로 내보냄" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier*는 우크라이나어로 *люстра*(샹들리에)이고, 우크라이나 디자이너들은 Illustrator를 「люстра」라고 부릅니다.

<a id="features"></a>
## 기능

<table>
  <tr>
    <td width="50%"><b>⚡ 빠름</b><br>호출당 약 5 ms, 한 <code>batch</code>에 최대 1 000단계</td>
    <td width="50%"><b>👀 자기 작업을 확인함</b><br>페이지를 렌더링하고 참조 이미지와 비교해 모든 차이를 나열</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ 인쇄 준비 완료</b><br>CMYK, 실제 재단 여백, 별색, 트래핑, PDF/X-4, 꼼꼼한 <code>preflight</code></td>
    <td width="50%"><b>📐 34가지 인쇄물</b><br>명함, 소책자, 접지, 현수막, 도무송 스티커를 한 번의 호출로 제대로 설정</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 이미지를 벡터로</b><br><code>scene</code>이 그림을 전역 견본을 쓰는 깔끔한 편집 가능 도형으로 변환</td>
    <td width="50%"><b>🏭 대량 제작</b><br>CSV 행마다 파일 하나, 폴더 전체에 같은 편집, 색은 브랜드 팔레트로</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 완전한 스크립트</b><br>도구로 부족하면 보조 라이브러리와 준비된 레시피를 갖춘 ExtendScript</td>
    <td width="50%"><b>🛟 안전한 설계</b><br>변경을 요청받지 않은 문서는 건드리지 않고, 실패한 호출의 흔적은 치움</td>
  </tr>
</table>

**[모든 기능 →](docs/i18n/ko/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>같은 작업, 새 Claude 에이전트, 2026-11-22. <a href="docs/i18n/ko/features.md#why">수치</a> · <a href="docs/research/benchmarks.md">모든 실행과 주의 사항</a></sub></p>

<a id="quick-start"></a>
## 빠른 시작

**필요한 것:** macOS 또는 Windows 11, 실행 중인 Adobe Illustrator 2025 이상. Claude Desktop을 제외하면 Node.js 22.15 이상.

**Claude Code — 플러그인(권장):** MCP 서버, Illustrator 스킬, `/ai-preview`와 `/ai-preflight` 명령.

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop:** [릴리스](https://github.com/acidka/chandelier/releases)에서 `chandelier-<version>.mcpb`를 내려받아
여세요(또는 **Settings → Extensions → Install extension**). 의존성을 모두 포함하며 Claude Desktop 내장 Node에서 실행됩니다.

**Cursor와 VS Code — 클릭 한 번:** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**모든 MCP 클라이언트 — 서버만:**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

Windows에서는 `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`를 쓰세요. Windows에는 `npx.cmd`만
있습니다. 플러그인과 Claude Desktop 번들은 알아서 처리합니다.

**작동 확인**(Illustrator 실행 중): `npx -y chandelier-mcp try`가 몇 초 만에 새 문서에 작은 테스트 카드를 만들고
열어 둡니다(`--launch`는 Illustrator를 먼저 실행).

**[설치 가이드](docs/setup.md)**(영어): 권한, Windows, Codex 및 기타 에이전트, Illustrator 스킬, 더 작은 도구 목록, 로그, 문제 해결, 소스에서 빌드.

<a id="what-you-can-ask"></a>
## 요청 예시

> `poster.png`의 포스터를 재단 여백 3 mm의 편집 가능한 CMYK A3 문서로, 전역 견본과 단락 스타일을 써서 재현하고
> PDF/X-4로 내보내 줘.

> 2027년 벽걸이 달력을 만들어 줘: A4 가로 12페이지, 월요일 시작, ISO 주 번호, 주말은 빨간색.

> 열린 문서를 프리플라이트하고, 오류를 모두 고친 뒤 무엇을 바꿨는지 알려 줘.

> `attendees.csv`의 각 행마다 수료증을 만들고 사람마다 이름을 붙인 PDF로 내보내 줘.

<a id="chandelier-panel"></a>
## Chandelier 패널

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="Illustrator의 Chandelier 패널, 탭 세 개: 에이전트와의 채팅, 이전 대화, 연결 상태" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Illustrator를 떠나지 않고 에이전트와 대화하세요. 무언가를 선택하고 "이걸 빨간색으로"라고 쓰면 바로 그것만 바꿉니다. 스크린샷을 첨부하고, 문서마다 대화를 따로 두고, Claude Code, Codex 또는 직접 만든 에이전트와 9개 언어로 쓸 수 있습니다. macOS 지원, Windows에서는 x64 Illustrator가 필요합니다.

**[설치 방법과 모든 기능 →](docs/i18n/ko/panel.md)**

<a id="tools"></a>
## 도구

**도구 36개**(패널 사용 시 37개), `create_text`부터 `preflight`까지. 문서를 바꾸는 도구는 모두 `batch`의 한 단계로도 쓸 수 있습니다.

[그룹별 목록](docs/i18n/ko/features.md#tools) · [API reference(예시 포함)](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## 작동 방식

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

도구 호출 하나는 Apple event(macOS) 또는 COM 호출(Windows) 하나가 되어 런타임 명령 하나를 실행합니다. Illustrator가
다시 시작되면 런타임은 스스로 다시 불러옵니다. 패널 모드에서는 같은 명령이 패널을 거치며(호출당 약 1.6 ms), 패널은
당신의 선택과 입력을 서버로 보냅니다. 아키텍처와 결정: [plan](docs/plan.md).

<a id="status"></a>
## 상태

**0.13.1**(2027-01-02), macOS와 Windows: npm, MCP Registry, Claude Code와 Cursor 플러그인, Claude Desktop 번들.

[새로운 기능](CHANGELOG.md) · [로드맵](docs/roadmap.md) · [전체 문서](docs/README.md) · [기여하기](CONTRIBUTING.md) (영어)

<a id="support"></a>
## 후원

Chandelier는 무료 오픈 소스이며 여가 시간에 만듭니다. Illustrator 작업 시간을 아껴 줬다면 Ko-fi에서 커피 한 잔
사 주세요:

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

패널 새 디자인, 대화, 이미지 첨부, Codex 브리지([#1](https://github.com/acidka/chandelier/pull/1), [#4](https://github.com/acidka/chandelier/pull/4))를 만들어 준 [ChiayenGu](https://github.com/ChiayenGu)와 프로덕션 파이프라인의 현장 보고서([#2](https://github.com/acidka/chandelier/issues/2), [#3](https://github.com/acidka/chandelier/issues/3), [#5](https://github.com/acidka/chandelier/issues/5))를 보내 준 [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss)에게 감사드립니다.

<a id="licence"></a>
## 라이선스

코드: [MIT](LICENSE). 로고와 히어로 이미지는 MIT 라이선스 대상이 아닙니다: [brand](docs/brand.md#licence) 참고.
Adobe와 Illustrator는 Adobe Inc.의 상표이며, 이 프로젝트는 Adobe와 제휴하거나 승인받지 않았습니다.
