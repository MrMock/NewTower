/**
 * Zamknięcie okna.
 *
 * Przeglądarka zwykle nie pozwoli skryptowi zamknąć karty. Wtedy gracz widzi prośbę,
 * żeby zamknąć ją sam. Wersja .exe podmienia to jedną linijką, zanim gra wystartuje:
 *
 * window.newtower = { quit() { ...zamknięcie okna Tauri albo Electron... } }
 */
export function requestQuit(): boolean {
  const quit = window.newtower?.quit;
  if (quit) {
    quit();
    return true;
  }
  window.close();
  return false;
}

declare global {
  interface Window {
    newtower?: {
      quit?: () => void;
    };
  }
}
