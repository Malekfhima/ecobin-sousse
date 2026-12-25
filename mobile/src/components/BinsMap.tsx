import { useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import { mapHtml, type BinsMapProps } from './mapHtml';

const source = { html: mapHtml, baseUrl: 'https://localhost' };

export default function BinsMap({ bins, position }: BinsMapProps) {
  const ref = useRef<WebView<object>>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (loaded) ref.current?.injectJavaScript(`setData(${JSON.stringify(bins)}, ${JSON.stringify(position)}); true;`);
  }, [bins, position, loaded]);
  return (
    <WebView
      ref={ref}
      source={source}
      originWhitelist={['*']}
      onLoadEnd={() => setLoaded(true)}
      style={{ flex: 1 }}
    />
  );
}
