> Histórico da IDE arquivada. Não descreve a versão principal 0.3.0. Consulte README.md, PROJECT_STATUS.md e o tag archive/workshop-ide-2026-12-04.

# Workspace Trust e fronteiras de segurança

## Inspecionar antes de executar

Abrir um projeto é uma autorização para listar/ler/editar arquivos dentro da pasta escolhida no diálogo nativo. Isso não autoriza compilar. Novos sketches também começam sem confiança. A ação Revisar e confiar apresenta o caminho e o aviso de execução de código em um diálogo nativo, com Cancelar como padrão. A confiança dura apenas a sessão e pode ser revogada.

O backend repete a checagem no build, independentemente do estado dos botões. Alterações não salvas bloqueiam a compilação. Projetos de PlatformIO/CMake/Make são detectados e permanecem somente editáveis, sem execução. Receitas Arduino também podem conter hooks: confiar em um workspace e em um core significa aceitar a execução de código desses fornecedores, com as permissões do usuário. O Hub não implementa sandbox de processos externos nem análise antimalware.

## Arquivos

O renderer fornece somente caminhos relativos. Zod rejeita traversal, caminhos absolutos, ADS, caracteres de controle e nomes reservados do Windows. O main resolve cada componente, rejeita symlinks/junctions e confere que a resolução permanece na pasta aprovada. Só extensões textuais conhecidas são editáveis; arquivos binários e acima de 2 MiB são rejeitados. Criar arquivo usa exclusividade e nunca sobrescreve um existente.

Salvar verifica SHA-256 do conteúdo lido para evitar sobrescrever alterações externas, grava um temporário exclusivo no mesmo diretório, sincroniza e substitui o destino por rename. Isso evita escrita parcial e não modifica outro arquivo ligado pelo mesmo hard link. Antes do build, uma inspeção adicional rejeita symlinks/junctions da árvore, incluindo arquivos que não aparecem no editor. Um processo local malicioso com as mesmas permissões do usuário ainda pode alterar diretórios durante operações; estas checagens não constituem uma barreira contra outro processo com acesso equivalente.

## IPC e processos

- contextIsolation=true, sandbox=true, nodeIntegration=false e webSecurity=true.
- Métodos nomeados e específicos em window.workshop; nenhum shell, exec, filesystem, invoke ou ipcRenderer é exposto.
- Cada chamada valida comando, schema estrito, WebContents de origem e frame principal. Subframes não herdam permissão de IPC.
- Comandos são construídos no main, com arrays de argumentos e shell=false. FQBN, nomes de arquivos e instalações possuem schemas próprios. Não existem argumentos de build arbitrários enviados pelo renderer.
- CLI escolhido requer confirmação antes de execução; é consultado por versão e hash. O hash é reconferido antes de operações.
- Uma operação de toolchain/build por vez. Cancelamento usa apenas PID criado pelo serviço; não termina processos por nome.
- CSP permite assets locais e workers locais/blob do Monaco, sem unsafe-eval. Schemas JSON remotos estão desativados.

## Instalação e hardware

Instalar/atualizar cores e instalar bibliotecas exige confirmação com versão e destino. Remover um core também exige confirmação e afeta somente a instalação isolada. Scripts de pós-instalação/pré-remoção de cores são desativados. Os índices oficiais padrão continuam disponíveis. Fontes adicionais sugeridas e personalizadas aceitam apenas HTTPS sem credenciais/fragmentos, até 20 URLs únicas; adicionar, editar ou remover a lista exige confirmação nativa. A lista persiste na configuração isolada. Uma URL autorizada ainda pode distribuir compiladores e código malicioso: validação de sintaxe não é validação de fornecedor. Instalação de compiladores não significa autorização para gravar firmware.

Descoberta COM/HID/USB DFU é passiva. Não existe sessão de leitura/escrita HID, transferência de controle USB ou identificação presumida de programador. A disponibilidade DFU depende dos descritores, permissões e driver existente; falhas são apresentadas, sem instalação de driver.

Serial abre somente uma porta atualmente enumerada, após confirmação sobre reset DTR/RTS. Nenhuma conexão ou transmissão é automática. O PortRegistry reserva a porta por proprietário, complementando a exclusividade do driver. Cancelar/compilar não envia comandos seriais. Futuros flash/configuradores deverão compartilhar a mesma reserva.

## Logs e privacidade

Logs são locais e podem incluir caminhos, números de série e saída do projeto. Não são enviados a servidores. Só exporte se quiser compartilhar seu conteúdo. Buffers em memória são limitados; builds em disco permanecem até limpeza manual. Não foram abertas portas físicas nem enviados comandos de motor durante a validação desta entrega.
