import { useEffect, useState } from 'react';
import type { LatLng } from '@/types';

/** Position GPS du chauffeur, ou null si elle est refusee ou indisponible. */
export function useGeolocation(): LatLng | null {
  const [position, setPosition] = useState<LatLng | null>(null);
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (p) => setPosition([p.coords.latitude, p.coords.longitude]),
      () => setPosition(null),
      { enableHighAccuracy: true, maximumAge: 10_000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);
  return position;
}
