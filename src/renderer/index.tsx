import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Route, Routes } from "react-router-dom";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/noto-sans-jp/japanese-400.css";
import { AppLayout } from "./layouts/AppLayout";
import { BoardManager } from "./pages/BoardManager";
import { Home } from "./pages/Home";
import { Community, EmptyModule, ProjectDetail, Projects } from "./pages/Modules";
import { SerialMonitor } from "./pages/SerialMonitor";
import { Settings } from "./pages/Settings";
import { ThemeStudio } from "./pages/ThemeStudio";
import { Workshop } from "./pages/Workshop";
import { ThemeProvider } from "./themes/provider";
import { WorkshopProvider } from "./workshop/WorkshopProvider";
import "./styles.css";
import "./workshop/workshop.css";

const root = document.getElementById("root");
if (!root) throw new Error("Elemento raiz ausente");
createRoot(root).render(
  <React.StrictMode>
    <ThemeProvider>
      <WorkshopProvider>
        <HashRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<Home />} />
              <Route path="workshop" element={<Workshop />} />
              <Route path="boards" element={<BoardManager />} />
              <Route path="serial" element={<SerialMonitor />} />
              <Route
                path="devices"
                element={
                  <EmptyModule
                    title="SEU HARDWARE. SEU CONTROLE."
                    description="A configuração de dispositivos permanece em desenvolvimento. A descoberta passiva e o monitor serial estão disponíveis no grupo Development; selecionar uma placa não conecta nem grava hardware."
                  />
                }
              />
              <Route
                path="firmwares"
                element={
                  <EmptyModule
                    title="PREPARE O PRÓXIMO PASSO."
                    description="O catálogo e a gravação de firmwares ainda não estão disponíveis. Nenhum firmware é instalado nesta versão."
                  />
                }
              />
              <Route
                path="tools"
                element={
                  <EmptyModule
                    title="A BANCADA ESTÁ SENDO PREPARADA."
                    description="As ferramentas gerais de diagnóstico permanecem em desenvolvimento. O Arduino CLI pode ser configurado no Board Manager e usado para compilar projetos confiáveis no Workshop."
                  />
                }
              />
              <Route path="projects" element={<Projects />} />
              <Route path="projects/:id" element={<ProjectDetail />} />
              <Route path="community" element={<Community />} />
              <Route
                path="discord"
                element={
                  <EmptyModule
                    title="A CONVERSA VAI COMEÇAR."
                    description="O endereço oficial do Discord ainda não foi anunciado. O link será disponibilizado quando o canal estiver pronto."
                  />
                }
              />
              <Route
                path="github"
                element={
                  <EmptyModule
                    title="CÓDIGO ABERTO. FUTURO COMPARTILHADO."
                    description="A organização oficial no GitHub ainda não foi anunciada. O link será disponibilizado quando o repositório público estiver pronto."
                  />
                }
              />
              <Route path="themes" element={<ThemeStudio />} />
              <Route path="settings" element={<Settings />} />
              <Route
                path="*"
                element={
                  <EmptyModule
                    title="ROTA NÃO ENCONTRADA."
                    description="Este endereço não faz parte do DSW Hub."
                  />
                }
              />
            </Route>
          </Routes>
        </HashRouter>
      </WorkshopProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
