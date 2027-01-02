# Panel de Chandelier

[← README](../../../README.es.md) · [Versión en inglés](../../panel.md)

Un panel dentro de Illustrator para que tú y el agente trabajéis en el mismo documento, codo con codo. macOS; en
Windows necesita Illustrator x64.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/panel-dark.png">
  <img alt="El panel de Chandelier en Illustrator, tres pestañas: el chat con el agente, las conversaciones anteriores y el estado de la conexión" src="../../assets/readme/panel-light.png" width="100%">
</picture>

- **Chat** — escribe al agente desde Illustrator. Con algo seleccionado, «ponlo en rojo» se refiere a la selección: el
  agente recibe los identificadores de los objetos con tu mensaje y cambia exactamente esos. Responde en el panel.
- **Imágenes adjuntas** — pulsa el botón de imagen o pega una captura en el cuadro de mensaje. Puedes verla antes de enviarla y volver a verla en el historial.
- **Codex** — instala Codex CLI y selecciona Codex en la pestaña Estado del panel para iniciar el puente local. Cada mensaje del panel inicia una tarea de Codex con la selección actual y la imagen adjunta. [Configuración](../../panel-plan.md#codex-bridge).
- **Otros agentes** — cualquier cliente MCP puede responder los mensajes del panel con un bucle sobre la herramienta `events`; ejemplos en JavaScript y Python. [Tu propio puente al panel](../../panel-bridge.md).
- **Conversaciones / idioma** — inicia otra conversación con `+` o retoma una anterior en **Historial**. El panel está en los nueve idiomas de este README: por defecto el de Illustrator; se cambia en **Estado**.
- **Eventos** — el agente ve lo que seleccionas, qué documento está delante y cuándo guardas, y puede esperarte.
- **Despertar** — con los [channels](https://code.claude.com/docs/en/channels) de Claude Code, un mensaje en el panel
  despierta una sesión inactiva.

**[Instalación y configuración](../../panel.md#set-up)** (en inglés).
