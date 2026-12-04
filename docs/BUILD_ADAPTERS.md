> Histórico da IDE arquivada. Não descreve a versão principal 0.3.0. Consulte README.md, PROJECT_STATUS.md e o tag archive/workshop-ide-2026-12-04.

# Build adapters

## Implementado: ArduinoBuildAdapter

1. Exige pasta aberta e confiança explícita na sessão.
2. Exige sketch principal `<nome da pasta>.ino`, projeto Arduino, nenhuma alteração pendente e ausência de symlinks/junctions na árvore inspecionada.
3. Resolve o executável Arduino CLI e confere se seu SHA-256 ainda corresponde à detecção.
4. Consulta placas instaladas e valida a parte base do FQBN. Opções adicionais de placa podem ser digitadas no campo FQBN, com sintaxe restrita.
5. Executa `compile --fqbn ... --build-path <diretório do Hub> --warnings all --verbose <projeto>`. Debug acrescenta `--optimize-for-debug`. Argumentos são arrays, com shell=false; não há flags livres vindas do renderer.
6. Transmite stdout/stderr reais, exit code e duração. Cancelamento encerra a árvore com taskkill /T /F no Windows ou grupo de processos no Unix. Timeout padrão: 15 minutos.
7. Em sucesso, enumera apenas artefatos reais HEX/BIN/ELF/UF2/EEP/MAP na raiz do diretório do build. Erros/cancelamentos não expõem artefatos parciais como resultados válidos.
8. Registra build.log e result.json e oferece exportação mediante diálogo.

Memória é extraída somente das linhas do compilador `Sketch uses … Maximum is …` e `Global variables use … Maximum is …`. Se outro core não fornecer essas linhas, nenhum indicador de memória é inventado. Diagnósticos reconhecem arquivo:linha:coluna: error/warning. Arquivos de diagnóstico fora da pasta aprovada não concedem acesso adicional ao renderer.

## Contratos preparados

BuildAdapter define identificação, supports e build. BuildManager controla concorrência. PlatformIOBuildAdapter, CMakeBuildAdapter e MakeBuildAdapter são interfaces, não implementações nem adaptadores registrados. ARM GNU será uma capacidade de toolchain desses futuros adaptadores, sem migração forçada de projetos.

## Requisitos de futuras implementações

Não passe scripts de projeto diretamente a um shell genérico. Exija Workspace Trust antes de qualquer configuração, geração de build ou hooks. CMake, Make, PlatformIO e receitas Arduino podem executar código arbitrário; confiança não é isolamento. Defina saídas, limites, cancelamento, resolução de ferramentas, coleta de artefatos e testes reais específicos antes de habilitar o botão Build para cada sistema.

Referência de argumentos: [Arduino CLI compile](https://arduino.github.io/arduino-cli/1.6/commands/arduino-cli_compile/).
