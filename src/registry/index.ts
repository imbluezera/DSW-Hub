import { parseProjectRegistry } from "../shared/projects";
import entries from "./projects.json";
export const projects = parseProjectRegistry(entries);
export const projectById = (id: string) => projects.find((project) => project.id === id);
