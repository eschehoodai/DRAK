import { MenuItem, Screen, SpeisekarteData } from '../types';
import { BASE_URL, OG_IMAGE_URL, SCREEN_META, SCREEN_PATHS } from '../routes';
import { SPECIAL_OPENING_HOURS } from '../utils/openingHours';
import { GOOGLE_BUSINESS_URL, HOME_FAQ_ITEMS, parseTavernPriceToEur } from './faqData';
import { GALLERY_IMAGES } from '../data/galleryData';

export { BASE_URL };

export interface SiteNavItem {
  name: string;
  url: string;
  description: string;
}

export const MAIN_NAVIGATION_ITEMS: SiteNavItem[] = [
  {
    name: 'Startseite',
    url: `${BASE_URL}/`,
    description: 'Startseite des Mittelalter-Restaurants Drachen Taverne Zittau.',
  },
  {
    name: 'Speisekarte',
    url: `${BASE_URL}/speisekarte`,
    description: 'Speisekarte mit deftigen Gerichten, Braten, Pfannen, Met und Bieren in Zittau.',
  },
  {
    name: 'Tisch reservieren',
    url: `${BASE_URL}/reservierung`,
    description: 'Online-Tischreservierung für das historische Gewölbe oder den Biergarten.',
  },
  {
    name: 'Galerie',
    url: `${BASE_URL}/galerie`,
    description: 'Fotogalerie und Impressionen aus dem historischen Gewölbe der Drachen Taverne.',
  },
  {
    name: 'Zunft (Jobs)',
    url: `${BASE_URL}/jobs`,
    description: 'Offene Stellen im Restaurant Drachen Taverne Zittau: Küche und Service.',
  },
  {
    name: 'Impressum',
    url: `${BASE_URL}/impressum`,
    description: 'Rechtliche Anbieterkennzeichnung, Anschrift und Kontakt der Drachen Taverne.',
  },
  {
    name: 'Datenschutz',
    url: `${BASE_URL}/datenschutz`,
    description: 'Datenschutzerklärung und Hinweise zur DSGVO-konformen Datenverarbeitung.',
  },
];

const MENU_SECTION_DEFINITIONS: Array<{ key: keyof SpeisekarteData; name: string; description: string }> = [
  { key: 'vorspeisenWarm', name: 'Warme Vorspeisen (Gustatio)', description: 'Kräftige Suppen und warme Vorspeisen.' },
  { key: 'vorspeisenKalt', name: 'Kalte Vorspeisen (Gustatio)', description: 'Rustikale Platten und kalte Vorspeisen.' },
  { key: 'hauptErwachsene', name: 'Hauptspeisen für Erwachsene', description: 'Deftige Fleisch-, Pfannen- und vegetarische Gerichte.' },
  { key: 'hauptKinder', name: 'Kindergerichte (Prinzessinnen & Knaben)', description: 'Portionen für kleine Gäste.' },
  { key: 'nachspeisen', name: 'Nachspeisen', description: 'Süße Tavernendesserts.' },
  { key: 'saefte', name: 'Fruchtsäfte (Agrest & Verjus)', description: 'Alkoholfreie Fruchtsäfte.' },
  { key: 'wasser', name: 'Quellwasser (Aqua)', description: 'Still, Medium und Spritzig.' },
  { key: 'zuckerwasserFass', name: 'Limonaden vom Fass', description: 'Erfrischungsgetränke vom Fass.' },
  { key: 'zuckerwasserFlasche', name: 'Limonaden aus der Flasche', description: 'Erfrischungsgetränke in der Flasche.' },
  { key: 'bitterzuckerwasser', name: 'Bittergetränke', description: 'Ginger Ale und Tonic Water.' },
  { key: 'heissGetraenke', name: 'Heiße Tränke (Absud & Kraut)', description: 'Tee, Kaffee und heiße Getränke.' },
  { key: 'likoere', name: 'Liköre & Geistiges (Aqua vitae)', description: 'Feine Liköre und Kräuterspezialitäten.' },
  { key: 'weine', name: 'Weine (Vinum)', description: 'Ausgewählte deutsche und regionale Weine.' },
  { key: 'met', name: 'Met (Trunk der Asen)', description: 'Traditioneller Honigwein in verschiedenen Sorten.' },
  { key: 'biere', name: 'Biere (Cervisia)', description: 'Frisch gezapfte und regionale Biere.' },
  { key: 'spezialitaeten', name: 'Spirituosen-Spezialitäten', description: 'Gin, Whisky, Rum und edle Brände.' },
  { key: 'cocktails', name: 'Cocktails (Hexens Gebräu)', description: 'Hausgemachte Tavernencocktails.' },
];

