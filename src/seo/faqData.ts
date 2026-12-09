export const GOOGLE_BUSINESS_URL = 'https://share.google/JUp8MCpZ7gfmI0bcx';

export interface FaqItem {
  question: string;
  answer: string;
}

export const HOME_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Wo befindet sich das Restaurant Drachen Taverne in Zittau und wie sind die Öffnungszeiten?',
    answer:
      'Das Mittelalter-Restaurant Drachen Taverne (DRAK) liegt zentral in der Zittauer Altstadt in der Inneren Weberstraße 11, 02763 Zittau. Geöffnet ist Montag sowie Mittwoch bis Freitag von 17:00 bis 22:00 Uhr (Küche bis 21:00 Uhr), Samstag von 11:00 bis 14:00 Uhr sowie 17:00 bis 22:00 Uhr und Sonntag von 11:00 bis 14:00 Uhr sowie 17:00 bis 21:00 Uhr (Abendküche bis 20:00 Uhr). Dienstag ist Ruhetag.',
  },
  {
    question: 'Was bedeuten „Silber & Kupfer“ auf der Speisekarte (Umrechnung in Euro)?',
    answer:
      'Passend zum mittelalterlichen Tavernen-Flair rechnen wir unsere Preise in Silber und Kupfer aus: 1 Silber entspricht genau 1,00 Euro und 1 Kupfer entspricht 0,01 Euro. Ein Gericht für „16 Silber & 90 Kupfer“ kostet also regulär 16,90 Euro inkl. gesetzlicher MwSt.',
  },
  {
    question: 'Kann man einen Tisch oder Gruppenfeiern online reservieren?',
    answer:
      'Ja, unter drakzittau.de/reservierung könnt Ihr jederzeit bequem online einen Tisch im historischen Kreuzgewölbe („Große Kathedrale“) oder im Sommer im Biergarten („Unter den alten Linden“) reservieren. Für größere Gruppen, Familienfeiern oder Firmenessen ab 8 Personen oder kurzfristige Anfragen erreicht Ihr uns auch telefonisch unter 03583 9389365.',
  },
  {
    question: 'Welche Küche bietet die Drachen Taverne – gibt es auch vegetarische Speisen und Kindergerichte?',
    answer:
      'Unsere Küche verbindet deftige Oberlausitzer und deutsche Hausmannskost mit mittelalterlicher Tavernenkultur: von Sächsischem Feuerfleisch, Braten und Pfannengerichten über unsere wöchentlich wechselnden Angebote bis hin zu vegetarischen Gerichten wie paniertem Käse oder deftigen Eintöpfen sowie eigenen Kindergerichten („Prinzessinnen & Knaben“). Alle 14 EU-Hauptallergene sind direkt in unserer Online-Speisekarte einsehbar.',
  },
  {
    question: 'Welche Getränke und Besonderheiten gibt es in der Taverne?',
    answer:
      'Neben frisch gezapften Bieren (wie Svijany Pils) und regionalen Weinen servieren wir traditionellen Met („Trunk der Asen“ in verschiedenen Sorten), ausgewählte Liköre, Spirituosen, Cocktails und eine breite Auswahl an alkoholfreien Säften, Limonaden und Heißgetränken.',
  },
  {
    question: 'Wie sind Anfahrt und Parkmöglichkeiten in der Zittauer Altstadt?',
    answer:
      'Die Drachen Taverne in der Inneren Weberstraße 11 liegt fußläufig zum Zittauer Marktplatz und Rathaus. Öffentliche Parkplätze befinden sich rund um den Markt, entlang der Ringanlagen sowie auf den nahegelegenen Altstadt-Parkplätzen; auch vom Bahnhof Zittau ist das Restaurant bequem zu Fuß oder per Stadtbus erreichbar.',
  },
];

/**
 * Wandelt einen Tavernen-Preis wie "16 Silber & 90 Kupfer" oder "7 Silber"
 * in einen Dezimal-Euro-String ("16.90" / "7.00") um.
 */
export function parseTavernPriceToEur(priceStr?: string): string | null {
  if (!priceStr) return null;
  const silberMatch = priceStr.match(/(\d+)\s*Silber/i);
  const kupferMatch = priceStr.match(/(\d+)\s*Kupfer/i);
  if (!silberMatch && !kupferMatch) {
    const eurMatch = priceStr.match(/(\d+)[,.](\d{1,2})/);
    if (eurMatch) {
      return `${eurMatch[1]}.${eurMatch[2].padEnd(2, '0')}`;
    }
    return null;
  }
  const silber = silberMatch ? parseInt(silberMatch[1], 10) : 0;
  const kupfer = kupferMatch ? parseInt(kupferMatch[1], 10) : 0;
  const total = silber + kupfer / 100;
  return total.toFixed(2);
}

/**
 * Formatiert einen Tavernen-Preis für Menschen und LLMs mit Euro-Wert.
 */
export function formatTavernPriceWithEur(priceStr?: string): string {
  if (!priceStr) return '';
  const eur = parseTavernPriceToEur(priceStr);
  if (!eur) return priceStr;
  return `${eur.replace('.', ',')} € (${priceStr})`;
}
