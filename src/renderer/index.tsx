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
import { HardwareProvider } from "./hardware/HardwareProvider";
import { AppLayout } from "./layouts/AppLayout";
import { DeviceCenter } from "./pages/DeviceCenter";
import { FirmwareManager } from "./pages/FirmwareManager";
import { Home } from "./pages/Home";
import { Community, EmptyModule, RepositoryPage } from "./pages/Modules";
import { ProjectCatalog, ProjectDetail } from "./pages/ProjectCatalog";
import { SerialMonitor } from "./pages/SerialMonitor";
import { Settings } from "./pages/Settings";
import { ThemeStudio } from "./pages/ThemeStudio";
import { ThemeProvider } from "./themes/provider";
import "./hardware/hardware.css";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Elemento raiz ausente");
createRoot(root).render(
  <React.StrictMode>
    <ThemeProvider>
      <HardwareProvider>
        <HashRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<Home />} />
              <Route path="devices" element={<DeviceCenter />} />
              <Route path="firmwares" element={<FirmwareManager />} />
              <Route path="firmwares/:id" element={<FirmwareManager />} />
              <Route path="tools" element={<SerialMonitor />} />
              <Route path="tools/serial" element={<SerialMonitor />} />
              <Route path="projects" element={<ProjectCatalog />} />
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
              <Route path="github" element={<RepositoryPage />} />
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
      </HardwareProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
