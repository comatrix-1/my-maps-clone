import React, { useState } from "react";
import { ICircle } from "./types";
import useMapStore from "./store";

interface Props {
  circle: ICircle;
}

const CirclePopup = ({ circle }: Props) => {
  const { editCircle, deleteCircle } = useMapStore();
  const [editRadiusValue, setEditRadiusValue] = useState<number>();
  const [editLabelValue, setEditLabelValue] = useState<string>("");
  const [editDescriptionValue, setEditDescriptionValue] = useState<string>("");

  return (
    <div>
      <p>{circle.id}</p>
      <p>Label</p>
      <input
        type="text"
        placeholder={circle.label}
        value={editLabelValue}
        onChange={(e) => setEditLabelValue(e.target.value)}
      />
      <p>Description</p>
      <input
        type="text"
        placeholder={circle.description}
        value={editDescriptionValue}
        onChange={(e) => setEditDescriptionValue(e.target.value)}
      />
      <p>Radius (metres)</p>
      <input
        type="number"
        placeholder={circle.radius.toFixed(2)}
        value={editRadiusValue}
        onChange={(e) => setEditRadiusValue(Number(e.target.value))}
      />
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (!editRadiusValue) return;
          editCircle({
            ...circle,
            label: editLabelValue,
            description: editDescriptionValue,
            radius: editRadiusValue,
          });
        }}
      >
        Edit
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          deleteCircle(circle.id);
        }}
      >
        Delete
      </button>
    </div>
  );
};

export default CirclePopup;
