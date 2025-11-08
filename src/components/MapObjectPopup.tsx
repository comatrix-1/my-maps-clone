import React, { useState, useRef, useEffect } from 'react';
import L, { LatLng } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import useMapStore from '../store';

interface MapObjectPopupProps {
  id: string;
  label: string;
  description: string;
  type: 'point' | 'line' | 'area';
  coordinates?: LatLng;
  points?: Array<LatLng | { lat: number; lng: number }>;
  onEdit: () => void;
  onDelete: () => void;
}

const MapObjectPopup: React.FC<MapObjectPopupProps> = ({
  id,
  label,
  description,
  type,
  coordinates,
  points = [],
  onEdit,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(label);
  const [editDescription, setEditDescription] = useState(description);
  const { updateCircle, updatePolyline, updatePolygon, selectedObjectId, setSelectedObject } = useMapStore();
  const isSelected = selectedObjectId === id;
  const popupRef = useRef<HTMLDivElement>(null);

  // Scroll to and focus the popup when selected
  useEffect(() => {
    if (isSelected && popupRef.current) {
      popupRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      popupRef.current.focus({ preventScroll: true });
    }
  }, [isSelected]);

  const calculateLineLength = (points: Array<LatLng | { lat: number; lng: number }>): number => {
    if (points.length < 2) return 0;
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const p1 = points[i - 1];
      const p2 = points[i];
      const latLng1 = L.latLng(p1.lat, p1.lng);
      const latLng2 = L.latLng(p2.lat, p2.lng);
      length += latLng1.distanceTo(latLng2);
    }
    return length;
  };

  const calculateArea = (points: Array<LatLng | { lat: number; lng: number }>): number => {
    if (points.length < 3) return 0;

    // Convert all points to {lat, lng} format if they're LatLng objects
    const coords = points.map(p => ({
      lat: 'lat' in p ? p.lat : p[0],
      lng: 'lng' in p ? p.lng : p[1]
    }));

    // Ensure the polygon is closed
    if (coords.length > 0) {
      const first = coords[0];
      const last = coords[coords.length - 1];
      if (first.lat !== last.lat || first.lng !== last.lng) {
        coords.push({ ...first });
      }
    }

    // Shoelace formula for area calculation
    let area = 0;
    for (let i = 0; i < coords.length - 1; i++) {
      const p1 = coords[i];
      const p2 = coords[i + 1];
      area += (p1.lng * p2.lat) - (p2.lng * p1.lat);
    }
    
    // Convert to square meters (approximate)
    // This is a simplified conversion and may not be accurate for large areas
    const areaInSquareMeters = Math.abs(area) / 2 * 111320 * 111320 * Math.cos(coords[0]?.lat * Math.PI / 180);
    
    return Math.max(1, areaInSquareMeters); // Ensure we don't return 0 for very small areas
  };

  const handleSave = () => {
    // Update the object in the store based on its type
    const updateData = {
      id,
      label: editLabel,
      description: editDescription,
    };
    
    // Update the selected object
    setSelectedObject(id);

    if (type === 'point') {
      updateCircle(updateData);
    } else if (type === 'line') {
      updatePolyline(updateData);
    } else if (type === 'area') {
      updatePolygon(updateData);
    }
    
    setIsEditing(false);
  };

  const renderInfo = () => {
    if (type === 'point' && coordinates) {
      return (
        <div className="popup-info">
          Lat: {coordinates.lat.toFixed(6)}, Lng: {coordinates.lng.toFixed(6)}
        </div>
      );
    } else if (type === 'line' && points.length > 0) {
      const length = calculateLineLength(points);
      return <div className="popup-info">Length: {length.toFixed(2)} meters</div>;
    } else if (type === 'area' && points.length > 2) {
      const area = calculateArea(points);
      return <div className="popup-info">Area: {area.toFixed(2)} m²</div>;
    }
    return null;
  };

  return (
    <div className="map-object-popup">
      {isEditing ? (
        <div className="edit-form">
          <input
            type="text"
            value={editLabel}
            onChange={(e) => setEditLabel(e.target.value)}
            placeholder="Label"
            className="popup-input"
          />
          <textarea
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            placeholder="Description"
            className="popup-textarea"
            rows={3}
          />
          <div className="popup-buttons">
            <button onClick={handleSave} className="popup-button save">
              Save
            </button>
            <button 
              onClick={() => {
                setIsEditing(false);
                setEditLabel(label);
                setEditDescription(description);
              }} 
              className="popup-button cancel"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div 
        ref={popupRef}
        role="button"
        tabIndex={0}
        className={`view-mode ${isSelected ? 'selected' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedObject(id);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedObject(id);
          }
        }}
        style={{
          outline: isSelected ? '2px solid #4CAF50' : 'none',
          borderRadius: '4px',
          padding: '4px',
          cursor: 'pointer'
        }}
      >
          <h4 className="popup-title">{label}</h4>
          {description && <p className="popup-description">{description}</p>}
          {renderInfo()}
          <div className="popup-actions">
            <button 
              onClick={() => setIsEditing(true)} 
              className="popup-button edit"
            >
              Edit
            </button>
            <button 
              onClick={onDelete} 
              className="popup-button delete"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapObjectPopup;
