import { useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl, { type ExpressionSpecification, type GeoJSONSource } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { circle, type TruckPosition, type Zone } from '../../lib/geo';
import type { Bin, CollectionRoute, LatLng, Prediction } from '../../types';
import { FORECAST_COLOR, ROUTE_COLOR, STATUS_COLORS, ZONE_COLOR } from './colors';
import { MAPBOX_TOKEN } from './token';

export interface Map3DProps {
  bins: Bin[];
  predictions?: Prediction[];
  zones?: Zone[];
  routes?: CollectionRoute[];
  trucks?: TruckPosition[];
  buildings?: boolean;
  selectedId?: string | null;
  dark: boolean;
  onSelect: (binId: string) => void;
  onSelectTruck?: (code: string) => void;
}

/** Les bacs sont dessines comme des colonnes, bien plus grandes que nature pour rester visibles. */
const COLUMN_RADIUS = 16;
const COLUMN_HEIGHT = 90;
const NO_ZONES: Zone[] = [];
const NO_ROUTES: CollectionRoute[] = [];
const NO_TRUCKS: TruckPosition[] = [];

const lngLat = ([lat, lng]: LatLng): [number, number] => [lng, lat];
const collection = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: 'FeatureCollection', features });
const polygon = (outline: LatLng[], properties: GeoJSON.GeoJsonProperties): GeoJSON.Feature => ({
  type: 'Feature', properties, geometry: { type: 'Polygon', coordinates: [outline.map(lngLat)] },
});

