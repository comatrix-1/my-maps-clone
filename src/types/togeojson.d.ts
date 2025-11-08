declare module '@mapbox/togeojson' {
  export interface KMLOptions {
    styles?: boolean;
    styleMap?: any;
  }

  export interface GeoJSONFeature {
    type: 'Feature';
    geometry: any;
    properties: any;
  }

  export interface GeoJSONFeatureCollection {
    type: 'FeatureCollection';
    features: GeoJSONFeature[];
  }

  export function kml(doc: Document, options?: KMLOptions): GeoJSONFeatureCollection;
  export function kml(dom: string, options?: KMLOptions): GeoJSONFeatureCollection;
  export function tcx(dom: string): GeoJSONFeatureCollection;
  export function gpx(dom: string): GeoJSONFeatureCollection;
  export function gpx(dom: Document): GeoJSONFeatureCollection;
}