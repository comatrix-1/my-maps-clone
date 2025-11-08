import React, { useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  useMapEvents,
  Marker,
  Circle,
  Polyline,
  Polygon,
  Tooltip,
  Popup,
} from "react-leaflet";
import L, { LatLng } from "leaflet";
import Toolbar from "./Toolbar";
import useMapStore from "./store";
import { v4 as uuidv4 } from "uuid";
import CirclePopup from "./CirclePopup";
import PolygonPopup from "./PolygonPopup";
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
    layers,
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

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <Toolbar activeMode={activeMode} setActiveMode={setActiveMode} />
      <SidePanel />
      <div style={{ marginLeft: '340px', height: '100%' }}>
        <MapContainer
        center={[1.3360910507988213, 103.83350372314455]}
        zoom={13}
        style={{ height: "100vh", width: "100vw" }}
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
              <div>
                <h4>{poi.label}</h4>
                <p>{poi.description}</p>
              </div>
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

        {polylines.map((polyline, idx) => (
          <Polyline
            key={idx}
            positions={polyline.points}
            color={polyline.color}
          />
        ))}

        {polygons.map((polygon) => (
          <Polygon
            key={polygon.id}
            positions={polygon.points}
            color={polygon.color}
          >
            <Popup>
              <PolygonPopup polygon={polygon} />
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
            center={circle.center}
            radius={circle.radius}
            color={circle.color}
          >
            <Popup>
              <CirclePopup circle={circle} />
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
