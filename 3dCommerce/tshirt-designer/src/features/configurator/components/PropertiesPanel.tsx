"use client";

import { useDesignerStore } from "../store/designerStore";
import { ProductTool } from "../tools/ProductTool";
import { ColorTool } from "../tools/ColorTool";
import { UploadTool } from "../tools/UploadTool";
import { TextTool } from "../tools/TextTool";
import { LayersTool } from "../tools/LayersTool";
import { ObjectProperties } from "./ObjectProperties";

/**
 * The contextual content of the right panel / mobile sheet. Shows the active
 * tool, or the selected object's properties for the upload/text tools.
 */
export function PanelContent() {
  const activeTool = useDesignerStore((s) => s.activeTool);
  const selectedId = useDesignerStore((s) => s.selectedObjectId);

  switch (activeTool) {
    case "product":
      return <ProductTool />;
    case "color":
      return <ColorTool />;
    case "layers":
      return <LayersTool />;
    case "upload":
      return selectedId ? <ObjectProperties /> : <UploadTool />;
    case "text":
      return selectedId ? <ObjectProperties /> : <TextTool />;
    default:
      return null;
  }
}
