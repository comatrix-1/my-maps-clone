import React, { useState } from "react";
import { IPolygon } from "./types";
import useMapStore from "./store";

interface Props {
  polygon: IPolygon;
}

const PolygonPopup = ({ polygon }: Props) => {
  const { editPolygon, deletePolygon } = useMapStore();

  const [editLabelValue, setEditLabelValue] = useState<string>("");
  const [editDescriptionValue, setEditDescriptionValue] = useState<string>("");

  return (
    <div>
      <p>{polygon.id}</p>
      <p>Label</p>
      <input
        type="text"
        placeholder={polygon.label}
        value={editLabelValue}
        onChange={(e) => setEditLabelValue(e.target.value)}
      />
      <p>Description</p>
      <input
        type="text"
        placeholder={polygon.description}
        value={editDescriptionValue}
        onChange={(e) => setEditDescriptionValue(e.target.value)}
      />
      <button
        onClick={(e) => {
          e.stopPropagation();
          editPolygon({
            ...polygon,
            label: editLabelValue,
            description: editDescriptionValue,
          });
        }}
      >
        Edit
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          deletePolygon(polygon.id);
        }}
      >
        Delete
      </button>
    </div>
  );
};

export default PolygonPopup;
