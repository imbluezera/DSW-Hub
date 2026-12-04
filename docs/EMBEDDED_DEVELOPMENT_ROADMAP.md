> Histórico da IDE arquivada. Não descreve a versão principal 0.3.0. Consulte README.md, PROJECT_STATUS.md e o tag archive/workshop-ide-2026-12-04.

# Embedded development roadmap

## Phase 02 — entregue

- Grupo Development com Workshop, Board Manager e Serial Monitor.
- Monaco local, arquivos/abas/busca/substituição, temas semânticos e proteção de rascunhos.
- Workspace Trust antes de builds; filesystem e processos no main com schemas e caminhos restritos.
- Arduino CLI: detectar/configurar, versão/hash, índices, cores, placas/FQBN, bibliotecas, compilação, cancelamento e exportação.
- Blink real para Arduino Uno/AVR sem placa conectada; teste de erro real e cancelamento.
- Descoberta COM/HID/USB DFU; monitor serial manual com posse exclusiva e logs.
- Estrutura de Project e Flash modes, sem anunciar adaptadores futuros como funcionais.

## Próximas etapas propostas — não implementadas

1. Melhorias do Workshop: migração de estado de sessão/recentes, observação de alterações externas, tratamento de conflitos com diff e coleta de memória específica por plataforma.
2. Toolchain Installer: manifests de versões e hashes oficiais, download confirmado, verificações de integridade e remoção somente de ferramentas gerenciadas pelo Hub.
3. PlatformIO/CMake/Make: adaptadores independentes, isolamento ou política de execução mais forte, coleta de artefatos e cancelamento testados. Não converter projetos existentes.
4. Linguagem C/C++: clangd/LSP real, compile_commands.json e diagnóstico semântico antes de habilitar autocomplete anunciado.
5. Validação serial em hardware de bancada ou par virtual já instalado; testar hotplug, alta taxa e conflitos entre módulos. Nenhum driver foi instalado para os testes atuais.
6. Firmware Manager: catálogo de releases compiladas, checksums, compatibilidade, provenance e estratégia de atualização, separado do desenvolvimento de código-fonte.
7. Flash adapters: validação por método/dispositivo, confirmação final, reserva de recursos e testes controlados. Upload continua bloqueado até essa validação.
8. Integrações futuras de firmware: estudo de licenças e arquitetura, diferenças do MCU, memória, USB/DFU, pinagem, periféricos e segurança. Nenhum desenvolvimento ou gravação de firmware faz parte da Phase 02.

Não há compromisso de suporte de hardware implícito na existência de um item desta lista. As fases de firmware e controle de motores exigem escopo e validação próprios.
