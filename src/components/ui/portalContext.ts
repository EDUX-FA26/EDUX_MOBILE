import { createContext, useContext } from 'react';

export const PortalChromeContext = createContext(false);

export function usePortalChrome() {
  return useContext(PortalChromeContext);
}