function buildMenuItemOffer(item: MenuItem) {
  if (item.price) {
    const eur = parseTavernPriceToEur(item.price);
    if (eur) {
      return {
        '@type': 'Offer',
        price: eur,
        priceCurrency: 'EUR',
        availability: 'https://schema.org/InStock',
      };
    }
  }

  if (item.variants && item.variants.length > 0) {
    const eurPrices = item.variants
      .map((v) => parseTavernPriceToEur(v.price))
      .filter((p): p is string => p !== null)
      .map((p) => Number(p));

    if (eurPrices.length === 1) {
      return {
        '@type': 'Offer',
        price: eurPrices[0].toFixed(2),
        priceCurrency: 'EUR',
        availability: 'https://schema.org/InStock',
      };
    }
    if (eurPrices.length > 1) {
      return {
        '@type': 'AggregateOffer',
        lowPrice: Math.min(...eurPrices).toFixed(2),
        highPrice: Math.max(...eurPrices).toFixed(2),
        offerCount: eurPrices.length,
        priceCurrency: 'EUR',
        availability: 'https://schema.org/InStock',
      };
    }
  }

  return undefined;
}

function buildMenuGraphNode(menuData: SpeisekarteData) {
  const sections = MENU_SECTION_DEFINITIONS.map((def) => {
    const items = menuData[def.key];
    if (!Array.isArray(items) || items.length === 0) return null;

    return {
      '@type': 'MenuSection',
      name: def.name,
      description: def.description,
      hasMenuItem: items.map((item) => {
        const offer = buildMenuItemOffer(item);
        const variantDesc =
          item.variants && item.variants.length > 0
            ? `Größen: ${item.variants.map((v) => `${v.label} (${parseTavernPriceToEur(v.price)?.replace('.', ',') ?? v.price} €)`).join(', ')}`
            : undefined;
        const fullDesc = [item.description, variantDesc].filter(Boolean).join(' · ');

        return {
          '@type': 'MenuItem',
          name: item.name,
          ...(fullDesc ? { description: fullDesc } : {}),
          ...(offer ? { offers: offer } : {}),
        };
      }),
    };
  }).filter(Boolean);

  return {
    '@type': 'Menu',
    '@id': `${BASE_URL}/speisekarte#menu`,
    name: 'Speisekarte & Getränkekarte – Mittelalter-Restaurant Drachen Taverne Zittau',
    inLanguage: 'de-DE',
    url: `${BASE_URL}/speisekarte`,
    hasMenuSection: sections,
  };
}

function buildSpecialOpeningHours() {
  return Object.entries(SPECIAL_OPENING_HOURS).flatMap(([dateKey, dayHours]) => {
    if (!dayHours.isOpen) {
      return [
        {
          '@type': 'OpeningHoursSpecification',
          validFrom: dateKey,
          validThrough: dateKey,
          opens: '00:00',
          closes: '00:00',
        },
      ];
    }
    return dayHours.shifts.map((shift) => ({
      '@type': 'OpeningHoursSpecification',
      validFrom: dateKey,
      validThrough: dateKey,
      opens: shift.open,
      closes: shift.close,
    }));
  });
}

export interface StructuredDataOptions {
  menuData?: SpeisekarteData;
}

