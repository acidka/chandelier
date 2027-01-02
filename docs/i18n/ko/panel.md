# Chandelier 패널

[← README](../../../README.ko.md) · [영어판](../../panel.md)

Illustrator 안의 패널로, 당신과 에이전트가 같은 문서를 나란히 작업합니다. macOS 지원, Windows에서는 x64 Illustrator가
필요합니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/panel-dark.png">
  <img alt="Illustrator의 Chandelier 패널, 탭 세 개: 에이전트와의 채팅, 이전 대화, 연결 상태" src="../../assets/readme/panel-light.png" width="100%">
</picture>

- **채팅** — Illustrator에서 에이전트에게 씁니다. 무언가 선택되어 있으면 "이걸 빨간색으로"는 선택을 뜻하고, 에이전트는
  메시지와 함께 객체 ID를 받아 그것만 바꿉니다. 답은 패널에 나옵니다.
- **이미지 첨부** — 이미지 버튼을 누르거나 입력창에 스크린샷을 붙여 넣으세요. 전송 전에 미리 볼 수 있으며, 보낸 이미지는 대화 기록에 남습니다.
- **Codex** — Codex CLI를 설치하고 패널의 상태 탭에서 Codex를 선택하면 로컬 브리지가 시작됩니다. 패널에서 보낸 메시지와 함께 현재 선택 항목 및 첨부 이미지가 Codex에 전달됩니다. [설정](../../panel-plan.md#codex-bridge).
- **다른 에이전트** — 어떤 MCP 클라이언트든 `events` 도구 루프로 패널 메시지에 답할 수 있습니다(JavaScript, Python 예제). [패널 브리지 직접 만들기](../../panel-bridge.md).
- **대화 / 언어** — `+`를 눌러 새 대화를 시작하거나 **대화**에서 이전 대화를 이어갈 수 있습니다. 패널은 이 README와 같은 9개 언어를 지원하며, 기본값은 Illustrator의 언어입니다(**상태**에서 변경).
- **이벤트** — 에이전트는 무엇을 선택했는지, 어떤 문서가 앞에 있는지, 언제 저장했는지 보고, 당신을 기다릴 수도 있습니다.
- **깨우기** — Claude Code [channels](https://code.claude.com/docs/en/channels)를 쓰면 패널의 메시지가 대기 중인 세션을
  깨웁니다.

**[설치와 설정](../../panel.md#set-up)** (영어).
