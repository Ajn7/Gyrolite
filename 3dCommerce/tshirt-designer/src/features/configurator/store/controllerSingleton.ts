import { FabricController } from "../canvas/FabricController";

/**
 * Single shared FabricController instance. Kept outside the Zustand store
 * because it holds live, non-serializable Fabric/Three resources.
 */
export const fabricController = new FabricController();
