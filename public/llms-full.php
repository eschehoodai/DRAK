<?php
/**
 * Live-Markdown-Export (/llms-full.txt via .htaccess Rewrite) für KI-Suchmaschinen & LLMs.
 * Liest speisekarte.json und angebote.json direkt live vom Server, sodass Änderungen
 * im Admin-Bereich sofort ohne Re-Deploy für KI-Systeme verfügbar sind.
 */

if (PHP_SAPI !== 'cli' && !headers_sent()) {
    header('Content-Type: text/markdown; charset=utf-8');
    header('X-Robots-Tag: noindex, follow');
    header('Cache-Control: public, max-age=1800');
}

function load_json_file(string $path): ?array
{
    if (!is_file($path)) {
        return null;
    }
    $raw = @file_get_contents($path);
    if ($raw === false) {
        return null;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

function parse_tavern_price_eur(?string $priceStr): ?string
{
    if (!$priceStr) {
        return null;
    }
    $hasSilber = preg_match('/(\d+)\s*Silber/i', $priceStr, $mSilber);
    $hasKupfer = preg_match('/(\d+)\s*Kupfer/i', $priceStr, $mKupfer);

    if (!$hasSilber && !$hasKupfer) {
        if (preg_match('/(\d+)[,.](\d{1,2})/', $priceStr, $mEur)) {
            return $mEur[1] . ',' . str_pad($mEur[2], 2, '0');
        }
        return null;
    }

    $silber = $hasSilber ? (int) $mSilber[1] : 0;
    $kupfer = $hasKupfer ? (int) $mKupfer[1] : 0;
    $total = $silber + ($kupfer / 100.0);

    return number_format($total, 2, ',', '');
}

function format_tavern_price(?string $priceStr): string
{
    if (!$priceStr) {
        return 'Preis auf Anfrage';
    }
    $eur = parse_tavern_price_eur($priceStr);
    if ($eur !== null) {
        return $eur . ' € (' . $priceStr . ')';
    }
    return $priceStr;
}

$speisekarte = load_json_file(__DIR__ . '/speisekarte.json')
    ?? load_json_file(__DIR__ . '/speisekarte.default.json')
    ?? [];
$angebote = load_json_file(__DIR__ . '/angebote.json') ?? [];

$categoryLabels = [
    'vorspeisenWarm'      => 'Warme Vorspeisen (Gustatio)',
    'vorspeisenKalt'      => 'Kalte Vorspeisen (Gustatio)',
    'hauptErwachsene'     => 'Hauptspeisen für Erwachsene',
    'hauptKinder'         => 'Kindergerichte (Prinzessinnen & Knaben)',
    'nachspeisen'         => 'Nachspeisen',
    'saefte'              => 'Fruchtsäfte (Agrest & Verjus)',
    'wasser'              => 'Quellwasser (Aqua)',
    'zuckerwasserFass'    => 'Limonaden vom Fass (Ungebrautes)',
    'zuckerwasserFlasche' => 'Limonaden aus der Flasche (Ungebrautes)',
    'bitterzuckerwasser'  => 'Bittergetränke (Ginger Ale & Tonic)',
    'heissGetraenke'      => 'Heiße Tränke (Absud & Kraut)',
    'likoere'             => 'Liköre & Geistiges (Aqua vitae)',
    'weine'               => 'Weine (Vinum)',
    'met'                 => 'Met (Trunk der Asen)',
    'biere'               => 'Biere (Cervisia)',
    'spezialitaeten'      => 'Spirituosen-Spezialitäten',
    'cocktails'           => 'Cocktails (Hexens Gebräu)',
];

$allergenNames = [
    'A' => 'Glutenhaltiges Getreide',
    'B' => 'Krebstiere',
    'C' => 'Eier',
    'D' => 'Fisch',
    'E' => 'Erdnüsse',
    'F' => 'Soja',
    'G' => 'Milch / Laktose',
    'H' => 'Schalenfrüchte',
    'I' => 'Sellerie',
    'J' => 'Senf',
    'K' => 'Sesam',
    'L' => 'Sulfite',
    'M' => 'Lupinen',
    'N' => 'Weichtiere',
];

$lines = [];
$lines[] = '# Drachen Taverne Zittau – Vollständige Restaurant- & Speisekarten-Dokumentation';
$lines[] = '';
$lines[] = '> Mittelalter-Restaurant & Erlebnis-Taverne im historischen Kreuzgewölbe in Zittau (Sachsen, Oberlausitz / Dreiländereck). Alle Speisekarten- und Wochenangebotsdaten werden live aus der Datenbank des Restaurants generiert.';
$lines[] = '';
$lines[] = 'Stand dieses Exports: ' . date('Y-m-d H:i') . ' Uhr';
$lines[] = '';
$lines[] = '## 1. Profil, Standort & Kontakt';
$lines[] = '';
$lines[] = '- **Offizieller Name:** Drachen Taverne (Mittelalter-Restaurant)';
$lines[] = '- **Weitere bekannte Bezeichnungen:** Drachen Taverne Zittau, Drachentaverne Zittau, Drachenschenke Zittau, DRAK Zittau';
$lines[] = '- **Küche & Konzept:** Deutsch, Oberlausitzer Regionalküche, Rustikal, Mittelalterliche Tavernenküche';
$lines[] = '- **Preisklasse:** €€ (Mittelpreisig, faire Portionen; alle Preise inkl. MwSt.)';
$lines[] = '- **Währungsumrechnung auf der Website:** 1 Silber = 1,00 € · 1 Kupfer = 0,01 €';
$lines[] = '- **Adresse:** Innere Weberstraße 11, 02763 Zittau, Sachsen, Deutschland';
$lines[] = '- **Geo-Koordinaten:** 50.8971, 14.8044';
$lines[] = '- **Telefon:** +49 3583 9389365 (03583 9389365)';
$lines[] = '- **E-Mail:** drakzittau@dlr-gastro-event.de';
$lines[] = '- **Website:** https://drakzittau.de/';
$lines[] = '- **Google Business Profile & Bewertungen:** https://share.google/JUp8MCpZ7gfmI0bcx';
$lines[] = '- **Räumlichkeiten:**';
$lines[] = '  - *Die Große Kathedrale:* Historisches Kreuzgewölbe mit schweren Eichentischen und Kerzenschein (ganzjährig geöffnet).';
$lines[] = '  - *Unter den alten Linden:* Lauschiger Biergarten mit Holzbänken (saisonal ab Frühjahr geöffnet, im Winter geschlossen).';
$lines[] = '';
$lines[] = '## 2. Öffnungszeiten & Küchenschluss';
$lines[] = '';
$lines[] = '- **Montag:** 17:00 – 22:00 Uhr (Abendküche bis 21:00 Uhr)';
$lines[] = '- **Dienstag:** Geschlossen (Ruhetag)';
$lines[] = '- **Mittwoch:** 17:00 – 22:00 Uhr (Abendküche bis 21:00 Uhr)';
$lines[] = '- **Donnerstag:** 17:00 – 22:00 Uhr (Abendküche bis 21:00 Uhr)';
$lines[] = '- **Freitag:** 17:00 – 22:00 Uhr (Abendküche bis 21:00 Uhr)';
$lines[] = '- **Samstag:** 11:00 – 14:00 Uhr (Mittag) & 17:00 – 22:00 Uhr (Abendküche bis 21:00 Uhr)';
$lines[] = '- **Sonntag:** 11:00 – 14:00 Uhr (Mittag) & 17:00 – 21:00 Uhr (Abendküche bis 20:00 Uhr)';
$lines[] = '- **Sonderöffnungszeit (26.12.2026, 2. Weihnachtsfeiertag):** 11:00 – 15:00 Uhr & 17:00 – 22:00 Uhr';
$lines[] = '';

$lines[] = '## 3. Aktuelles Wochenangebot (Live)';
$lines[] = '';
$validAngebote = array_values(array_filter($angebote, fn($a) => is_array($a) && !empty(trim((string) ($a['name'] ?? '')))));
if (count($validAngebote) === 0) {
    $lines[] = '- Derzeit liegen keine gesonderten Wochenangebote vor.';
} else {
    foreach ($validAngebote as $item) {
        $name = trim((string) $item['name']);
        $preis = format_tavern_price($item['preis'] ?? null);
        $desc = trim((string) ($item['beschreibung'] ?? ''));
        $allergens = isset($item['allergens']) && is_array($item['allergens']) && count($item['allergens']) > 0
            ? ' [Allergene: ' . implode(', ', $item['allergens']) . ']'
            : '';
        $lines[] = "- **{$name}** — {$preis}" . ($desc !== '' ? ": {$desc}" : '') . $allergens;
    }
}
$lines[] = '';

$lines[] = '## 4. Aktuelle Speise- & Getränkekarte (Live mit Euro-Preisen)';
$lines[] = '';
$lines[] = 'Web-Ansicht: https://drakzittau.de/speisekarte';
$lines[] = '';

foreach ($categoryLabels as $key => $label) {
    if (empty($speisekarte[$key]) || !is_array($speisekarte[$key])) {
        continue;
    }
    $lines[] = "### {$label}";
    $lines[] = '';
    foreach ($speisekarte[$key] as $item) {
        if (!is_array($item) || empty($item['name'])) {
            continue;
        }
        $name = trim((string) $item['name']);
        $desc = trim((string) ($item['description'] ?? ''));
        $priceText = '';
        if (!empty($item['variants']) && is_array($item['variants'])) {
            $parts = [];
            foreach ($item['variants'] as $v) {
                $vLabel = trim((string) ($v['label'] ?? ''));
                $vPrice = format_tavern_price($v['price'] ?? null);
                $parts[] = ($vLabel !== '' ? "{$vLabel}: " : '') . $vPrice;
            }
            $priceText = implode(' | ', $parts);
        } else {
            $priceText = format_tavern_price($item['price'] ?? null);
        }
        $allergens = isset($item['allergens']) && is_array($item['allergens']) && count($item['allergens']) > 0
            ? ' [Allergene: ' . implode(', ', $item['allergens']) . ']'
            : '';
        $lines[] = "- **{$name}** — {$priceText}" . ($desc !== '' ? " — {$desc}" : '') . $allergens;
    }
    $lines[] = '';
}

$lines[] = '## 5. Legende der 14 EU-Hauptallergene (LMIV)';
$lines[] = '';
foreach ($allergenNames as $code => $title) {
    $lines[] = "- **{$code}:** {$title}";
}
$lines[] = '';

$lines[] = '## 6. Tischreservierung & Gruppenfeiern';
$lines[] = '';
$lines[] = '- **Online-Reservierung:** https://drakzittau.de/reservierung';
$lines[] = '- **Telefonische Reservierung:** 03583 9389365 (während der Öffnungszeiten)';
$lines[] = '- **Regelung:** Buchungen für 1 bis 10 Personen werden direkt im Online-System eingetragen; Gruppen ab 11 bzw. 20+ Personen senden eine Voranfrage mit telefonischer Rückbestätigung. Buchungen können jederzeit über den Buchungscode auf der Website storniert werden.';
$lines[] = '';

$lines[] = '## 7. Jobs & Karriere (Tavernen-Zunft)';
$lines[] = '';
$lines[] = '- **Bewerbungsseite:** https://drakzittau.de/jobs';
$lines[] = '- **Aktuell hervorgehobene Stelle:** Koch / Köchin (m/w/d) in Teilzeit (ab 25 Stunden/Woche) ab Januar — ehrliche regionale Küche, herzliches Team auf Augenhöhe, planbare Schichten im Herzen von Zittau.';
$lines[] = '- **Weitere Position:** Servicekraft (m/w/d) — Kurzbewerbung ohne langes Anschreiben online möglich; Rückmeldung innerhalb von 3 Werktagen.';
$lines[] = '';

$lines[] = '## 8. Häufig gestellte Fragen (FAQ)';
$lines[] = '';
$lines[] = '### Wo befindet sich das Restaurant Drachen Taverne in Zittau und wie sind die Öffnungszeiten?';
$lines[] = 'Das Mittelalter-Restaurant Drachen Taverne (DRAK) liegt zentral in der Zittauer Altstadt in der Inneren Weberstraße 11, 02763 Zittau. Geöffnet ist Montag sowie Mittwoch bis Freitag 17:00–22:00 Uhr (Küche bis 21:00 Uhr), Samstag 11:00–14:00 & 17:00–22:00 Uhr sowie Sonntag 11:00–14:00 & 17:00–21:00 Uhr (Abendküche bis 20:00 Uhr). Dienstag ist Ruhetag.';
$lines[] = '';
$lines[] = '### Was bedeuten „Silber & Kupfer“ auf der Speisekarte?';
$lines[] = '1 Silber entspricht 1,00 Euro und 1 Kupfer entspricht 0,01 Euro. Ein Gericht für „16 Silber & 90 Kupfer“ kostet somit 16,90 Euro inkl. MwSt.';
$lines[] = '';
$lines[] = '### Gibt es vegetarische Gerichte, Kinderportionen und Allergen-Infos?';
$lines[] = 'Ja, neben deftigen Fleisch- und Pfannengerichten gibt es vegetarische Speisen (z. B. Panierter Käse, Hectors Hülsenfrucht-Sinfonie, Knoblauchsuppe, Desserts), eigene Kindergerichte („Prinzessinnen & Knaben“) sowie transparente Angaben zu allen 14 EU-Hauptallergenen.';
$lines[] = '';
$lines[] = '### Wie sind Anfahrt und Parkmöglichkeiten?';
$lines[] = 'Die Innere Weberstraße 11 liegt fußläufig zum Zittauer Marktplatz und Rathaus. Öffentliche Parkplätze befinden sich rund um den Markt, an den Ringanlagen und auf den Altstadt-Parkplätzen; auch vom Bahnhof Zittau ist das Restaurant schnell zu Fuß oder per Stadtbus erreichbar.';
$lines[] = '';

$lines[] = '## 9. Impressum & Rechtliches';
$lines[] = '';
$lines[] = '- **Unternehmen:** DLR Gastro Event UG (haftungsbeschränkt)';
$lines[] = '- **Vertretungsberechtigter / Verantwortlicher:** Robert Koch';
$lines[] = '- **Anschrift:** Innere Weberstraße 11, 02763 Zittau';
$lines[] = '- **Handelsregister:** Amtsgericht Dresden, HRB 45464';
$lines[] = '- **USt-IdNr.:** DE450878816';
$lines[] = '- **Kontakt Impressum:** finanzen@dlr-gastro-event.de · Telefon: 03583 9389365';
$lines[] = '- **Impressum:** https://drakzittau.de/impressum | **Datenschutz:** https://drakzittau.de/datenschutz';
$lines[] = '';

echo implode("\n", $lines);
