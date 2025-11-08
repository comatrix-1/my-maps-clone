import React from "react";
import { Button } from "./components/ui/button";

type ToolbarProps = {
  activeMode: string | null;
  setActiveMode: (mode: string | null) => void;
};

const Toolbar: React.FC<ToolbarProps> = ({ activeMode, setActiveMode }) => {
  return (
    <div
      className="flex p-2 gap-1"
    >
      <Button onClick={() => setActiveMode("poi")}>
        {" "}
        {activeMode === "poi" ? "✓ " : ""}Add POI
      </Button>
      <Button onClick={() => setActiveMode("ruler")}>
        {" "}
        {activeMode === "ruler" ? "✓ " : ""}Ruler
      </Button>
      <Button onClick={() => setActiveMode("circle")}>
        {activeMode === "circle" ? "✓ " : ""}Circle
      </Button>
      <Button onClick={() => setActiveMode("polyline")}>
        {activeMode === "polyline" ? "✓ " : ""}Polyline
      </Button>
      <Button onClick={() => setActiveMode("polygon")}>
        {activeMode === "polygon" ? "✓ " : ""}Polygon
      </Button>
      <Button onClick={() => setActiveMode(null)}>
        Clear Mode
      </Button>
    </div>
  );
};

export default Toolbar;
