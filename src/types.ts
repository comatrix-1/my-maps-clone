import { LatLng } from "leaflet";

export interface ICircle {
  id: string;
  label: string;
  description: string;
  center: LatLng;
  radius: number;
  color: string;
}

export interface IPolyline {
  id: string;
  label: string;
  description: string;
  points: L.LatLng[];
  color: string;
  weight?: number;
}

export interface IPolygon {
  id: string;
  label: string;
  description: string;
  points: L.LatLng[];
  color: string;
  fillColor?: string;
  fill?: boolean;
  weight?: number;
}
