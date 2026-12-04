import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { projects } from "../../registry";
import type { ArtifactCheck } from "../../shared/api";
import { type ProjectManifest, resolveVariant } from "../../shared/projects";
import { Button } from "../components/ui/button";
import { DeviceSelector } from "../hardware/DeviceSelector";
import { Feedback } from "../hardware/Feedback";
import { useHardware } from "../hardware/HardwareProvider";
export function FirmwareManager() {
  const { id } = useParams();
  const navigate = useNavigate();
  const project = projects.find((item) => item.id === id);
  return (
    <div className="page firmware-manager">
      <span className="eyebrow">WORKSPACE / FIRMWARE MANAGER</span>
      <h1>DO PROJETO À SUA PLACA.</h1>
      <p className="intro">
        Firmwares pré-compilados pelos mantenedores. Sem compiladores, código-fonte ou parâmetros avançados de
        desenvolvimento.
      </p>
      <Feedback />
      <section className="panel">
        <label>
          Projeto
          <select
            aria-label="Projeto de firmware"
            value={id ?? ""}
            onChange={(event) =>
              navigate(event.target.value ? `/firmwares/${event.target.value}` : "/firmwares")
            }
          >
            <option value="">Selecione um projeto</option>
            {projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.maturity === "planned" ? " · planejado" : ""}
              </option>
            ))}
          </select>
        </label>
      </section>
      {project ? (
        <FirmwareFlow key={project.id} project={project} />
      ) : (
        <div className="mode-notice">
          O catálogo inicial contém integrações planejadas, sem arquivos de firmware.{" "}
          <Link to="/projects">Consultar projetos DIY</Link>
        </div>
      )}
    </div>
  );
}
export function FirmwareFlow({ project }: { project: ProjectManifest }) {
  const h = useHardware();
  const [releaseId, setReleaseId] = useState(project.firmware[0]?.id ?? "");
  const [options, setOptions] = useState<Record<string, string>>({});
  const [boardId, setBoardId] = useState("");
  const [method, setMethod] = useState<"avrdude" | "dfu-util" | "esptool" | "openocd" | "">("");
  const [check, setCheck] = useState<ArtifactCheck | null>(null);
  const variant = resolveVariant(project, releaseId, options);
  const configuration = project.methods.find((item) => item.id === method);
  const available = variant?.boardIds.includes(boardId) && variant.methods.some((item) => item === method);
  const deviceCategory = method === "dfu-util" ? "dfu" : method === "openocd" ? "programmer" : "serial";
  if (!project.firmware.length)
    return (
      <section className="panel">
        <h2>AINDA SEM FIRMWARE PUBLICADO.</h2>
        <p>{project.validationNotes}</p>
        <p>
          As etapas de instalação aparecerão quando o mantenedor fornecer versões, variantes, hashes,
          compatibilidade e instruções. Não há arquivo fictício nem gravador habilitado.
        </p>
        <Button disabled>Gravar firmware · indisponível</Button>
        <p>
          <Link to={`/projects/${project.id}`}>Consultar estado do projeto</Link>
        </p>
      </section>
    );
  return (
    <>
      <section className="panel firmware-options">
        <h2>1 · VERSÃO E RECURSOS</h2>
        <label>
          Versão
          <select
            aria-label="Versão do firmware"
            value={releaseId}
            onChange={(event) => {
              setReleaseId(event.target.value);
              setCheck(null);
            }}
          >
            {project.firmware.map((release) => (
              <option key={release.id} value={release.id}>
                {release.version}
              </option>
            ))}
          </select>
        </label>
        {project.options.map((option) => (
          <label key={option.id}>
            {option.label}
            <select
              aria-label={option.label}
              value={options[option.id] ?? ""}
              onChange={(event) => {
                setOptions((current) => ({ ...current, [option.id]: event.target.value }));
                setCheck(null);
              }}
            >
              <option value="">Selecione</option>
              {option.choices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        {!variant && (
          <p role="status">
            Esta combinação não está disponível. Selecione somente recursos de uma variante publicada.
          </p>
        )}
      </section>
      {variant && (
        <section className="panel firmware-options">
          <h2>2 · PLACA E CONEXÃO</h2>
          <label>
            Placa compatível
            <select
              aria-label="Placa compatível"
              value={boardId}
              onChange={(event) => {
                setBoardId(event.target.value);
                setCheck(null);
              }}
            >
              <option value="">Selecione</option>
              {project.hardware
                .filter((board) => variant.boardIds.includes(board.id))
                .map((board) => (
                  <option value={board.id} key={board.id}>
                    {board.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Método
            <select
              aria-label="Método de instalação"
              value={method}
              onChange={(event) => {
                setMethod(event.target.value as typeof method);
                setCheck(null);
              }}
            >
              <option value="">Selecione</option>
              {variant.methods.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          {configuration && (
            <>
              <p className="plain-document">{configuration.connection}</p>
              <DeviceSelector category={deviceCategory} />
              <p>
                Não é necessário selecionar COM para DFU ou SWD. A escolha não conecta nem grava o
                dispositivo.
              </p>
            </>
          )}
        </section>
      )}
      {variant && (
        <section className="panel">
          <h2>3 · ARQUIVO E INTEGRIDADE</h2>
          <p>
            Variante: {variant.name} · {variant.artifact.format.toUpperCase()} · {variant.artifact.size} bytes
          </p>
          <code>SHA-256: {variant.artifact.sha256}</code>
          <p>
            Use o arquivo pré-compilado original do mantenedor. Download gerenciado será habilitado quando
            houver uma fonte e política de distribuição homologadas.
          </p>
          <Button
            variant="outline"
            disabled={!available || h.busy || project.maturity === "planned"}
            onClick={() =>
              void h.perform(async () => {
                if (!method) return;
                setCheck(
                  await h.api.inspectArtifact({ projectId: project.id, releaseId, options, boardId, method }),
                );
              })
            }
          >
            Selecionar arquivo e conferir SHA-256
          </Button>
          {check && (
            <div className="notice success" role="status">
              {check.name}: {check.message}
            </div>
          )}
        </section>
      )}
      <section className="panel">
        <h2>4 · REVISÃO E GRAVAÇÃO</h2>
        <p>
          Nenhum adaptador de gravação foi implementado e validado nesta entrega. Integridade não comprova
          compatibilidade física. Não há operação de gravação disponível no IPC.
        </p>
        <Button disabled>Gravar firmware · adaptador não validado</Button>
        {configuration && (
          <>
            <h3>Recuperação</h3>
            <p className="plain-document">{configuration.recovery}</p>
            <h3>Após a gravação</h3>
            <p className="plain-document">{configuration.afterInstall}</p>
          </>
        )}
      </section>
    </>
  );
}
