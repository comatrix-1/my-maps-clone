import React, { useState, useRef, useEffect } from 'react';
import L, { LatLng } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import useMapStore from '../store';
import { X, ChevronDown, Ruler, Wrench, Pencil, Camera, Trash2 } from "lucide-react";

interface MapObjectBaseProps {
    id: string;
    label: string;
    description: string;
    type: 'point' | 'line' | 'area';
    coordinates?: LatLng;
    points?: Array<LatLng | { lat: number; lng: number }>;
    onEdit: () => void;
    onDelete: () => void;
    onSave: (data: { label: string; description: string }) => void;
    isEditing: boolean;
    onCancel: () => void;
}

// Utility functions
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

    const coords = points.map(p => ({
        lat: 'lat' in p ? p.lat : p[0],
        lng: 'lng' in p ? p.lng : p[1]
    }));

    if (coords.length > 0) {
        const first = coords[0];
        const last = coords[coords.length - 1];
        if (first.lat !== last.lat || first.lng !== last.lng) {
            coords.push({ ...first });
        }
    }

    let area = 0;
    for (let i = 0; i < coords.length - 1; i++) {
        const p1 = coords[i];
        const p2 = coords[i + 1];
        area += (p1.lng * p2.lat) - (p2.lng * p1.lat);
    }

    const areaInSquareMeters = Math.abs(area) / 2 * 111320 * 111320 * Math.cos(coords[0]?.lat * Math.PI / 180);
    return Math.max(1, areaInSquareMeters);
};

// View Component
const MapObjectView: React.FC<Omit<MapObjectBaseProps, 'onSave' | 'isEditing' | 'onCancel'>> = ({
    id,
    label,
    description,
    type,
    coordinates,
    points = [],
    onEdit,
    onDelete
}) => {
    const measurement = (() => {
        if (type === 'point' && coordinates) {
            return null;
        } else if (type === 'line' && points.length > 0) {
            const length = calculateLineLength(points);
            return {
                icon: <Ruler size={14} className="mr-1" />,
                text: `${length.toFixed(2)} meters`
            };
        } else if (type === 'area' && points.length > 2) {
            const area = calculateArea(points);
            return {
                icon: <Ruler size={14} className="mr-1" />,
                text: `${area.toFixed(2)} m²`
            };
        }
        return null;
    })();

    return (
        <div className="w-72 bg-white rounded-lg font-sans text-sm">
            <div className="flex items-start justify-between">
                <h3 className="font-semibold text-gray-800">{label || 'Unnamed'}</h3>
            </div>

            <p className="text-gray-600">{description || "No description provided"}</p>

            <div className="flex place-content-between items-center">
                {measurement && (
                    <div className="flex items-center text-gray-500 text-xs">
                        {measurement.icon}
                        <span>{measurement.text}</span>
                    </div>
                )}

                <div className="flex items-center gap-3 text-gray-400">
                    <Wrench
                        size={16}
                        className="cursor-pointer hover:text-gray-600"
                        onClick={(e) => {
                            e.stopPropagation();
                            // Add wrench functionality here
                        }}
                    />
                    <Pencil
                        size={16}
                        className="cursor-pointer hover:text-gray-600"
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit();
                        }}
                    />
                    <Camera
                        size={16}
                        className="cursor-pointer hover:text-gray-600"
                        onClick={(e) => {
                            e.stopPropagation();
                            // Add camera functionality here
                        }}
                    />
                    <Trash2
                        size={16}
                        className="cursor-pointer hover:text-red-500"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete();
                        }}
                    />
                </div>
            </div>
        </div>
    );
};

// Edit Component
const MapObjectEdit: React.FC<MapObjectBaseProps> = ({
    label,
    description,
    onSave,
    onCancel,
    onDelete
}) => {
    const [editLabel, setEditLabel] = useState(label);
    const [editDescription, setEditDescription] = useState(description);

    const handleSave = (e: React.MouseEvent) => {
        e.stopPropagation();
        onSave({
            label: editLabel,
            description: editDescription
        });
    };

    const handleCancel = (e: React.MouseEvent) => {
        e.stopPropagation();
        onCancel();
    };

    return (
        <div className="text-sm">
            {/* Header Row */}
            <div className="flex items-start justify-between">

                        <input
                            type="text"
                            value={editLabel}
                            onChange={(e) => setEditLabel(e.target.value)}
                            className="w-full border border-gray-300 rounded-sm px-1 py-0.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-400"
                            onClick={(e) => e.stopPropagation()}
                        />
            </div>

            {/* Description Field */}
            <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder=""
                rows={3}
                className="w-full border border-gray-300 rounded-sm mt-2 p-1 text-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400 resize-none"
                onClick={(e) => e.stopPropagation()}
            />

            {/* Footer Buttons */}
            <div className="flex justify-between items-center mt-2">
                <div className="space-x-2">
                    <button
                        onClick={handleSave}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1 rounded-sm font-medium"
                    >
                        Save
                    </button>
                    <button
                        onClick={handleCancel}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm px-3 py-1 rounded-sm font-medium"
                    >
                        Cancel
                    </button>
                </div>

                <button 
                    className="text-gray-500 hover:text-gray-700"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Camera size={16} />
                </button>
            </div>
        </div>
    );
};

// Main Component
const MapObjectPopup: React.FC<Omit<MapObjectBaseProps, 'onSave' | 'isEditing' | 'onCancel'>> = (props) => {
    const [isEditing, setIsEditing] = useState(false);
    const { updateCircle, updatePolyline, updatePolygon, selectedObjectId, setSelectedObject } = useMapStore();
    const popupRef = useRef<HTMLDivElement>(null);
    const isSelected = selectedObjectId === props.id;

    useEffect(() => {
        if (isSelected && popupRef.current) {
            popupRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            popupRef.current.focus({ preventScroll: true });
        }
    }, [isSelected]);

    const handleSave = (data: { label: string; description: string }) => {
        const updateData = {
            id: props.id,
            ...data,
        };

        setSelectedObject(props.id);

        if (props.type === 'point') {
            updateCircle(updateData);
        } else if (props.type === 'line') {
            updatePolyline(updateData);
        } else if (props.type === 'area') {
            updatePolygon(updateData);
        }

        setIsEditing(false);
    };

    const handleCancel = () => {
        setIsEditing(false);
    };

    if (isEditing) {
        return (
            <div ref={popupRef}>
                <MapObjectEdit
                    {...props}
                    isEditing={true}
                    onSave={handleSave}
                    onCancel={handleCancel}
                />
            </div>
        );
    }

    return (
        <div ref={popupRef}>
            <MapObjectView
                {...props}
                onEdit={() => setIsEditing(true)}
            />
        </div>
    );
};

export default MapObjectPopup;
