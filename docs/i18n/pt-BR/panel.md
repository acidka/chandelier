# Painel do Chandelier

[← README](../../../README.pt-BR.md) · [Versão em inglês](../../panel.md)

Um painel dentro do Illustrator, para você e o agente trabalharem no mesmo documento lado a lado. macOS; no Windows
precisa do Illustrator x64.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/panel-dark.png">
  <img alt="O painel do Chandelier no Illustrator, três abas: o chat com o agente, as conversas anteriores e o status da conexão" src="../../assets/readme/panel-light.png" width="100%">
</picture>

- **Chat** — escreva para o agente de dentro do Illustrator. Com algo selecionado, «deixe isto vermelho» se refere à
  seleção: o agente recebe os IDs dos objetos com a mensagem e muda exatamente esses. Ele responde no painel.
- **Imagens anexadas** — clique no botão de imagem ou cole uma captura de tela no campo de mensagem. Você pode ver a imagem antes de enviá-la e revê-la no histórico.
- **Codex** — instale o Codex CLI e selecione Codex na aba Status do painel para iniciar a ponte local. Cada mensagem do painel inicia uma tarefa do Codex com a seleção atual e a imagem anexada. [Configuração](../../panel-plan.md#codex-bridge).
- **Outros agentes** — qualquer cliente MCP pode responder às mensagens do painel com um loop sobre a ferramenta `events`; exemplos em JavaScript e Python. [Sua própria ponte para o painel](../../panel-bridge.md).
- **Conversas / idioma** — use `+` para iniciar outra conversa ou **Histórico** para retomar uma anterior. O painel fala os nove idiomas deste README: por padrão o do Illustrator; troque em **Status**.
- **Eventos** — o agente vê o que você seleciona, qual documento está na frente e quando você salva, e pode esperar por você.
- **Despertar** — com os [channels](https://code.claude.com/docs/en/channels) do Claude Code, uma mensagem no painel
  acorda uma sessão ociosa.

**[Instalação e configuração](../../panel.md#set-up)** (em inglês).
