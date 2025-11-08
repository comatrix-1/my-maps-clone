import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { ICircle, IPolyline, IPolygon } from "./types";
import * as toGeoJSON from '@mapbox/togeojson';
import JSZip from 'jszip';
import { v4 as uuidv4 } from 'uuid';
import L from "leaflet";
// NOTE: Ensure your utility file 'utils/parse-kml-color.ts' is updated
// with the more robust version of parseKmlColor for consistency.
import { parseKmlColor } from "./utils/parse-kml-color";
import { getColorFromStyleUrl } from "./utils/get-color-from-style-url";

export interface ILayer {
  id: string;
  name: string;
  visible: boolean;
  items: string[]; // Array of item IDs that belong to this layer
  type?: 'marker' | 'polyline' | 'polygon' | 'circle';
}

interface MapState {
  // Map items
  circles: ICircle[];
  polylines: IPolyline[];
  polygons: IPolygon[];
  selectedObjectId: string | null;

  // Layer management
  layers: ILayer[];
  activeLayerId: string | null;

  // Map item methods
  addCircle: (circle: ICircle, layerId?: string) => void;
  editCircle: (updatedCircle: ICircle) => void;
  deleteCircle: (id: string) => void;

  addPolyline: (polyline: IPolyline, layerId?: string) => void;
  editPolyline: (updatedPolyline: IPolyline) => void;
  deletePolyline: (id: string) => void;

  addPolygon: (polygon: IPolygon, layerId?: string) => void;
  editPolygon: (updatedPolygon: IPolygon) => void;
  deletePolygon: (id: string) => void;
  updateCircle: (updatedCircle: Partial<ICircle> & { id: string }) => void;
  updatePolyline: (updatedPolyline: Partial<IPolyline> & { id: string }) => void;
  updatePolygon: (updatedPolygon: Partial<IPolygon> & { id: string }) => void;

  // Selection methods
  setSelectedObject: (id: string | null) => void;

  // Layer methods
  addLayer: (layer: Omit<ILayer, 'id'>) => void;
  removeLayer: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;
  renameLayer: (id: string, newName: string) => void;
  setActiveLayer: (id: string | null) => void;

  // Import/Export
  importKML: (layerId: string, kmlContent: string) => Promise<void>;
  importKMZ: (layerId: string, kmzContent: ArrayBuffer) => Promise<void>;
  exportKML: (layerId: string) => string;
  exportCSV: (layerId: string) => string;
}

