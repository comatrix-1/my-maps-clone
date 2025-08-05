import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { ICircle, IPolyline, IPolygon } from "./types";

interface MapState {
  circles: ICircle[];
  polylines: IPolyline[];
  polygons: IPolygon[];

  // Add methods for adding, editing, and deleting
  addCircle: (circle: ICircle) => void;
  editCircle: (updatedCircle: ICircle) => void;
  deleteCircle: (id: string) => void;

  addPolyline: (polyline: IPolyline) => void;
  editPolyline: (updatedPolyline: IPolyline) => void;
  deletePolyline: (id: string) => void;

  addPolygon: (polygon: IPolygon) => void;
  editPolygon: (updatedPolygon: IPolygon) => void;
  deletePolygon: (id: string) => void;
}

const useMapStore = create<MapState>()(
  persist(
    (set) => ({
      circles: [],
      polylines: [],
      polygons: [],
      pois: [],

      addCircle: (circle) =>
        set((state) => ({ circles: [...state.circles, circle] })),
      editCircle: (updatedCircle) =>
        set((state) => ({
          circles: state.circles.map((circle) =>
            circle.id === updatedCircle.id ? updatedCircle : circle
          ),
        })),
      deleteCircle: (id) =>
        set((state) => ({
          circles: state.circles.filter((circle) => circle.id !== id),
        })),

      addPolyline: (polyline) =>
        set((state) => ({ polylines: [...state.polylines, polyline] })),
      editPolyline: (updatedPolyline) =>
        set((state) => ({
          polylines: state.polylines.map((polyline) =>
            polyline.id === updatedPolyline.id ? updatedPolyline : polyline
          ),
        })),
      deletePolyline: (id) =>
        set((state) => ({
          polylines: state.polylines.filter((polyline) => polyline.id !== id),
        })),

      addPolygon: (polygon) =>
        set((state) => ({ polygons: [...state.polygons, polygon] })),
      editPolygon: (updatedPolygon) =>
        set((state) => ({
          polygons: state.polygons.map((polygon) =>
            polygon.id === updatedPolygon.id ? updatedPolygon : polygon
          ),
        })),
      deletePolygon: (id) =>
        set((state) => ({
          polygons: state.polygons.filter((polygon) => polygon.id !== id),
        })),
    }),
    {
      name: "map-storage",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);

export default useMapStore;
