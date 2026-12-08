import { createContext, useContext } from 'react';
import { Inventory, Role, Source } from './aulas';
export type Mutation = (data: Inventory, at: string) => Inventory;
export type Session = {
  data: Inventory;
  role: Role;
  source: Source;
  changeRole: (role: Role) => void;
  changeSource: (source: Source) => void;
  commit: (note: string, change: Mutation) => Promise<boolean>;
};
export const Context = createContext<Session | null>(null);
export function useSession() {
  const value = useContext(Context);
  if (!value) throw Error('Sesión no disponible');
  return value;
}
