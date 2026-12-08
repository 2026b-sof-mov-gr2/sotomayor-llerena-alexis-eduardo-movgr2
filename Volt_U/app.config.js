module.exports = ({ config }) => {
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY;
  return {
    ...config,
    extra: { ...config.extra, hasNativeMap: Boolean(mapsKey) },
    plugins: [
      ...config.plugins,
      ...(mapsKey
        ? [['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]]
        : []),
    ],
  };
};
