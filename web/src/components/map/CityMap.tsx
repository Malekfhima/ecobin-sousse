import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { TruckPosition, Zone } from '../../lib/geo';
import type { Bin, CollectionRoute, LatLng } from '../../types';
import { ROUTE_COLOR, ZONE_COLOR } from './colors';

export const SOUSSE: LatLng = [35.8256, 10.6369];

interface CityMapProps {
  bins: Bin[];
  selectedId?: string | null;
  onSelect?: (binId: string) => void;
  /** Trace de la tournee ; le premier point est le depot. */
  path?: LatLng[];
  /** Numero d'ordre affiche a la place du taux de remplissage. */
  order?: Map<string, number>;
  collected?: Set<string>;
  /** Couches du jumeau numerique. */
  zones?: Zone[];
  routes?: CollectionRoute[];
  trucks?: TruckPosition[];
  onSelectTruck?: (code: string) => void;
  /** Point choisi par clic (formulaire d'ajout de bac). */
  picked?: LatLng;
  onPick?: (point: LatLng) => void;
  label: string;
  className?: string;
}

function icon(content: string | number, data: Record<string, string>) {
  const el = document.createElement('div');
  el.className = 'bin-marker';
  el.textContent = String(content);
  Object.assign(el.dataset, data);
  return L.divIcon({ html: el, className: '', iconSize: [34, 34] });
}

/** Carte OpenStreetMap (sans cle d'API). */
export function CityMap({ bins, selectedId, onSelect, path, order, collected, zones, routes, trucks, onSelectTruck, picked, onPick, label, className = '' }: CityMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef('');
  const handlers = useRef({ onSelect, onPick, onSelectTruck });
  handlers.current = { onSelect, onPick, onSelectTruck };

  useEffect(() => {
    const map = L.map(containerRef.current!, { center: SOUSSE, zoom: 14 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e) => handlers.current.onPick?.([e.latlng.lat, e.latlng.lng]));
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(containerRef.current!);
    return () => {
      observer.disconnect();
      map.remove();
      fittedRef.current = '';
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current!;
    layer.clearLayers();
    for (const zone of zones ?? []) {
      L.polygon(zone.outline, { color: ZONE_COLOR, weight: 2, dashArray: '6 6', fillOpacity: 0.08, interactive: false })
        .bindTooltip(zone.name, { permanent: true, direction: 'top', offset: [0, -16], className: 'zone-label' })
        .addTo(layer);
    }
    for (const route of routes ?? []) L.polyline(route.path, { color: ROUTE_COLOR, weight: 5, opacity: 0.9, interactive: false }).addTo(layer);
    if (path?.length) {
      L.polyline(path, { color: ROUTE_COLOR, weight: 5, opacity: 0.9, dashArray: '10 6', className: 'route-flow-line' }).addTo(layer);
      L.marker(path[0], { icon: icon('D', { kind: 'depot' }), title: 'Dépôt', keyboard: false }).addTo(layer);
    }
    for (const bin of bins) {
      const done = collected?.has(bin.id) ?? false;
      const content = done ? '✓' : bin.status === 'FIRE' && !order ? '🔥' : (order?.get(bin.id) ?? bin.fill);
      const name = `${bin.id} · ${bin.address} (${bin.fill} %)`;
      L.marker([bin.lat, bin.lng], {
        icon: icon(content, { status: bin.status, selected: String(bin.id === selectedId), done: String(done) }),
        title: name,
        alt: name,
        zIndexOffset: bin.id === selectedId || bin.status === 'FIRE' ? 1000 : 0,
      })
        .on('click', () => handlers.current.onSelect?.(bin.id))
        .addTo(layer);
    }
    for (const truck of trucks ?? []) {
      const title = `Camion ${truck.code}, ${truck.driverName}`;
      const el = document.createElement('div');
      el.className = 'truck-marker';
      el.textContent = '🚛';
      L.marker(truck.position, { icon: L.divIcon({ html: el, className: '', iconSize: [38, 38], iconAnchor: [19, 52] }), title, alt: title, zIndexOffset: 2000 })
        .on('click', () => handlers.current.onSelectTruck?.(truck.code))
        .addTo(layer);
    }
    if (picked) L.marker(picked, { icon: icon('＋', { kind: 'depot' }), keyboard: false }).addTo(layer);
  }, [bins, selectedId, path, order, collected, zones, routes, trucks, picked]);

  // Recadre seulement quand l'ensemble affiche change, pas a chaque mesure recue.
  useEffect(() => {
    const points: LatLng[] = [...bins.map((b): LatLng => [b.lat, b.lng]), ...(path ?? [])];
    const key = JSON.stringify(points);
    if (!points.length || key === fittedRef.current) return;
    fittedRef.current = key;
    mapRef.current!.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 16, animate: false });
  }, [bins, path]);

  // Montre le bac choisi dans une liste s'il est hors du cadre.
  useEffect(() => {
    const bin = bins.find((b) => b.id === selectedId);
    if (bin && !mapRef.current!.getBounds().contains([bin.lat, bin.lng])) mapRef.current!.panTo([bin.lat, bin.lng]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return <div ref={containerRef} role="region" aria-label={label} className={`isolate w-full h-full ${className}`} />;
}
