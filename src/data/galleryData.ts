/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import eingangsbereichImg from '../assets/images/galerie/drachen-taverne-zittau-eingangsbereich-mittelalter.webp';
import holzschildImg from '../assets/images/galerie/drachen-taverne-zittau-holzschild-taverne.webp';
import historicaDekoImg from '../assets/images/galerie/drachen-taverne-zittau-historica-dekoration-gewoelbe.webp';
import ritterruestungImg from '../assets/images/galerie/drachen-taverne-zittau-mittelalter-ritterruestung-deko.webp';

import rustikalplatteGrillImg from '../assets/images/galerie/drachen-taverne-zittau-rustikalplatte-grillgenuss.webp';
import steakSchieferImg from '../assets/images/galerie/drachen-taverne-zittau-steak-schieferplatte-speckbohnen.webp';
import rustikalplatteTischdekoImg from '../assets/images/galerie/drachen-taverne-zittau-rustikalplatte-schiefer-tischdeko.webp';
import draksFeuerImg from '../assets/images/galerie/drachen-taverne-zittau-draks-feuer-saechsisches-feuerfleisch.webp';
import gulaschKnoedelBierImg from '../assets/images/galerie/drachen-taverne-zittau-gulasch-boehmische-knoedel-bier.webp';
import gulaschZwiebelringeImg from '../assets/images/galerie/drachen-taverne-zittau-schweinegulasch-zwiebelringe-knoedel.webp';
import poekelbratenImg from '../assets/images/galerie/drachen-taverne-zittau-poekelbraten-sauerkraut-knoedel.webp';
import zwiebelsteakSpiesseImg from '../assets/images/galerie/drachen-taverne-zittau-zwiebelsteak-honigfackel-spiess-steinkrug.webp';
import burgerKartoffeleckenImg from '../assets/images/galerie/drachen-taverne-zittau-hausgemachter-burger-kartoffelecken.webp';
import festtafelBurgerImg from '../assets/images/galerie/drachen-taverne-zittau-festtafel-burger-steinkrug-drakplatte.webp';
import festmahlRundeImg from '../assets/images/galerie/drachen-taverne-zittau-festmahl-gulasch-bbq-rippen-bier.webp';
import suesskartoffelPommesImg from '../assets/images/galerie/drachen-taverne-zittau-suesskartoffel-pommes-beilage.webp';

import gastraumGastfreundschaftImg from '../assets/images/galerie/drachen-taverne-zittau-gastraum-gastfreundschaft-historica.webp';
import froehlicheGaesteImg from '../assets/images/galerie/drachen-taverne-zittau-froehliche-gaeste-im-gastraum.webp';
import eroeffnungPlakatImg from '../assets/images/galerie/drachen-taverne-zittau-eroeffnung-plakat.webp';

export type GalleryCategoryId = 'ambiente' | 'speisen' | 'momente';

export interface GalleryCategory {
  id: GalleryCategoryId;
  label: string;
  heading: string;
  description: string;
  anchorId: string;
}

export interface GalleryImage {
  id: string;
  src: string;
  category: GalleryCategoryId;
  title: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  objectPosition?: string;
}

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  {
    id: 'ambiente',
    label: 'Gewölbe & Ambiente',
    heading: 'Gewölbe, Ambiente & Mittelalter-Dekoration',
    description:
      'Vom geschnitzten Holzschild über historische Relikte bis zur lebensgroßen Ritterrüstung — so empfängt Euch unsere Taverne in Zittau.',
    anchorId: 'galerie-ambiente',
  },
  {
    id: 'speisen',
    label: 'Speisen & Festtafeln',
    heading: 'Deftige Speisen & Ritterliche Festtafeln',
    description:
      'Ob Sächsisches Feuerfleisch, zarte Steaks auf Schiefer, Pökelbraten mit Knödeln oder unsere Rustikalplatte — ein Vorgeschmack auf unsere Tavernen-Küche.',
    anchorId: 'galerie-speisen',
  },
  {
    id: 'momente',
    label: 'Gastfreundschaft & Momente',
    heading: 'Gastfreundschaft & Besondere Momente',
    description:
      'Herzliche Gastgeber, fröhliche Runden an unseren Holzbänken und Erinnerungen an unsere Eröffnung in Zittau.',
    anchorId: 'galerie-momente',
  },
];

