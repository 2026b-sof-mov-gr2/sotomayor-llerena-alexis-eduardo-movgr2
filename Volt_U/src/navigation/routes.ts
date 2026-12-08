import type { CampusCoordinate } from '../data/aulas';
import { useNavigation } from '@react-navigation/native';
import {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
export type Routes = {
  Home: undefined;
  Map: { id?: string };
  Point: { id: string; portId?: string };
  Edit: { id?: string; coordinates?: CampusCoordinate };
  Ports: { id?: string };
  PortForm: { id: string };
  Report: { id: string; portId?: string };
  Issue: { id: string };
  Scan: undefined;
  Label: { id: string; portId?: string };
  Rest: undefined;
  Secrets: undefined;
  Audit: undefined;
};
export type Screen<K extends keyof Routes> = NativeStackScreenProps<Routes, K>;
export const useNav = () => useNavigation<NativeStackNavigationProp<Routes>>();
