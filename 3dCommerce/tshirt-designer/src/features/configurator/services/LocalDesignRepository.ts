import { nanoid } from "nanoid";
import { SCHEMA_VERSION, type DesignProject } from "../types";
import type { DesignRepository } from "./DesignRepository";

const STORAGE_KEY = "tshirt-designer:projects:v1";

/**
 * localStorage-backed implementation of {@link DesignRepository}.
 *
 * Persists the complete editable project (Fabric JSON per side + metadata),
 * never just a rendered image, so a saved design can be fully re-edited.
 */
export class LocalDesignRepository implements DesignRepository {
  private read(): Record<string, DesignProject> {
    if (typeof window === "undefined") return {};
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return {};
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("The saved design archive could not be read. Your original data is preserved.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Unrecognized design archive. Your original data is preserved.");
    }
    return Object.assign(Object.create(null), parsed);
  }

  private write(map: Record<string, DesignProject>) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  }

  async saveDesign(project: DesignProject): Promise<void> {
    const map = this.read();
    const existing = map[project.id];
    map[project.id] = {
      ...project,
      schemaVersion: SCHEMA_VERSION,
      createdAt: existing?.createdAt ?? project.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.write(map);
  }

  async loadDesign(id: string): Promise<DesignProject | null> {
    const project = this.read()[id];
    if (!project) return null;
    if (project.id !== id || ![1, SCHEMA_VERSION].includes(project.schemaVersion)
        || !project.sides?.front || !project.sides?.back) {
      throw new Error("This design needs recovery before editing.");
    }
    return project;
  }

  async listDesigns(): Promise<DesignProject[]> {
    const projects = Object.entries(this.read()).flatMap(([id,project]) =>
      project && project.id === id && typeof project.name === "string" && project.sides?.front && project.sides?.back ? [project] : []);
    return projects.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  async deleteDesign(id: string): Promise<void> {
    const map = this.read();
    delete map[id];
    this.write(map);
  }

  async duplicateDesign(id: string): Promise<DesignProject | null> {
    const original = this.read()[id];
    if (!original) return null;
    const now = new Date().toISOString();
    const copy: DesignProject = {
      ...original,
      id: nanoid(10),
      name: `${original.name} (copy)`,
      createdAt: now,
      updatedAt: now,
    };
    const map = this.read();
    map[copy.id] = copy;
    this.write(map);
    return copy;
  }
}

/** Default repository used by the app. Swap here for Supabase later. */
export const designRepository: DesignRepository = new LocalDesignRepository();
