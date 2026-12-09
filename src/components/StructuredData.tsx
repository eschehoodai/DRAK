import { useEffect } from 'react';
import { Screen, SpeisekarteData } from '../types';
import { generateStructuredData } from '../seo/schema';

interface StructuredDataProps {
  currentScreen: Screen;
  menuData?: SpeisekarteData;
}

export default function StructuredData({ currentScreen, menuData }: StructuredDataProps) {
  useEffect(() => {
    const scriptId = 'structured-data-ldjson';
    let scriptTag = document.getElementById(scriptId) as HTMLScriptElement | null;

    const schemaData = generateStructuredData(currentScreen, { menuData });
    const jsonString = JSON.stringify(schemaData, null, 2);

    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = scriptId;
      scriptTag.type = 'application/ld+json';
      scriptTag.text = jsonString;
      document.head.appendChild(scriptTag);
    } else {
      scriptTag.text = jsonString;
    }
  }, [currentScreen, menuData]);

  return null;
}
