import type { Bin } from '@/types';
import type { Position } from '@/lib/location';

const TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

/**
 * Page de carte partagee par la WebView (telephone) et l'iframe (web).
 * Mapbox 3D si un jeton est defini, sinon Leaflet + OpenStreetMap, sans compte.
 * La page expose `setData(bins, position)` pour changer les marqueurs sans recharger.
 */
export const mapHtml = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
${TOKEN
    ? `<link href="https://api.mapbox.com/mapbox-gl-js/v3.5.1/mapbox-gl.css" rel="stylesheet" />
<script src="https://api.mapbox.com/mapbox-gl-js/v3.5.1/mapbox-gl.js"></script>`
    : `<link href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" rel="stylesheet" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>`}
<style>
html,body,#map{margin:0;height:100%;font-family:system-ui,sans-serif}
.pin{width:30px;height:30px;box-sizing:border-box;border-radius:50%;border:2px solid #fff;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.4)}
.OK{background:#15803d}.WARNING{background:#eab308;color:#0f172a}.CRITICAL,.FIRE{background:#dc2626}
.me{width:16px;height:16px;box-sizing:border-box;border-radius:50%;background:#0284c7;border:3px solid #fff;box-shadow:0 0 0 2px #0284c7}
#off{padding:24px;color:#475569}
</style></head><body><div id="map"></div><script>
var TOKEN = ${JSON.stringify(TOKEN)}, CENTER = [35.8256, 10.6411], map, markers = [], fitted = false, pending = null;
function el(cls, text) { var e = document.createElement('div'); e.className = cls; e.textContent = text || ''; return e; }
function popup(bin) {
  var e = el(''), t = document.createElement('b'); t.textContent = bin.address;
  e.appendChild(t); e.appendChild(el('', bin.id + ' : ' + Math.round(bin.fill_pct) + ' % rempli')); return e;
}
function add(lat, lng, node, content) {
  if (TOKEN) {
    var m = new mapboxgl.Marker({ element: node }).setLngLat([lng, lat]);
    if (content) m.setPopup(new mapboxgl.Popup({ offset: 18 }).setDOMContent(content));
    markers.push(m.addTo(map));
  } else {
    var size = content ? 30 : 16;
    var l = L.marker([lat, lng], { icon: L.divIcon({ html: node, className: '', iconSize: [size, size] }) }).addTo(map);
    if (content) l.bindPopup(content);
    markers.push(l);
  }
}
window.setData = function (bins, me) {
  if (!map) { pending = [bins, me]; return; }
  markers.forEach(function (m) { m.remove(); }); markers = [];
  bins.forEach(function (b) { add(b.lat, b.lng, el('pin ' + b.status, b.status === 'FIRE' ? '🔥' : Math.round(b.fill_pct)), popup(b)); });
  if (me) add(me.lat, me.lng, el('me'));
  if (fitted || !bins.length) return;
  fitted = true;
  var lats = bins.map(function (b) { return b.lat; }), lngs = bins.map(function (b) { return b.lng; });
  var s = Math.min.apply(null, lats), n = Math.max.apply(null, lats), w = Math.min.apply(null, lngs), e = Math.max.apply(null, lngs);
  if (TOKEN) map.fitBounds([[w, s], [e, n]], { padding: 40, maxZoom: 15, duration: 0, pitch: 45 });
  else map.fitBounds([[s, w], [n, e]], { padding: [30, 30], maxZoom: 15 });
};
try {
  if (TOKEN) {
    mapboxgl.accessToken = TOKEN;
    map = new mapboxgl.Map({ container: 'map', style: 'mapbox://styles/mapbox/standard', center: [CENTER[1], CENTER[0]], zoom: 13, pitch: 45 });
  } else {
    map = L.map('map').setView(CENTER, 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
  }
  if (pending) window.setData(pending[0], pending[1]);
} catch (e) {
  document.body.innerHTML = '<div id="off">Carte indisponible. Vérifiez votre connexion.</div>';
}
</script></body></html>`;

export interface BinsMapProps {
  bins: Bin[];
  position: Position | null;
}
