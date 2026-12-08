const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // LokiJS persists through AsyncStorage in this app.
  if (
    moduleName === 'fs' &&
    context.originModulePath.includes('/node_modules/lokijs/')
  )
    return { type: 'empty' };
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
