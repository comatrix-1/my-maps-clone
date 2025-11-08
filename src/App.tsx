import React, { useState, useRef, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, Polygon, Circle, Tooltip, useMapEvents } from "react-leaflet";
import L, { LatLng } from "leaflet";
import Toolbar from "./Toolbar";
import useMapStore from "./store";
import { v4 as uuidv4 } from "uuid";
import MapObjectPopup from "./components/MapObjectPopup";
import SidePanel from "./SidePanel";

const NEW_CIRCLE_COLOR = "black";
const NEW_POLYLINE_COLOR = "green";
const NEW_POLYGON_COLOR = "blue";
const DISTANCE_DISPLAY_COLOR = "black";

const App: React.FC = () => {
  const {
    circles,
    addCircle,
    polylines,
    addPolyline,
    polygons,
    addPolygon,
    activeLayerId,
    updateCircle,
    updatePolyline,
    updatePolygon,
    deleteCircle,
    deletePolyline,
    deletePolygon,
    layers,
    selectedObjectId,
    setSelectedObject,
  } = useMapStore();
  const [activeMode, setActiveMode] = useState<string | null>(null);
  const [pois, setPois] = useState<Array<{
    id: string;
    position: LatLng;
    label: string;
    description: string;
  }>>([]);
  const [rulerPoints, setRulerPoints] = useState<LatLng[]>([]);
  const [circleCenter, setCircleCenter] = useState<LatLng | null>(null);
  const [circleRadius, setCircleRadius] = useState<number>(0);
  const [distance, setDistance] = useState<number>(0);
  const [polylinePoints, setPolylinePoints] = useState<LatLng[]>([]);
  const [polygonPoints, setPolygonPoints] = useState<LatLng[]>([]);
  const [currentMousePosition, setCurrentMousePosition] = useState<LatLng>();

  const currentMousePositionRef = useRef<LatLng | null>(null);
  const mapRef = useRef<L.Map>(null);
  const selectedElementRef = useRef<L.Layer | null>(null);

  // Handle map panning and highlighting when selectedObjectId changes
  useEffect(() => {
    if (!selectedObjectId || !mapRef.current) return;

    // Clear previous selection style
    if (selectedElementRef.current instanceof L.Circle) {
      selectedElementRef.current.setStyle({ weight: 2 });
    } else if (selectedElementRef.current instanceof L.Polyline || 
               selectedElementRef.current instanceof L.Polygon) {
      selectedElementRef.current.setStyle({ weight: 2 });
    }

    // Find the selected object
    const allItems = [
      ...circles.map(c => ({ ...c, type: 'circle' as const })),
      ...polylines.map(p => ({ ...p, type: 'polyline' as const })),
      ...polygons.map(p => ({ ...p, type: 'polygon' as const }))
    ];

    const selectedItem = allItems.find(item => item.id === selectedObjectId);
    if (!selectedItem) return;

    // Pan to the selected item
    if (selectedItem.type === 'circle') {
      const circle = selectedItem;
      mapRef.current.flyTo([circle.center.lat, circle.center.lng], 15);
      
      // Find the circle layer by its ID
      const circleLayer = Object.values((mapRef.current as any)._layers).find(
        (layer: any) => {
          // Check if this is a circle layer and has the matching ID
          if (layer instanceof L.Circle) {
            // Check options first, then fall back to element data attribute
            const options = layer.options as any;
            if (options && options['data-id'] === circle.id) {
              return true;
            }
            
            // Fallback to element data attribute
            const element = layer.getElement();
            if (element) {
              const layerId = element.getAttribute('data-id');
              return layerId === circle.id;
            }
          }
          return false;
        }
      ) as L.Circle | undefined;
      
      if (circleLayer) {
        console.log('circleLayer found')
        circleLayer.setStyle({ weight: 5 });
        selectedElementRef.current = circleLayer;
        
        // Open popup after a small delay to ensure the layer is fully rendered
        setTimeout(() => {
          if (circleLayer.getPopup()) {
            // Close any open popups first
            mapRef.current?.eachLayer((layer: any) => {
              if (layer.getPopup && layer.getPopup()) {
                layer.closePopup();
              }
            });
            // Open the popup for the selected item
            circleLayer.openPopup();
          }
        }, 100);
      } else {
        console.error('circleLayer not found')
      }
    } else if (selectedItem.type === 'polyline' || selectedItem.type === 'polygon') {
      const poly = selectedItem;
      const bounds = L.latLngBounds(poly.points);
      mapRef.current.flyToBounds(bounds, { padding: [50, 50] });
      
      // Find the polyline/polygon layer by its ID
      const polyLayer = Object.values((mapRef.current as any)._layers).find(
        (layer: any) => {
          // Check if this is a polyline/polygon layer and has the matching ID
          if (layer instanceof L.Polyline || layer instanceof L.Polygon) {
            // Check options first, then fall back to element data attribute
            const options = layer.options as any;
            if (options && options['data-id'] === poly.id) {
              return true;
            }
            
            // Fallback to element data attribute
            const element = layer.getElement();
            if (element) {
              const layerId = element.getAttribute('data-id');
              return layerId === poly.id;
            }
          }
          return false;
        }
      ) as (L.Polyline | L.Polygon) | undefined;
      
      if (polyLayer) {
        polyLayer.setStyle({ weight: 5 });
        selectedElementRef.current = polyLayer;
        
        // Open popup after a small delay to ensure the layer is fully rendered
        setTimeout(() => {
          if (polyLayer.getPopup()) {
            // Close any open popups first
            mapRef.current?.eachLayer((layer: any) => {
              if (layer.getPopup && layer.getPopup()) {
                layer.closePopup();
              }
            });
            // Open the popup for the selected item
            polyLayer.openPopup();
          }
        }, 100);
      }
    }
  }, [selectedObjectId, circles, polylines, polygons]);

  const handleMapClick = (e: L.LeafletMouseEvent) => {
    const { latlng } = e;
    if (activeMode === "poi") handleAddPOI(latlng);
    else if (activeMode === "ruler") handleRulerClick(latlng);
    else if (activeMode === "circle") handleCircleClick(latlng);
    else if (activeMode === "polyline") {
      setPolylinePoints((prev) => [...prev, latlng]);
    } else if (activeMode === "polygon") {
      setPolygonPoints((prev) => [...prev, latlng]);
    }
  };

  const handleAddPOI = (latlng: LatLng) => {
    const newPoi = {
      id: uuidv4(),
      position: latlng,
      label: 'New POI',
      description: '',
    };
    setPois([...pois, newPoi]);
  };

  const handleRulerClick = (latlng: LatLng) => {
    if (rulerPoints.length === 0) {
      setRulerPoints([latlng]);
    } else if (rulerPoints.length === 1) {
      setRulerPoints([rulerPoints[0], latlng]);
      setDistance(rulerPoints[0].distanceTo(latlng));
    } else {
      setRulerPoints([]);
      setDistance(0);
      setActiveMode("");
    }
  };

  const handleCircleClick = (latlng: LatLng) => {
    if (!circleCenter) {
      setCircleCenter(latlng);
    } else {
      addCircle({
        id: uuidv4(),
        label: "",
        description: "",
        center: circleCenter,
        radius: circleRadius,
        color: NEW_CIRCLE_COLOR,
      }, activeLayerId || undefined);
      setCircleRadius(0);
      setCircleCenter(null);
      setActiveMode("");
    }
  };

  const handleMouseMove = (e: L.LeafletMouseEvent) => {
    const { latlng } = e;
    currentMousePositionRef.current = latlng;

    if (rulerPoints.length === 1) {
      setDistance(rulerPoints[0].distanceTo(latlng));
    }

    if (circleCenter) {
      const radius = circleCenter.distanceTo(latlng);
      setCircleRadius(radius);
      setDistance(radius);
    }

    if (activeMode === "polygon" || activeMode === "polyline") {
      setCurrentMousePosition(latlng);
    }
  };

  const handleFinishPolyline = () => {
    if (!currentMousePositionRef.current) return;
    const newPoints = [...polylinePoints, currentMousePositionRef.current];

    if (polylinePoints.length > 1) {
      const newPolyline = {
        id: uuidv4(),
        label: "",
        description: "",
        points: newPoints,
        color: NEW_POLYLINE_COLOR,
      };
      addPolyline(newPolyline, activeLayerId || undefined);
    }
    setPolylinePoints([]); // Clear the points after saving
    setActiveMode("");
  };

  const handleFinishPolygon = () => {
    if (!currentMousePositionRef.current) return;
    const newPoints = [...polygonPoints, currentMousePositionRef.current];

    if (polygonPoints.length > 2) {
      const newPolygon = {
        id: uuidv4(),
        label: "",
        description: "",
        points: newPoints,
        color: NEW_POLYGON_COLOR,
      };
      addPolygon(newPolygon, activeLayerId || undefined);
    }
    setPolygonPoints([]); // Clear the points after saving
    setActiveMode("");
  };

  // Add some styles for selected objects and popups
  const styles = `
    .selected-object {
      filter: drop-shadow(0 0 8px rgba(0, 0, 0, 0.6));
      z-index: 1000 !important;
    }
    
    /* Style for the popup when opened from sidebar selection */
    .leaflet-popup {
      z-index: 1001 !important;
    }
    
    .leaflet-popup-content-wrapper {
      border-radius: 4px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
    }
  `;

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <style>{styles}</style>
      <Toolbar activeMode={activeMode} setActiveMode={setActiveMode} />
      <SidePanel />
      <div style={{ marginLeft: '340px', height: '100%' }}>
        <MapContainer
          center={[1.3360910507988213, 103.83350372314455]}
          zoom={13}
          style={{ height: "100vh", width: "100vw" }}
          ref={mapRef}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />

          <MapEvents
            activeMode={activeMode}
            onMapClick={handleMapClick}
            onMouseMove={handleMouseMove}
            onFinishPolyline={handleFinishPolyline}
            onFinishPolygon={handleFinishPolygon}
          />

          {pois.map((poi) => (
            <Marker key={poi.id} position={poi.position}>
              <Popup>
                <MapObjectPopup
                  id={poi.id}
                  label={poi.label}
                  description={poi.description}
                  type="point"
                  coordinates={poi.position}
                  onEdit={() => {
                    // Handle point edit
                    const newLabel = prompt('Enter new label:', poi.label);
                    if (newLabel !== null) {
                      setPois(pois.map(p => 
                        p.id === poi.id ? { ...p, label: newLabel } : p
                      ));
                    }
                  }}
                  onDelete={() => {
                    if (window.confirm('Are you sure you want to delete this point?')) {
                      setPois(pois.filter(p => p.id !== poi.id));
                    }
                  }}
                />
              </Popup>
            </Marker>
          ))}

          {rulerPoints.length >= 1 && currentMousePositionRef.current && (
            <Polyline
              positions={[rulerPoints[0], rulerPoints[1] ?? currentMousePositionRef.current]}
              color={DISTANCE_DISPLAY_COLOR}
            >
              <Tooltip direction="center">
                {distance.toFixed(2)} meters
              </Tooltip>
            </Polyline>
          )}

          {polylinePoints.length > 0 && currentMousePosition && (
            <Polyline
              positions={[...polylinePoints, currentMousePosition]}
              color={NEW_POLYLINE_COLOR}
            />
          )}

          {polygonPoints.length > 0 && currentMousePosition && (
            <Polygon
              positions={[...polygonPoints, currentMousePosition]}
              color={NEW_POLYGON_COLOR}
            />
          )}

          {polylines.map((polyline) => (
            <Polyline
              key={polyline.id}
              positions={polyline.points}
              pathOptions={{
                color: polyline.color,
                weight: selectedObjectId === polyline.id ? 5 : 2,
                className: selectedObjectId === polyline.id ? 'selected-object' : '',
                // @ts-ignore - Add ID to path options for easier lookup
                'data-id': polyline.id
              }}
              eventHandlers={{
                click: () => setSelectedObject(polyline.id)
              }}
            >
              <Popup>
                <MapObjectPopup
                  id={polyline.id}
                  label={polyline.label}
                  description={polyline.description}
                  type="line"
                  points={polyline.points}
                  onEdit={() => {
                    const newLabel = prompt('Enter new label:', polyline.label);
                    if (newLabel !== null) {
                      updatePolyline({ id: polyline.id, label: newLabel });
                    }
                  }}
                  onDelete={() => {
                    if (window.confirm('Are you sure you want to delete this line?')) {
                      deletePolyline(polyline.id);
                    }
                  }}
                />
              </Popup>
            </Polyline>
          ))}

          {polygons.map((polygon) => (
            <Polygon
              key={polygon.id}
              positions={polygon.points}
              pathOptions={{
                color: polygon.color,
                weight: selectedObjectId === polygon.id ? 5 : 2,
                className: selectedObjectId === polygon.id ? 'selected-object' : '',
                // @ts-ignore - Add ID to path options for easier lookup
                'data-id': polygon.id
              }}
              eventHandlers={{
                click: () => setSelectedObject(polygon.id)
              }}
            >
              <Popup>
                <MapObjectPopup
                  id={polygon.id}
                  label={polygon.label}
                  description={polygon.description}
                  type="area"
                  points={polygon.points}
                  onEdit={() => {
                    const newLabel = prompt('Enter new label:', polygon.label);
                    if (newLabel !== null) {
                      updatePolygon({ id: polygon.id, label: newLabel });
                    }
                  }}
                  onDelete={() => {
                    if (window.confirm('Are you sure you want to delete this area?')) {
                      deletePolygon(polygon.id);
                    }
                  }}
                />
              </Popup>
            </Polygon>
          ))}

          {circleCenter && currentMousePositionRef.current && (
            <>
              <Polyline
                positions={[circleCenter, currentMousePositionRef.current]}
                color={NEW_CIRCLE_COLOR}
              >
                <Tooltip permanent direction="center">
                  {distance.toFixed(2)} meters
                </Tooltip>
              </Polyline>
              <Circle
                center={circleCenter}
                radius={circleRadius}
                color={NEW_CIRCLE_COLOR}
              />
            </>
          )}

          {circles.map((circle) => (
            <Circle
              key={circle.id}
              center={[circle.center.lat, circle.center.lng]}
              radius={circle.radius}
              pathOptions={{
                color: circle.color,
                weight: selectedObjectId === circle.id ? 5 : 2,
                className: selectedObjectId === circle.id ? 'selected-object' : '',
                // @ts-ignore - Add ID to path options for easier lookup
                'data-id': circle.id
              }}
              eventHandlers={{
                click: () => setSelectedObject(circle.id)
              }}
            >
              <Popup>
                <MapObjectPopup
                  id={circle.id}
                  label={circle.label}
                  description={circle.description}
                  type="point"
                  coordinates={circle.center}
                  onEdit={() => {
                    const newLabel = prompt('Enter new label:', circle.label);
                    if (newLabel !== null) {
                      updateCircle({ id: circle.id, label: newLabel });
                    }
                  }}
                  onDelete={() => {
                    if (window.confirm('Are you sure you want to delete this circle?')) {
                      deleteCircle(circle.id);
                    }
                  }}
                />
              </Popup>
            </Circle>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

type MapEventsProps = {
  activeMode: string | null;
  onMapClick: (e: L.LeafletMouseEvent) => void;
  onMouseMove: (e: L.LeafletMouseEvent) => void;
  onFinishPolyline: () => void;
  onFinishPolygon: () => void;
};

const MapEvents: React.FC<MapEventsProps> = ({
  activeMode,
  onMapClick,
  onMouseMove,
  onFinishPolyline,
  onFinishPolygon,
}) => {
  useMapEvents({
    click: onMapClick,
    mousemove: onMouseMove,
    contextmenu: () => {
      if (activeMode === "polyline") onFinishPolyline();
      if (activeMode === "polygon") onFinishPolygon();
    },
    dblclick: () => {
      if (activeMode === "polyline") onFinishPolyline();
      if (activeMode === "polygon") onFinishPolygon();
    },
  });

  return null; // No rendering needed here
};

export default App;
