# Decisões da fundação técnica

## Aplicativo desktop

O DSW Hub separa os processos main, preload e renderer. Electron executa uma janela redimensionável com isolamento de contexto e sandbox, enquanto React organiza as páginas e o estado visual. O pipeline electron-vite compila cada processo separadamente; HashRouter suporta navegação na janela local carregada por file://.

O preload expõe somente operações nomeadas do Workshop. Não há canal genérico de criação de janelas, shell, filesystem ou execução arbitrária para o renderer. Extensões de inspeção não são distribuídas como parte da interface do produto.

## Interface

Button, Input e Dialog são as primitivas locais reutilizáveis, com tokens semânticos do DSW Hub. Radix administra o foco e a interação dos diálogos. A sidebar agrupa áreas funcionais sem introduzir módulos de autenticação, administração ou serviços de nuvem.

As atribuições e licenças do código reutilizado estão preservadas em `THIRD_PARTY_NOTICES.md` e `licenses/`. Este documento descreve decisões de organização, não substitui esses avisos.

## Dependências e compatibilidade

A stack usa Electron, React, TypeScript, Vite via electron-vite, Tailwind CSS, Radix, Lucide e Zod. Workshop utiliza Monaco e bibliotecas nativas para descoberta e serial. As versões diretas são fixadas em package.json; package-lock.json registra a resolução transitiva.

Overrides `tar ^8.0.2` e `minimatch ^11.0.8` foram adicionados após alertas transitivos na instalação inicial. Build e empacotamento precisam ser revalidados quando esses overrides forem alterados. `npmRebuild: false` usa prebuilds Node-API homologados no Windows x64, sem prometer compilação nativa ou suporte a outras plataformas.

Integrações de firmware externo exigem escopo, estudo de licença, arquitetura e validação próprios. Não estão implementadas nesta fase.

## Verificação

Resultados de validação são específicos da execução e do ambiente. `docs/VALIDATION.md` preserva o histórico da Phase 01; `docs/WORKSHOP_VALIDATION.md` descreve a Phase 02; `PROJECT_STATUS.md` registra o snapshot de análise. Repita lint, typecheck, testes, build e auditoria ao atualizar dependências. Nenhum resultado de audit é garantia permanente.
