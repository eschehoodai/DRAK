import { Screen } from './types';

export const BASE_URL = 'https://drakzittau.de';
export const OG_IMAGE_URL = `${BASE_URL}/og-drachen-taverne-zittau.jpg`;

/** URL-Pfad je Ansicht. Muss mit public/sitemap.xml und scripts/prerender.mjs übereinstimmen. */
export const SCREEN_PATHS: Record<Screen, string> = {
  [Screen.HOME]: '/',
  [Screen.MENU]: '/speisekarte',
  [Screen.GALLERY]: '/galerie',
  [Screen.RESERVE]: '/reservierung',
  [Screen.JOBS]: '/jobs',
  [Screen.IMPRESSUM]: '/impressum',
  [Screen.DATENSCHUTZ]: '/datenschutz',
  [Screen.NOT_FOUND]: '/404',
};

export interface RouteMeta {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogType: 'website';
  canonical: string;
  robots: string;
  breadcrumbLabel: string;
  navLabel: string;
  navTooltip: string;
}

/**
 * Zentrale Single Source of Truth für Titel, Meta-Description, Canonical,
 * Robots-Direktive und OpenGraph je Ansicht (SEO + GEO).
 */
export const SCREEN_META: Record<Screen, RouteMeta> = {
  [Screen.HOME]: {
    title: 'Drachen Taverne Zittau – Mittelalter-Restaurant & Taverne',
    description:
      'Mittelalter-Restaurant Drachen Taverne in Zittau (Innere Weberstraße 11): Deftige Oberlausitzer Küche, süffiger Met und historisches Gewölbe. Jetzt Tisch reservieren!',
    ogTitle: 'Drachen Taverne Zittau – Mittelalter-Restaurant & Taverne',
    ogDescription:
      'Deftige Oberlausitzer Speisen, Met und authentische Restaurant-Atmosphäre im historischen Gewölbe von Zittau. Jetzt Tisch reservieren!',
    ogType: 'website',
    canonical: `${BASE_URL}/`,
    robots: 'index, follow',
    breadcrumbLabel: 'Startseite',
    navLabel: 'Startseite',
    navTooltip: 'Startseite – Mittelalter-Restaurant Drachen Taverne Zittau',
  },
  [Screen.MENU]: {
    title: 'Speisekarte – Mittelalter-Restaurant Drachen Taverne Zittau',
    description:
      'Speisekarte des Restaurants Drachen Taverne Zittau: Herzhafte Braten, Oberlausitzer Pfannen, vegetarische Gerichte, Kinderteller, Met & Biere mit Preisen.',
    ogTitle: 'Speisekarte & Wochenangebote – Restaurant Drachen Taverne Zittau',
    ogDescription:
      'Entdecke die aktuelle Speisekarte unseres Mittelalter-Restaurants in Zittau: Deftige Hauptgänge, Vorspeisen, Met, Biere und aktuelle Wochenangebote.',
    ogType: 'website',
    canonical: `${BASE_URL}/speisekarte`,
    robots: 'index, follow',
    breadcrumbLabel: 'Speisekarte',
    navLabel: 'Speisen & Trank',
    navTooltip: 'Speisekarte – Deftige Speisen, Met und Getränke im Restaurant Zittau',
  },
  [Screen.RESERVE]: {
    title: 'Tisch reservieren – Restaurant Drachen Taverne Zittau',
    description:
      'Tisch online reservieren im Mittelalter-Restaurant Drachen Taverne Zittau: Wählt Euren Wunschtermin für das historische Kreuzgewölbe oder den Biergarten.',
    ogTitle: 'Tisch online reservieren – Restaurant Drachen Taverne Zittau',
    ogDescription:
      'Reserviert Euren Tisch im Restaurant Drachen Taverne Zittau bequem online für das historische Gewölbe oder den Biergarten.',
    ogType: 'website',
    canonical: `${BASE_URL}/reservierung`,
    robots: 'index, follow',
    breadcrumbLabel: 'Tisch reservieren',
    navLabel: 'Reservierung',
    navTooltip: 'Tisch reservieren – Restaurant Drachen Taverne Zittau online buchen',
  },
  [Screen.GALLERY]: {
    title: 'Bildergalerie & Speisen – Drachen Taverne Zittau',
    description:
      'Bildergalerie der Drachen Taverne Zittau: Historisches Gewölbe, Ritterrüstung, Sächsisches Feuerfleisch, Steaks, Rustikalplatte & gesellige Festtafeln.',
    ogTitle: 'Bildergalerie & Speisen – Restaurant Drachen Taverne Zittau',
    ogDescription:
      'Eindrücke aus der Drachen Taverne Zittau: Gewölbe & Ritterrüstung, deftige Steaks, Feuerfleisch, Rustikalplatte und herzliche Gastfreundschaft.',
    ogType: 'website',
    canonical: `${BASE_URL}/galerie`,
    robots: 'index, follow',
    breadcrumbLabel: 'Galerie',
    navLabel: 'Galerie',
    navTooltip: 'Galerie – Fotos von Gewölbe, Speisen und Festtafeln in Zittau',
  },
  [Screen.JOBS]: {
    title: 'Jobs & Karriere im Restaurant Drachen Taverne Zittau',
    description:
      'Jobs im Restaurant Drachen Taverne Zittau: Wir suchen einen Koch / eine Köchin (m/w/d) in Teilzeit ab 25 Std./Woche sowie Servicekräfte. Jetzt kurz bewerben!',
    ogTitle: 'Jobs & Tavernen-Zunft – Restaurant Drachen Taverne Zittau',
    ogDescription:
      'Koch / Köchin (m/w/d) in Teilzeit ab 25 Std./Woche sowie Servicekräfte gesucht! Werde Teil unseres Restaurants in Zittau.',
    ogType: 'website',
    canonical: `${BASE_URL}/jobs`,
    robots: 'index, follow',
    breadcrumbLabel: 'Jobs & Karriere',
    navLabel: 'Zunft (Jobs)',
    navTooltip: 'Jobs & Karriere – Werde Teil des Restaurants Drachen Taverne Zittau',
  },
  [Screen.IMPRESSUM]: {
    title: 'Impressum & Kontakt | Restaurant Drachen Taverne Zittau',
    description:
      'Impressum und Anbieterkennzeichnung des Restaurants Drachen Taverne Zittau (DLR Gastro Event UG): Anschrift Innere Weberstraße 11, Telefon und Handelsregister.',
    ogTitle: 'Impressum – Restaurant Drachen Taverne Zittau',
    ogDescription:
      'Impressum und Anbieterkennzeichnung der Drachen Taverne Zittau (DLR Gastro Event UG) gemäß § 5 TMG.',
    ogType: 'website',
    canonical: `${BASE_URL}/impressum`,
    robots: 'index, follow',
    breadcrumbLabel: 'Impressum',
    navLabel: 'Impressum',
    navTooltip: 'Impressum & Anbieterkennzeichnung – Drachen Taverne Zittau',
  },
  [Screen.DATENSCHUTZ]: {
    title: 'Datenschutzerklärung & DSGVO | Drachen Taverne Zittau',
    description:
      'Datenschutzerklärung des Restaurants Drachen Taverne Zittau: Informationen zur DSGVO-konformen Verarbeitung personenbezogener Daten bei Reservierung und Website-Nutzung.',
    ogTitle: 'Datenschutzerklärung – Drachen Taverne Zittau',
    ogDescription:
      'Datenschutzerklärung der Drachen Taverne Zittau nach Vorgaben der DSGVO.',
    ogType: 'website',
    canonical: `${BASE_URL}/datenschutz`,
    robots: 'index, follow',
    breadcrumbLabel: 'Datenschutz',
    navLabel: 'Datenschutz',
    navTooltip: 'Datenschutzerklärung & Datenschutzinformationen nach DSGVO',
  },
  [Screen.NOT_FOUND]: {
    title: 'Seite nicht gefunden (404) | Drachen Taverne Zittau',
    description:
      'Die gesuchte Seite des Restaurants Drachen Taverne Zittau wurde nicht gefunden. Kehre hier zurück zur Startseite, Speisekarte oder Tischreservierung.',
    ogTitle: '404 - Seite nicht gefunden – Drachen Taverne Zittau',
    ogDescription: 'Diese Seite existiert nicht. Zurück zum Restaurant Drachen Taverne Zittau.',
    ogType: 'website',
    canonical: `${BASE_URL}/404`,
    robots: 'noindex, follow',
    breadcrumbLabel: 'Seite nicht gefunden',
    navLabel: '404',
    navTooltip: 'Seite nicht gefunden – Zurück zur Drachen Taverne Zittau',
  },
};

export function screenFromPath(pathname: string): Screen {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(SCREEN_PATHS) as [Screen, string][]).find(
    ([, path]) => path === clean,
  );
  return match ? match[0] : Screen.NOT_FOUND;
}
