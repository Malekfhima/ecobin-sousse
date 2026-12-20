import { WebView } from 'react-native-webview';
import { StyleSheet, View, Text } from 'react-native';

const TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link href="https://api.mapbox.com/mapbox-gl-js/v3.5.1/mapbox-gl.css" rel="stylesheet" />
<script src="https://api.mapbox.com/mapbox-gl-js/v3.5.1/mapbox-gl.js"></script>
<style>body{margin:0}#map{width:100vw;height:100vh}</style>
</head>
<body>
<div id="map"></div>
<script>
  const token = "${TOKEN || ''}";
  if (!token) {
    document.body.innerHTML = '<div style="padding:24px;color:#475569;font-family:sans-serif">Definissez EXPO_PUBLIC_MAPBOX_TOKEN pour la carte 3D.</div>';
  } else {
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({ container:'map', style:'mapbox://styles/mapbox/streets-v12', center:[10.63699,35.82539], zoom:14, pitch:60, bearing:-20, antialias:true });
    map.on('load', () => {
      map.addSource('dem', { type:'raster-dem', url:'mapbox://mapbox.mapbox-terrain-dem-v1', tileSize:512, maxzoom:14 });
      map.setTerrain({ source:'dem', exaggeration:1.5 });
      map.addLayer({ id:'3d-b', source:'composite', 'source-layer':'building', filter:['==','extrude','true'], type:'fill-extrusion', minzoom:13, paint:{ 'fill-extrusion-color':'#aaa','fill-extrusion-height':['get','height'],'fill-extrusion-base':['get','min_height'],'fill-extrusion-opacity':0.7 } });
    });
  }
</script>
</body>
</html>
`;

export default function Map3DWebView() {
  if (!TOKEN) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.text}>Définissez EXPO_PUBLIC_MAPBOX_TOKEN pour la carte 3D.</Text>
      </View>
    );
  }
  return <WebView source={{ html }} style={styles.webview} />;
}

const styles = StyleSheet.create({
  webview: { flex: 1 },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { color: '#475569', textAlign: 'center' },
});