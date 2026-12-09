import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { SCREEN_META, SCREEN_PATHS, screenFromPath } from './routes';
import { generateStructuredData } from './seo/schema';
import { SpeisekarteData, WochenangebotItem } from './types';

export const PRERENDER_ROUTES: string[] = Object.values(SCREEN_PATHS);

export interface ServerRenderData {
  menuData?: SpeisekarteData;
  angebote?: WochenangebotItem[];
}

export function renderRoute(url: string, data: ServerRenderData = {}) {
  const screen = screenFromPath(url);
  const meta = SCREEN_META[screen];

  const html = renderToString(
    <StrictMode>
      <App
        initialPath={url}
        initialMenuData={data.menuData}
        initialAngebote={data.angebote}
      />
    </StrictMode>,
  );

  const structuredData = generateStructuredData(screen, {
    menuData: data.menuData,
  });

  return {
    screen,
    html,
    meta,
    jsonLd: JSON.stringify(structuredData, null, 2),
  };
}