export function generateStructuredData(
  screen: Screen = Screen.HOME,
  options: StructuredDataOptions = {},
) {
  const specialHours = buildSpecialOpeningHours();
  const meta = SCREEN_META[screen];

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${BASE_URL}/#website`,
      url: `${BASE_URL}/`,
      name: 'Drachen Taverne',
      alternateName: [
        'Drachen Taverne Zittau',
        'Drachentaverne Zittau',
        'Drachen Taverne – Mittelalter-Restaurant Zittau',
        'Drak Zittau',
        'Drachenschenke Zittau',
      ],
      inLanguage: 'de-DE',
      description:
        'Mittelalter-Restaurant und Erlebnis-Taverne in Zittau mit deftigen Oberlausitzer Speisen, süffigem Met und historischem Kreuzgewölbe.',
    },
    {
      '@type': 'Restaurant',
      '@id': `${BASE_URL}/#restaurant`,
      name: 'Drachen Taverne',
      alternateName: [
        'Drachen Taverne Zittau',
        'Drachentaverne Zittau',
        'Mittelalter-Restaurant Drachen Taverne',
        'Drak Zittau',
        'Drachenschenke Zittau',
      ],
      description:
        'Mittelalter-Restaurant und Taverne in Zittau (Innere Weberstraße 11): Deftige Oberlausitzer und deutsche Küche, Met und authentische Tavernenatmosphäre im historischen Kreuzgewölbe sowie im Biergarten.',
      url: `${BASE_URL}/`,
      image: [OG_IMAGE_URL, `${BASE_URL}/android-chrome-512x512.png`],
      logo: `${BASE_URL}/android-chrome-512x512.png`,
      telephone: '+49 3583 9389365',
      email: 'drakzittau@dlr-gastro-event.de',
      servesCuisine: ['Deutsch', 'Oberlausitzer Küche', 'Mittelalterlich', 'Rustikal', 'Regional'],
      priceRange: '€€',
      currenciesAccepted: 'EUR',
      areaServed: ['Zittau', 'Oberlausitz', 'Landkreis Görlitz', 'Dreiländereck'],
      sameAs: [GOOGLE_BUSINESS_URL],
      hasMap: GOOGLE_BUSINESS_URL,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Innere Weberstraße 11',
        postalCode: '02763',
        addressLocality: 'Zittau',
        addressRegion: 'Sachsen',
        addressCountry: 'DE',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 50.8971,
        longitude: 14.8044,
      },
      amenityFeature: [
        {
          '@type': 'LocationFeatureSpecification',
          name: 'Historisches Kreuzgewölbe',
          value: true,
        },
        {
          '@type': 'LocationFeatureSpecification',
          name: 'Biergarten (Unter den alten Linden)',
          value: true,
        },
        {
          '@type': 'LocationFeatureSpecification',
          name: 'Familienfreundlich mit Kinderkarte',
          value: true,
        },
        {
          '@type': 'LocationFeatureSpecification',
          name: 'Gruppen- & Familienfeiern',
          value: true,
        },
      ],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: 'Sunday',
          opens: '11:00',
          closes: '14:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: 'Sunday',
          opens: '17:00',
          closes: '21:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '17:00',
          closes: '22:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: 'Saturday',
          opens: '11:00',
          closes: '14:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: 'Saturday',
          opens: '17:00',
          closes: '22:00',
        },
      ],
      ...(specialHours.length > 0 ? { specialOpeningHoursSpecification: specialHours } : {}),
      acceptsReservations: true,
      hasMenu: `${BASE_URL}/speisekarte`,
      menu: `${BASE_URL}/speisekarte`,
      potentialAction: {
        '@type': 'ReserveAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${BASE_URL}/reservierung`,
          actionPlatform: [
            'http://schema.org/DesktopWebPlatform',
            'http://schema.org/MobileWebPlatform',
          ],
        },
        result: {
          '@type': 'FoodEstablishmentReservation',
          name: 'Tischreservierung im Restaurant Drachen Taverne Zittau',
        },
      },
    },
    ...MAIN_NAVIGATION_ITEMS.map((item, index) => ({
      '@type': 'SiteNavigationElement',
      '@id': `${BASE_URL}/#nav-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      position: index + 1,
      name: item.name,
      url: item.url,
      description: item.description,
    })),
  ];

  // BreadcrumbList für alle indexierbaren Unterseiten
  if (screen !== Screen.HOME && screen !== Screen.NOT_FOUND) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${meta.canonical}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Startseite',
          item: `${BASE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: meta.breadcrumbLabel,
          item: meta.canonical,
        },
      ],
    });
  }

  // Startseite: FAQPage synchron zur sichtbaren FAQ-Sektion
  if (screen === Screen.HOME) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${BASE_URL}/#faq`,
      mainEntity: HOME_FAQ_ITEMS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  // Speisekarte: vollständiges Menu-Schema mit EUR-Preisen
  if (screen === Screen.MENU && options.menuData) {
    graph.push(buildMenuGraphNode(options.menuData));
  }

  // Jobs: JobPosting für aktive Koch/Köchin-Stelle
  if (screen === Screen.JOBS) {
    graph.push({
      '@type': 'JobPosting',
      '@id': `${BASE_URL}${SCREEN_PATHS[Screen.JOBS]}#koch-teilzeit`,
      title: 'Koch / Köchin (m/w/d) in Teilzeit (ab 25 Std./Woche)',
      description:
        'Für unser Mittelalter-Restaurant Drachen Taverne in Zittau suchen wir ab Januar tatkräftige Verstärkung am Herd in Teilzeit (ab 25 Stunden pro Woche). Geboten werden ein herzliches Team auf Augenhöhe, ehrliche regionale Küche und planbare Schichten im Herzen von Zittau.',
      datePosted: '2026-12-01',
      validThrough: '2027-06-30',
      employmentType: 'PART_TIME',
      workHours: 'Ab 25 Stunden pro Woche',
      directApply: true,
      hiringOrganization: {
        '@type': 'Organization',
        name: 'DLR Gastro Event UG (haftungsbeschränkt) – Drachen Taverne Zittau',
        sameAs: `${BASE_URL}/`,
        logo: `${BASE_URL}/android-chrome-512x512.png`,
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Innere Weberstraße 11',
          postalCode: '02763',
          addressLocality: 'Zittau',
          addressRegion: 'Sachsen',
          addressCountry: 'DE',
        },
      },
    });
  }

  // Galerie: ImageGallery-Metadaten inkl. aller 19 ImageObject-Einträge
  if (screen === Screen.GALLERY) {
    const galleryImagesSchema = GALLERY_IMAGES.map((img, index) => ({
      '@type': 'ImageObject',
      '@id': `${BASE_URL}${SCREEN_PATHS[Screen.GALLERY]}#image-${img.id}`,
      name: img.title,
      caption: img.caption,
      description: img.alt,
      contentUrl: img.src.startsWith('http') ? img.src : `${BASE_URL}${img.src}`,
      encodingFormat: 'image/webp',
      width: img.width,
      height: img.height,
      inLanguage: 'de-DE',
      representativeOfPage: index === 0,
    }));

    graph.push({
      '@type': 'ImageGallery',
      '@id': `${BASE_URL}${SCREEN_PATHS[Screen.GALLERY]}#gallery`,
      name: 'Bildergalerie – Mittelalter-Restaurant Drachen Taverne Zittau',
      description:
        'Fotogalerie mit Einblicken in das historische Kreuzgewölbe, Ritterrüstung, mittelalterliche Dekoration, Sächsisches Feuerfleisch, Steaks, Rustikalplatte und gesellige Festtafeln in Zittau.',
      url: `${BASE_URL}${SCREEN_PATHS[Screen.GALLERY]}`,
      about: { '@id': `${BASE_URL}/#restaurant` },
      numberOfItems: GALLERY_IMAGES.length,
      associatedMedia: galleryImagesSchema,
      image: galleryImagesSchema,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
