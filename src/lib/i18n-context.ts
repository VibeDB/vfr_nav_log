import { createContext, useContext } from 'react';
import { fr, type Messages } from './i18n';

export const I18nContext = createContext<Messages>(fr);

export function useMessages(): Messages {
  return useContext(I18nContext);
}
