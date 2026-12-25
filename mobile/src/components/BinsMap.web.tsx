import { useEffect, useRef, useState } from 'react';
import { mapHtml, type BinsMapProps } from './mapHtml';

type MapWindow = Window & { setData?: (bins: BinsMapProps['bins'], position: BinsMapProps['position']) => void };

/** react-native-webview n'existe pas sur le web : on utilise une iframe. */
export default function BinsMap({ bins, position }: BinsMapProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (loaded) (ref.current?.contentWindow as MapWindow | null)?.setData?.(bins, position);
  }, [bins, position, loaded]);
  return (
    <iframe
      ref={ref}
      title="Carte des bacs"
      srcDoc={mapHtml}
      onLoad={() => setLoaded(true)}
      style={{ border: 0, width: '100%', height: '100%' }}
    />
  );
}
