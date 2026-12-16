import type { DesignProject } from "../types";

/**
 * Storage-agnostic persistence contract for designs.
 *
 * The editor depends only on this interface. Today it is fulfilled by
 * {@link LocalDesignRepository} (localStorage); later a SupabaseDesignRepository
 * can be dropped in with zero changes to the UI or design engine.
 */
export interface DesignRepository {
  saveDesign(project: DesignProject): Promise<void>;
  loadDesign(id: string): Promise<DesignProject | null>;
  listDesigns(): Promise<DesignProject[]>;
  deleteDesign(id: string): Promise<void>;
  duplicateDesign(id: string): Promise<DesignProject | null>;
}