export const GALLERY_IMAGES: GalleryImage[] = [
  // Kategorie: Gewölbe & Ambiente (4 Bilder)
  {
    id: 'eingangsbereich',
    src: eingangsbereichImg,
    category: 'ambiente',
    title: 'Mittelalterlicher Eingangsbereich im Gewölbe',
    alt: 'Mittelalterlicher Eingangsbereich der Drachen Taverne in Zittau mit Holzwand, historischen Ketten und Historica-Pranger',
    caption:
      'Rustikales Holz, historische Relikte und mittelalterliches Flair empfangen Euch schon beim ersten Schritt in unsere Taverne.',
    width: 1100,
    height: 825,
    objectPosition: 'object-center',
  },
  {
    id: 'taverne-schild',
    src: holzschildImg,
    category: 'ambiente',
    title: 'Handgefertigtes Holzschild der Taverne',
    alt: 'Geflammtes Holzschild mit gotischer Inschrift Taverne über dem Gewölbedurchgang der Drachen Taverne Zittau',
    caption:
      'Unser handgefertigtes Holzschild in gotischer Schrift weist den Weg in den gemütlichen Gastraum.',
    width: 1100,
    height: 825,
    objectPosition: 'object-center',
  },
  {
    id: 'historica-dekoration',
    src: historicaDekoImg,
    category: 'ambiente',
    title: 'Historische Wanddekoration & Pranger',
    alt: 'Historische Dekoration im Kreuzgewölbe der Drachen Taverne Zittau mit Stierschädel, Wagenrad, Schwert und Historica-Pranger',
    caption:
      'Stierschädel, Wagenrad, Schwert und Original-Leihgaben der Historica schmücken unsere historischen Gewölbewände.',
    width: 765,
    height: 1020,
    objectPosition: 'object-[center_20%]',
  },
  {
    id: 'ritterruestung',
    src: ritterruestungImg,
    category: 'ambiente',
    title: 'Der eiserne Wächter – Mittelalterliche Ritterrüstung',
    alt: 'Lebensgroße mittelalterliche Ritterrüstung mit Topfhelm, Lanze und Schild vor Drachenbildern in der Drachen Taverne Zittau',
    caption:
      'Unser gepanzerter Wächter mit Lanze und Schild hütet den Eingang zu unseren Festtafeln im historischen Gewölbe.',
    width: 574,
    height: 1020,
    objectPosition: 'object-top',
  },

  // Kategorie: Speisen & Festtafeln (12 Bilder)
  {
    id: 'rustikalplatte-grill',
    src: rustikalplatteGrillImg,
    category: 'speisen',
    title: 'Rustikalplatte – Deftiger Grillgenuss auf Schiefer',
    alt: 'Große Rustikalplatte auf Schiefer mit Schwein, Hähnchen, Rindersteak, Würstchen, Maiskolben, Grillgemüse und Kartoffelecken in der Drachen Taverne Zittau',
    caption:
      'Saftiges vom Grill mit Maiskolben, krossen Kartoffelecken, Grillgemüse, Krautsalat und herzhaften Dips auf Schiefer serviert.',
    width: 1100,
    height: 825,
    objectPosition: 'object-center',
  },
  {
    id: 'steak-schieferplatte',
    src: steakSchieferImg,
    category: 'speisen',
    title: 'Saftige Steaks auf der Schieferplatte',
    alt: 'Zart gebratene Rindersteaks auf Schieferplatte mit Speckbohnen, Kräuterbutter, Ofenkartoffeln und dunkler Soße in der Drachen Taverne Zittau',
    caption:
      'Zart gebratene Steaks auf Rucola, begleitet von Speckbohnen-Bündeln, Kräuterbutter und kräftiger dunkler Soße.',
    width: 762,
    height: 1020,
    objectPosition: 'object-center',
  },
  {
    id: 'rustikalplatte-tischdeko',
    src: rustikalplatteTischdekoImg,
    category: 'speisen',
    title: 'Rustikalplatte mit mittelalterlicher Tischkultur',
    alt: 'Rustikalplatte mit Fleisch, Bratwürsten, gegrillten Maiskolben und Pommes auf Schieferplatte vor Tischglocke und Kerze in der Drachen Taverne Zittau',
    caption:
      'Deftige Fleischspezialitäten, gegrillter Mais und knusprige Pommes — stilvoll serviert mit Tischglocke, Kerzenschein und Besteckkrug.',
    width: 666,
    height: 1020,
    objectPosition: 'object-[center_65%]',
  },
  {
    id: 'draks-feuer-feuerfleisch',
    src: draksFeuerImg,
    category: 'speisen',
    title: 'Draks Feuer – Sächsisches Feuerfleisch',
    alt: 'Draks Feuer Sächsisches Feuerfleisch mit Frühlingszwiebeln, Pommes, Krautsalat mit Speck und Dips in der Drachen Taverne Zittau',
    caption:
      'Unsere Hausspezialität: feuriger Schweinegulasch im würzigen Sud, serviert mit goldbraunen Pommes und frischem Krautsalat.',
    width: 1100,
    height: 928,
    objectPosition: 'object-center',
  },
  {
    id: 'gulasch-boehmische-knoedel',
    src: gulaschKnoedelBierImg,
    category: 'speisen',
    title: 'Herzhafter Gulasch mit böhmischen Knödeln',
    alt: 'Herzhafter Schweinegulasch mit Möhren, zweierlei böhmischen Knödeln, frischem Salat und frisch gezapftem Bier in der Drachen Taverne Zittau',
    caption:
      'Kräftiger Tavernen-Gulasch nach traditioneller Art mit zweierlei Knödeln, knackigem Möhrensalat und einem kühlen Bier.',
    width: 765,
    height: 1020,
    objectPosition: 'object-center',
  },
  {
    id: 'schweinegulasch-zwiebelringe',
    src: gulaschZwiebelringeImg,
    category: 'speisen',
    title: 'Tavernen-Gulasch mit Zwiebelringen & Knödeln',
    alt: 'Deftiger Schweinegulasch mit frischen Zwiebelringen, fluffigen Knödeln und Salat neben einem Steinkrug in der Drachen Taverne Zittau',
    caption:
      'Zartes Gulaschfleisch in würziger Soße, gekrönt mit frischen Zwiebelringen, böhmischen Knödeln und buntem Salat.',
    width: 1100,
    height: 825,
    objectPosition: 'object-center',
  },
  {
    id: 'poekelbraten-sauerkraut',
    src: poekelbratenImg,
    category: 'speisen',
    title: 'Pökelbraten mit Sauerkraut & Knödeln',
    alt: 'Saftiger Pökelbraten vom Schwein auf mildem Sauerkraut mit Semmelknödeln, Bratensoße und Beilagensalat in der Drachen Taverne Zittau',
    caption:
      'Zarter Pökelbraten vom Schwein, gebettet auf mildem Sauerkraut mit herzhaften Knödeln und frischem Salat.',
    width: 768,
    height: 1020,
    objectPosition: 'object-center',
  },
  {
    id: 'zwiebelsteak-honigfackel',
    src: zwiebelsteakSpiesseImg,
    category: 'speisen',
    title: 'Zwiebelsteak, Honigfackel-Spieß & Steinkrug',
    alt: 'Saftiges Zwiebelsteak mit Knoblauchbrot neben Honigfackel-Fleischspieß mit Süßkartoffel-Pommes und verziertem Steinkrug in der Drachen Taverne Zittau',
    caption:
      'Würziges Steak unter geschmorten Zwiebeln mit Knoblauchbrot, dazu unsere beliebten Honigfackel-Spieße und kühler Trunk aus dem Steinkrug.',
    width: 765,
    height: 1020,
    objectPosition: 'object-[center_60%]',
  },
  {
    id: 'hausgemachter-burger',
    src: burgerKartoffeleckenImg,
    category: 'speisen',
    title: 'Fleischklops – Hausgemachter Tavernen-Burger',
    alt: 'Hausgemachter Burger im dunklen gerösteten Brot mit geschmolzenem Käse, Tomate, Kartoffelecken und Salat in der Drachen Taverne Zittau',
    caption:
      'Unser hausgemachter Burger im gerösteten dunklen Brot mit geschmolzenem Käse, krossen Kartoffelecken und frischem Salat.',
    width: 1100,
    height: 829,
    objectPosition: 'object-center',
  },
  {
    id: 'festtafel-burger-drakplatte',
    src: festtafelBurgerImg,
    category: 'speisen',
    title: 'Gesellige Festtafel mit Steinkrug & Drakplatte',
    alt: 'Reich gedeckte Festtafel in der Drachen Taverne Zittau mit Tavernen-Burger, Süßkartoffel-Pommes, Steinkrug und Drakplatte im Hintergrund',
    caption:
      'Gemeinsam schlemmen wie im Mittelalter: Tavernen-Burger, Süßkartoffel-Pommes, rustikale Drakplatte und Getränke im Steinkrug.',
    width: 1100,
    height: 829,
    objectPosition: 'object-center',
  },
  {
    id: 'festmahl-runde-bbq',
    src: festmahlRundeImg,
    category: 'speisen',
    title: 'Ritterliches Festmahl in geselliger Runde',
    alt: 'Festlich gedeckter Holztisch mit Gulasch, Knödeln, BBQ-Rippen, Pommes und frisch gezapftem Bier in der Drachen Taverne Zittau',
    caption:
      'Gulasch mit Knödeln, würzige BBQ-Rippen und frisch gezapftes Bier — in guter Gesellschaft schmeckt das Festmahl doppelt gut.',
    width: 765,
    height: 1020,
    objectPosition: 'object-center',
  },
  {
    id: 'suesskartoffel-pommes',
    src: suesskartoffelPommesImg,
    category: 'speisen',
    title: 'Knusprige Süßkartoffel-Pommes',
    alt: 'Goldbraune knusprige Süßkartoffel-Pommes in rustikaler dunkler Keramikschale als Beilage in der Drachen Taverne Zittau',
    caption:
      'Außen herrlich knusprig, innen zart — unsere goldbraunen Süßkartoffel-Pommes als beliebte Beilage zu jedem Gericht.',
    width: 768,
    height: 1020,
    objectPosition: 'object-center',
  },

  // Kategorie: Gastfreundschaft & Momente (3 Bilder)
  {
    id: 'gastraum-gastfreundschaft',
    src: gastraumGastfreundschaftImg,
    category: 'momente',
    title: 'Herzliche Gastfreundschaft im Gastraum',
    alt: 'Freundlicher Gastgeber mit Tonkrug am Historica-Pranger im gemütlichen Gastraum der Drachen Taverne Zittau',
    caption:
      'Herzliche Gastfreundschaft, dunkle Holzbänke und ein kühler Krug Met oder Bier — bei uns seid Ihr willkommen.',
    width: 1100,
    height: 724,
    objectPosition: 'object-top',
  },
  {
    id: 'froehliche-gaeste',
    src: froehlicheGaesteImg,
    category: 'momente',
    title: 'Fröhliche Gäste in unserer Taverne',
    alt: 'Zwei herzlich lächelnde Gäste vor der dunklen geschnitzten Holzvertäfelung im Gastraum der Drachen Taverne Zittau',
    caption:
      'Strahlende Gesichter und ausgelassene Stimmung — in unseren historischen Holznischen vergehen die Abende wie im Flug.',
    width: 1100,
    height: 825,
    objectPosition: 'object-top',
  },
  {
    id: 'eroeffnung-plakat',
    src: eroeffnungPlakatImg,
    category: 'momente',
    title: 'Die Eröffnung der Drachen Taverne Zittau',
    alt: 'Offizielles Eröffnungsplakat der Drachen Taverne Restaurant Drak in Zittau Innere Weberstraße 11 – Genuss wie im Mittelalter',
    caption:
      'Drak Restaurant Zittau — seit unserer Eröffnung am 02. Mai bringen wir mittelalterliche Genusskultur in die Innere Weberstraße.',
    width: 574,
    height: 1020,
    objectPosition: 'object-top',
  },
];