function addLayers(map: mapboxgl.Map) {
  for (const id of ['zones', 'routes', 'columns', 'labels']) map.addSource(id, { type: 'geojson', data: collection([]) });
  const get = (name: string): ExpressionSpecification => ['get', name];

  map.addLayer({ id: 'zones-fill', type: 'fill', source: 'zones', paint: { 'fill-color': ZONE_COLOR, 'fill-opacity': 0.12 } });
  map.addLayer({ id: 'zones-line', type: 'line', source: 'zones', paint: { 'line-color': ZONE_COLOR, 'line-width': 2, 'line-dasharray': [2, 2] } });
  map.addLayer({
    id: 'zones-label', type: 'symbol', source: 'zones',
    layout: { 'text-field': get('name'), 'text-size': 13 },
    paint: { 'text-color': '#312e81', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
  });
  map.addLayer({
    id: 'routes', type: 'line', source: 'routes',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ROUTE_COLOR, 'line-width': 5, 'line-opacity': 0.9 },
  });
  if (map.getSource('composite')) {
    map.addLayer({
      id: 'buildings', source: 'composite', 'source-layer': 'building', filter: ['==', 'extrude', 'true'],
      type: 'fill-extrusion', minzoom: 13,
      paint: {
        'fill-extrusion-color': '#94a3b8',
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': ['get', 'min_height'],
        'fill-extrusion-opacity': 0.6,
      },
    });
  }
  // Une colonne = niveau actuel (plein), prevision a 24 h (disque) et enveloppe transparente.
  for (const [id, opacity] of [['level', 0.95], ['forecast', 0.75], ['shell', 0.22]] as const) {
    map.addLayer({
      id: `columns-${id}`, type: 'fill-extrusion', source: 'columns', filter: ['==', get('part'), id],
      paint: {
        'fill-extrusion-color': get('color'),
        'fill-extrusion-base': get('base'),
        'fill-extrusion-height': get('top'),
        'fill-extrusion-opacity': opacity,
      },
    });
  }
  map.addLayer({
    id: 'labels', type: 'symbol', source: 'labels', minzoom: 12,
    layout: { 'text-field': get('text'), 'text-size': 12, 'text-offset': [0, 1.4], 'text-anchor': 'top' },
    paint: { 'text-color': '#0f172a', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
  });
}

/** Vue de loin, les colonnes grandissent pour rester lisibles. */
const scaleAt = (zoom: number) => Math.min(8, Math.max(1, 2 ** Math.round(15 - zoom)));

function columns(bins: Bin[], predictions: Map<string, Prediction>, scale: number, selectedId?: string | null) {
  return bins.flatMap((bin) => {
    const center: LatLng = [bin.lat, bin.lng];
    const selected = bin.id === selectedId;
    const at = (percent: number) => (COLUMN_HEIGHT * scale * percent) / 100;
    const part = (name: string, radius: number, base: number, top: number, color: string) =>
      polygon(circle(center, radius * scale), { id: bin.id, part: name, base, top, color });
    const parts = [
      part('shell', COLUMN_RADIUS + (selected ? 6 : 1), 0, at(100), selected ? ROUTE_COLOR : '#64748b'),
      part('level', COLUMN_RADIUS, 0, Math.max(at(2), at(bin.fill)), STATUS_COLORS[bin.status]),
    ];
    const forecast = predictions.get(bin.id)?.fill24h ?? null;
    if (forecast !== null && forecast > bin.fill + 1) {
      parts.push(part('forecast', COLUMN_RADIUS, at(forecast - 2), at(forecast), FORECAST_COLOR));
    }
    return parts;
  });
}

/** Ville en 3D (Mapbox), chargee a la demande. */
export default function Map3D({
  bins, predictions, zones = NO_ZONES, routes = NO_ROUTES, trucks = NO_TRUCKS, buildings = true, selectedId, dark, onSelect, onSelectTruck,
}: Map3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<mapboxgl.Map | null>(null);
  const [scale, setScale] = useState(1);
  const [error, setError] = useState(false);
  const handlers = useRef({ onSelect, onSelectTruck });
  handlers.current = { onSelect, onSelectTruck };
  const initialBins = useRef(bins);
  const byBin = useMemo(() => new Map((predictions ?? []).map((p) => [p.binId, p])), [predictions]);

  useEffect(() => {
    let instance: mapboxgl.Map;
    try {
      instance = new mapboxgl.Map({
        accessToken: MAPBOX_TOKEN,
        container: containerRef.current!,
        style: dark ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/streets-v12',
        center: [10.6369, 35.8256],
        zoom: 14.5,
        pitch: 58,
        bearing: -20,
        antialias: true,
      });
    } catch {
      setError(true); // WebGL indisponible
      return;
    }
    let ready = false;
    instance.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'top-left');
    instance.on('error', () => !ready && setError(true)); // jeton refuse ou reseau coupe
    instance.on('load', () => {
      ready = true;
      setError(false);
      addLayers(instance);
      const bounds = new mapboxgl.LngLatBounds();
      initialBins.current.forEach((b) => bounds.extend([b.lng, b.lat]));
      if (!bounds.isEmpty()) instance.fitBounds(bounds, { padding: 90, maxZoom: 16, pitch: 58, bearing: -20, duration: 0 });
      setScale(scaleAt(instance.getZoom()));
      setMap(instance);
    });
    instance.on('zoomend', () => setScale(scaleAt(instance.getZoom())));
    for (const layer of ['columns-shell', 'columns-level']) {
      instance.on('click', layer, (e) => handlers.current.onSelect(String(e.features?.[0]?.properties?.id)));
      instance.on('mouseenter', layer, () => (instance.getCanvas().style.cursor = 'pointer'));
      instance.on('mouseleave', layer, () => (instance.getCanvas().style.cursor = ''));
    }
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(containerRef.current!);
    return () => {
      observer.disconnect();
      setMap(null);
      instance.remove();
    };
  }, [dark]);

  const setData = (id: string, features: GeoJSON.Feature[]): void => {
    map?.getSource<GeoJSONSource>(id)?.setData(collection(features));
  };

  useEffect(() => {
    setData('columns', columns(bins, byBin, scale, selectedId));
    setData('labels', bins.map((b) => ({
      type: 'Feature', properties: { text: `${b.id}\n${b.fill} %` }, geometry: { type: 'Point', coordinates: [b.lng, b.lat] },
    })));
  }, [map, bins, byBin, scale, selectedId]);

  useEffect(() => setData('zones', zones.map((z) => polygon(z.outline, { name: z.name }))), [map, zones]);

  useEffect(
    () => setData('routes', routes.map((r) => ({
      type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: r.path.map(lngLat) },
    }))),
    [map, routes]
  );

  useEffect(() => {
    if (map?.getLayer('buildings')) map.setLayoutProperty('buildings', 'visibility', buildings ? 'visible' : 'none');
  }, [map, buildings]);

  // Camions et incendies : peu nombreux, donc en HTML (cliquables et accessibles au clavier).
  useEffect(() => {
    if (!map) return;
    const marker = (className: string, text: string, title: string, at: LatLng, onClick: () => void) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = className;
      el.textContent = text;
      el.title = title;
      el.setAttribute('aria-label', title);
      el.onclick = (e) => {
        e.stopPropagation();
        onClick();
      };
      return new mapboxgl.Marker({ element: el, anchor: 'bottom' }).setLngLat(lngLat(at)).addTo(map);
    };
    const markers = [
      ...trucks.map((t) => marker('truck-marker', '🚛', `Camion ${t.code}, ${t.driverName}`, t.position, () => handlers.current.onSelectTruck?.(t.code))),
      ...bins.filter((b) => b.status === 'FIRE').map((b) => {
        const m = marker('bin-marker', '🔥', `Incendie : ${b.id}, ${b.address}`, [b.lat, b.lng], () => handlers.current.onSelect(b.id));
        m.getElement().dataset.status = 'FIRE';
        return m;
      }),
    ];
    return () => markers.forEach((m) => m.remove());
  }, [map, trucks, bins]);

  useEffect(() => {
    const bin = bins.find((b) => b.id === selectedId);
    if (map && bin) map.easeTo({ center: [bin.lng, bin.lat], zoom: Math.max(map.getZoom(), 15.5), duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectedId]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} role="region" aria-label="Carte 3D des bacs" className="w-full h-full" />
      {error && (
        <p role="alert" className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm bg-surface-container-low">
          La vue 3D n’a pas pu se charger (réseau, jeton Mapbox ou carte graphique). La vue 2D reste disponible.
        </p>
      )}
    </div>
  );
}
