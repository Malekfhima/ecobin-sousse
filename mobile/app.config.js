const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
 * Complete app.json. Une application Android installee refuse les adresses http:// : on ne les autorise que
 * si le serveur n'est pas en https (essais sur le Wi-Fi local), jamais pour une version publiee en https.
 */
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_API_URL?.startsWith('https://')) return config;

  return withAndroidManifest(config, (c) => {
    AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults).$['android:usesCleartextTraffic'] = 'true';
    return c;
  });
};
