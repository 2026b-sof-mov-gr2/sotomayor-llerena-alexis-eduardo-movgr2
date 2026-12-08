import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
export const nativeMapAvailable =
  Platform.OS === 'ios' ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Boolean(Constants.expoConfig?.extra?.hasNativeMap);