const useMapStore = create<MapState>()(
  persist(
    (set, get) => ({
      setSelectedObject: (id) => set({ selectedObjectId: id }),
      // Initial state
      circles: [],
      polylines: [],
      polygons: [],
      selectedObjectId: null,
      layers: [
        {
          id: 'default-layer',
          name: 'Default Layer',
          visible: true,
          items: [],
        },
      ],
      activeLayerId: 'default-layer',

      // Map item methods
      addCircle: (circle, layerId) =>
        set((state) => {
          const targetLayerId = layerId || state.activeLayerId;
          return {
            circles: [...state.circles, circle],
            layers: state.layers.map(layer =>
              layer.id === targetLayerId
                ? { ...layer, items: [...layer.items, circle.id] }
                : layer
            ),
          };
        }),

      editCircle: (updatedCircle) =>
        set((state) => ({
          circles: state.circles.map((circle) =>
            circle.id === updatedCircle.id ? updatedCircle : circle
          ),
        })),

      deleteCircle: (id) =>
        set((state) => ({
          circles: state.circles.filter((circle) => circle.id !== id),
          layers: state.layers.map(layer => ({
            ...layer,
            items: layer.items.filter(itemId => itemId !== id)
          })),
        })),

      addPolyline: (polyline, layerId) =>
        set((state) => {
          const targetLayerId = layerId || state.activeLayerId;
          return {
            polylines: [...state.polylines, polyline],
            layers: state.layers.map(layer =>
              layer.id === targetLayerId
                ? { ...layer, items: [...layer.items, polyline.id] }
                : layer
            ),
          };
        }),

      editPolyline: (updatedPolyline) =>
        set((state) => ({
          polylines: state.polylines.map((polyline) =>
            polyline.id === updatedPolyline.id ? updatedPolyline : polyline
          ),
        })),

      deletePolyline: (id) =>
        set((state) => ({
          polylines: state.polylines.filter((polyline) => polyline.id !== id),
          layers: state.layers.map(layer => ({
            ...layer,
            items: layer.items.filter(itemId => itemId !== id)
          })),
        })),

      addPolygon: (polygon, layerId) =>
        set((state) => {
          const targetLayerId = layerId || state.activeLayerId;
          return {
            polygons: [...state.polygons, polygon],
            layers: state.layers.map(layer =>
              layer.id === targetLayerId
                ? { ...layer, items: [...layer.items, polygon.id] }
                : layer
            ),
          };
        }),

      updateCircle: (updatedCircle) =>
        set((state) => ({
          circles: state.circles.map((circle) =>
            circle.id === updatedCircle.id ? { ...circle, ...updatedCircle } : circle
          ),
        })),

      updatePolyline: (updatedPolyline) =>
        set((state) => ({
          polylines: state.polylines.map((polyline) =>
            polyline.id === updatedPolyline.id ? { ...polyline, ...updatedPolyline } : polyline
          ),
        })),

      updatePolygon: (updatedPolygon) =>
        set((state) => ({
          polygons: state.polygons.map((polygon) =>
            polygon.id === updatedPolygon.id ? { ...polygon, ...updatedPolygon } : polygon
          ),
        })),

      editPolygon: (updatedPolygon) =>
        set((state) => ({
          polygons: state.polygons.map((polygon) =>
            polygon.id === updatedPolygon.id ? updatedPolygon : polygon
          ),
        })),

      deletePolygon: (id) =>
        set((state) => ({
          polygons: state.polygons.filter((polygon) => polygon.id !== id),
          layers: state.layers.map(layer => ({
            ...layer,
            items: layer.items.filter(itemId => itemId !== id)
          })),
        })),

      // Layer methods
      addLayer: (layer) =>
        set((state) => ({
          layers: [
            ...state.layers,
            {
              ...layer,
              id: `layer-${Date.now()}`,
              items: [],
            },
          ],
        })),

      removeLayer: (id) =>
        set((state) => ({
          layers: state.layers.filter((layer) => layer.id !== id),
          activeLayerId: state.activeLayerId === id ? null : state.activeLayerId,
        })),

      toggleLayerVisibility: (id) =>
        set((state) => ({
          layers: state.layers.map((layer) =>
            layer.id === id ? { ...layer, visible: !layer.visible } : layer
          ),
        })),

      renameLayer: (id, newName) =>
        set((state) => ({
          layers: state.layers.map((layer) =>
            layer.id === id ? { ...layer, name: newName } : layer
          ),
        })),

      setActiveLayer: (id) =>
        set({
          activeLayerId: id,
        }),

      // Import/Export methods
      importKML: async (layerId, kmlContent) => {
        try {
          const parser = new DOMParser();
          const kmlDoc = parser.parseFromString(kmlContent, 'text/xml');
          const geojson = toGeoJSON.kml(kmlDoc);

          // Extract layer name from KML Document or Folder
          const docElement = kmlDoc.getElementsByTagName('Document')[0] || kmlDoc.getElementsByTagName('Folder')[0];
          const layerName = docElement?.getElementsByTagName('name')[0]?.textContent || 'Imported Layer';

          // Extract styles and style maps from KML
          const styles: Record<string, any> = {};
          const styleMaps: Record<string, string> = {}; // Maps StyleMap ID to Style ID

          // 1. Extract <Style> elements
          const styleElements = kmlDoc.getElementsByTagName('Style');
          Array.from(styleElements).forEach(styleEl => {
            const styleId = styleEl.getAttribute('id');
            if (!styleId) return;

            const style: any = {};
            const lineStyle = styleEl.getElementsByTagName('LineStyle')[0];
            const polyStyle = styleEl.getElementsByTagName('PolyStyle')[0];
            const iconStyle = styleEl.getElementsByTagName('IconStyle')[0];

            if (lineStyle) {
              const color = lineStyle.getElementsByTagName('color')[0]?.textContent;
              const width = lineStyle.getElementsByTagName('width')[0]?.textContent;
              if (color) style.lineColor = parseKmlColor(color);
              if (width) style.lineWidth = parseFloat(width);
            }

            if (polyStyle) {
              const color = polyStyle.getElementsByTagName('color')[0]?.textContent;
              const fill = polyStyle.getElementsByTagName('fill')[0]?.textContent;
              const outline = polyStyle.getElementsByTagName('outline')[0]?.textContent;
              if (color) style.fillColor = parseKmlColor(color);
              if (fill !== undefined) style.fill = fill === '1';
              if (outline !== undefined) style.outline = outline === '1';
            }

            if (iconStyle) {
              const color = iconStyle.getElementsByTagName('color')[0]?.textContent;
              const scale = iconStyle.getElementsByTagName('scale')[0]?.textContent;
              if (color) style.iconColor = parseKmlColor(color);
              if (scale) style.iconScale = parseFloat(scale);
            }

            styles[styleId] = style;
          });

          // 2. Extract <StyleMap> elements
          const styleMapElements = kmlDoc.getElementsByTagName('StyleMap');
          Array.from(styleMapElements).forEach(styleMapEl => {
            const mapId = styleMapEl.getAttribute('id');
            if (!mapId) return;

            // We only care about the 'normal' state for import
            const normalPair = Array.from(styleMapEl.getElementsByTagName('Pair')).find(
              pair => pair.getElementsByTagName('key')[0]?.textContent === 'normal'
            );

            if (normalPair) {
              const styleUrl = normalPair.getElementsByTagName('styleUrl')[0]?.textContent;
              if (styleUrl) {
                // Map the StyleMap ID to the actual Style ID (removing #)
                styleMaps[mapId] = styleUrl.substring(1);
              }
            }
          });

          // Update layer name if it's not the default layer
          if (layerId !== 'default-layer') {
            const { renameLayer } = get();
            renameLayer(layerId, layerName);
          }

          // Process features and add to the layer
          if (geojson.features) {
            geojson.features.forEach((feature: any) => {
              if (!feature.geometry) return;

              const { geometry, properties } = feature;
              const id = uuidv4();

              // Get style for this feature
              let style: any = {};
              if (properties?.styleUrl) {
                const styleUrl = properties.styleUrl.substring(1); // Remove # prefix

                // First, check if the styleUrl points to a StyleMap and resolve it
                const finalStyleId = styleMaps[styleUrl] || styleUrl;

                // Now, find the style with the final ID
                if (styles[finalStyleId]) {
                  style = styles[finalStyleId];
                } else {
                  // Fallback to your existing logic for non-standard style URLs
                  const color = getColorFromStyleUrl(properties.styleUrl);
                  if (color) {
                    style = { lineColor: color };
                  }
                }
              }

              // Handle different geometry types
              switch (geometry.type) {
                case 'Point':
                  get().addCircle({
                    id,
                    label: properties?.name || 'Point',
                    description: properties?.description || '',
                    center: L.latLng(geometry.coordinates[1], geometry.coordinates[0]),
                    radius: 100, // Default radius in meters
                    color: style.iconColor || style.lineColor || '#3388ff',
                  }, layerId);
                  break;

                case 'LineString':
                  get().addPolyline({
                    id,
                    label: properties?.name || 'Line',
                    description: properties?.description || '',
                    points: geometry.coordinates.map((coord: number[]) =>
                      L.latLng(coord[1], coord[0])
                    ),
                    color: style.lineColor || '#ff0000', // Fallback to red if no style found
                    weight: style.lineWidth || 3,
                  }, layerId);
                  break;

                case 'Polygon':
                  get().addPolygon({
                    id,
                    label: properties?.name || 'Polygon',
                    description: properties?.description || '',
                    points: geometry.coordinates[0].map((coord: number[]) =>
                      L.latLng(coord[1], coord[0])
                    ),
                    color: style.lineColor || style.fillColor || '#0000ff',
                    fillColor: style.fillColor || style.lineColor || '#0000ff',
                    fill: style.fill !== false,
                    weight: style.lineWidth || 2,
                  }, layerId);
                  break;
              }
            });
          }
        } catch (error) {
          console.error('Error importing KML:', error);
        }
      },

      importKMZ: async (layerId: string, kmzContent: ArrayBuffer) => {
        try {
          const zip = new JSZip();
          const content = await zip.loadAsync(kmzContent);

          // Find the main KML file in the KMZ
          const kmlFile = Object.keys(content.files).find(file =>
            file.endsWith('.kml') && !file.startsWith('__MACOSX/')
          );

          if (kmlFile && content.files[kmlFile]) {
            const kmlContent = await content.files[kmlFile].async('text');
            
            // Import the KML content. The importKML function will handle
            // extracting the name from the document and renaming the layer.
            await get().importKML(layerId, kmlContent);
          } else {
            console.error("No KML file found in KMZ archive.");
          }
        } catch (error) {
          console.error('Error importing KMZ:', error);
        }
      },

      exportKML: (layerId) => {
        const state = get();
        const layer = state.layers.find(l => l.id === layerId);
        if (!layer) return '';

        const items = [
          ...state.circles.filter(c => layer.items.includes(c.id)),
          ...state.polylines.filter(p => layer.items.includes(p.id)),
          ...state.polygons.filter(p => layer.items.includes(p.id))
        ];

        let kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${layer.name}</name>`;

        items.forEach(item => {
          if ('center' in item) {
            // Circle (exported as Point in KML)
            kml += `
    <Placemark>
      <name>${item.label || 'Circle'}</name>
      <description>${item.description || ''}</description>
      <Point>
        <coordinates>${item.center.lng},${item.center.lat},0</coordinates>
      </Point>
    </Placemark>`;
          } else if ('points' in item) {
            const coords = item.points.map(p => `${p.lng},${p.lat},0`).join(' ');

            if (item.points.length > 2 &&
              item.points[0].lat === item.points[item.points.length - 1].lat &&
              item.points[0].lng === item.points[item.points.length - 1].lng) {
              // Polygon
              kml += `
    <Placemark>
      <name>${item.label || 'Polygon'}</name>
      <description>${item.description || ''}</description>
      <Polygon>
        <outerBoundaryIs>
          <LinearRing>
            <coordinates>${coords}</coordinates>
          </LinearRing>
        </outerBoundaryIs>
      </Polygon>
    </Placemark>`;
            } else {
              // LineString
              kml += `
    <Placemark>
      <name>${item.label || 'Line'}</name>
      <description>${item.description || ''}</description>
      <LineString>
        <coordinates>${coords}</coordinates>
      </LineString>
    </Placemark>`;
            }
          }
        });

        kml += `
  </Document>
</kml>`;

        return kml;
      },

      exportCSV: (layerId) => {
        // This is a stub - in a real implementation, you would generate CSV content
        // from the features in the specified layer
        return '';
      },
    }),
    {
      name: "map-storage",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);

export default useMapStore;