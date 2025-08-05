import React from "react";

type ToolbarProps = {
  activeMode: string | null;
  setActiveMode: (mode: string | null) => void;
};

const Toolbar: React.FC<ToolbarProps> = ({ activeMode, setActiveMode }) => {
  return (
    <div
      style={{
        padding: "10px",
        backgroundColor: "#fff",
        border: "1px solid #ccc",
      }}
    >
      <button onClick={() => setActiveMode("poi")}>
        {" "}
        {activeMode === "poi" ? "✓ " : ""}Add POI
      </button>
      <button onClick={() => setActiveMode("ruler")}>
        {" "}
        {activeMode === "ruler" ? "✓ " : ""}Ruler
      </button>
      <button onClick={() => setActiveMode("circle")}>
        {activeMode === "circle" ? "✓ " : ""}Circle
      </button>
      <button onClick={() => setActiveMode("polyline")}>
        {activeMode === "polyline" ? "✓ " : ""}Polyline
      </button>
      <button onClick={() => setActiveMode("polygon")}>
        {activeMode === "polygon" ? "✓ " : ""}Polygon
      </button>
      <button onClick={() => setActiveMode(null)}>
        {activeMode === "ruler" ? "✓ " : ""}Clear Mode
      </button>
    </div>
  );
};

export default Toolbar;
