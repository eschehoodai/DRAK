<?php
/**
 * Drachen Schänke Zittau - Admin-Verwaltung für Speisekarte & Wochenangebote
 * Passwortgeschützte Verwaltungsoberfläche zum Bearbeiten von angebote.json und speisekarte.json
 */

session_start();

// Konfiguration
define('ADMIN_PASSWORD', 'Zittau2026!');
define('JSON_FILE_PATH', __DIR__ . '/angebote.json');
define('SPEISEKARTE_JSON_PATH', __DIR__ . '/speisekarte.json');
define('SPEISEKARTE_DEFAULT_JSON_PATH', __DIR__ . '/speisekarte.default.json');

// 14 EU-Hauptallergene (LMIV A-N)
$ALLERGENS_DEF = [
    'A' => ['name' => 'Glutenhaltiges Getreide', 'short' => 'Gluten'],
    'B' => ['name' => 'Krebstiere & Erzeugnisse', 'short' => 'Krebstiere'],
    'C' => ['name' => 'Eier & Eierzeugnisse', 'short' => 'Eier'],
    'D' => ['name' => 'Fisch & Fischerzeugnisse', 'short' => 'Fisch'],
    'E' => ['name' => 'Erdnüsse & Erzeugnisse', 'short' => 'Erdnüsse'],
    'F' => ['name' => 'Sojabohnen & Erzeugnisse', 'short' => 'Soja'],
    'G' => ['name' => 'Milch & Milcherzeugnisse (Laktose)', 'short' => 'Milch/Laktose'],
    'H' => ['name' => 'Schalenfrüchte (Nüsse)', 'short' => 'Schalenfrüchte'],
    'I' => ['name' => 'Sellerie & Erzeugnisse', 'short' => 'Sellerie'],
    'J' => ['name' => 'Senf & Erzeugnisse', 'short' => 'Senf'],
    'K' => ['name' => 'Sesamsamen & Erzeugnisse', 'short' => 'Sesam'],
    'L' => ['name' => 'Schwefeldioxid & Sulfite', 'short' => 'Sulfite'],
    'M' => ['name' => 'Lupinen & Erzeugnisse', 'short' => 'Lupinen'],
    'N' => ['name' => 'Weichtiere & Erzeugnisse', 'short' => 'Weichtiere'],
];

$message = null;
$messageType = 'info'; // 'success' | 'error' | 'info'
$allowedTabs = ['wochenangebote', 'speisekarte', 'statistiken'];
$requestedTab = $_GET['tab'] ?? $_POST['active_tab'] ?? $_POST['redirect_tab'] ?? 'wochenangebote';
$activeTab = in_array($requestedTab, $allowedTabs, true) ? $requestedTab : 'wochenangebote';

// 1. Logout verarbeiten
if (isset($_GET['action']) && $_GET['action'] === 'logout') {
    $_SESSION['admin_logged_in'] = false;
    $_SESSION['tischplan_logged_in'] = false;
    session_destroy();
    header('Location: admin.php');
    exit();
}

// 2. Login verarbeiten
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['login_action'])) {
    $enteredPassword = $_POST['password'] ?? '';
    if (hash_equals(ADMIN_PASSWORD, $enteredPassword)) {
        $_SESSION['admin_logged_in'] = true;
        session_regenerate_id(true);
        $targetTab = isset($_POST['redirect_tab']) && in_array($_POST['redirect_tab'], $allowedTabs, true)
            ? $_POST['redirect_tab']
            : 'wochenangebote';
        $redirectUrl = $targetTab !== 'wochenangebote' ? ('admin.php?tab=' . urlencode($targetTab)) : 'admin.php';
        header('Location: ' . $redirectUrl);
        exit();
    } else {
        $message = 'Falsches Passwort! Zugriff verweigert.';
        $messageType = 'error';
    }
}

// Prüfen ob eingeloggt (auch Session vom Tischplan wird akzeptiert)
$isLoggedIn = !empty($_SESSION['admin_logged_in']) || !empty($_SESSION['tischplan_logged_in']);

// 3. Speichern der Wochenangebote verarbeiten
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['save_offers'])) {
    $activeTab = 'wochenangebote';
    $rawItems = $_POST['items'] ?? [];
    $cleanItems = [];

    if (is_array($rawItems)) {
        foreach ($rawItems as $item) {
            $name = isset($item['name']) ? trim(strip_tags($item['name'])) : '';
            $preis = isset($item['preis']) ? trim(strip_tags($item['preis'])) : '';
            $beschreibung = isset($item['beschreibung']) ? trim(strip_tags($item['beschreibung'])) : '';

            if ($name !== '') {
                $cleanOffer = [
                    'name' => $name,
                    'preis' => $preis,
                    'beschreibung' => $beschreibung
                ];
                if (isset($item['allergens']) && is_array($item['allergens'])) {
                    $cleanAllergens = [];
                    foreach ($item['allergens'] as $aCode) {
                        $code = strtoupper(trim(strip_tags($aCode)));
                        if (isset($ALLERGENS_DEF[$code])) {
                            $cleanAllergens[] = $code;
                        }
                    }
                    if (!empty($cleanAllergens)) {
                        $cleanOffer['allergens'] = array_values(array_unique($cleanAllergens));
                    }
                }
                $cleanItems[] = $cleanOffer;
            }
        }
    }

    $jsonOutput = json_encode($cleanItems, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

    if ($jsonOutput !== false && @file_put_contents(JSON_FILE_PATH, $jsonOutput) !== false) {
        $message = 'Die Wochenangebote wurden erfolgreich in angebote.json gespeichert!';
        $messageType = 'success';
    } else {
        $message = 'Fehler beim Schreiben der angebote.json! Bitte Schreibrechte auf dem Server prüfen.';
        $messageType = 'error';
    }
}

// 4. Speichern der gesamten Speisekarte verarbeiten
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['save_speisekarte'])) {
    $activeTab = 'speisekarte';
    $rawCategoryData = $_POST['categories'] ?? [];
    $cleanSpeisekarte = [];

    if (is_array($rawCategoryData)) {
        foreach ($rawCategoryData as $catKey => $rawItems) {
            $cleanCategoryItems = [];
            if (is_array($rawItems)) {
                foreach ($rawItems as $item) {
                    $name = isset($item['name']) ? trim(strip_tags($item['name'])) : '';
                    if ($name === '') continue;

                    $id = isset($item['id']) && trim($item['id']) !== '' ? trim(strip_tags($item['id'])) : 'item_' . uniqid();
                    $price = isset($item['price']) ? trim(strip_tags($item['price'])) : '';
                    $description = isset($item['description']) ? trim(strip_tags($item['description'])) : '';
                    $type = isset($item['type']) ? trim(strip_tags($item['type'])) : '';
                    $isSpecial = !empty($item['isSpecial']);

                    $cleanItem = [
                        'id' => $id,
                        'name' => $name,
                    ];

                    if ($price !== '') {
                        $cleanItem['price'] = $price;
                    }
                    if ($description !== '') {
                        $cleanItem['description'] = $description;
                    }
                    if ($type !== '') {
                        $cleanItem['type'] = $type;
                    }
                    if ($isSpecial) {
                        $cleanItem['isSpecial'] = true;
                    }

                    // Allergene verarbeiten (14 EU-Hauptallergene A-N)
                    if (isset($item['allergens']) && is_array($item['allergens'])) {
                        $cleanAllergens = [];
                        foreach ($item['allergens'] as $aCode) {
                            $code = strtoupper(trim(strip_tags($aCode)));
                            if (isset($ALLERGENS_DEF[$code])) {
                                $cleanAllergens[] = $code;
                            }
                        }
                        if (!empty($cleanAllergens)) {
                            $cleanItem['allergens'] = array_values(array_unique($cleanAllergens));
                        }
                    }

                    // Varianten verarbeiten (z.B. Größen 0,2L / 0,4L oder Fleischsorten)
                    if (isset($item['variants']) && is_array($item['variants'])) {
                        $cleanVariants = [];
                        foreach ($item['variants'] as $v) {
                            $vLabel = isset($v['label']) ? trim(strip_tags($v['label'])) : '';
                            $vPrice = isset($v['price']) ? trim(strip_tags($v['price'])) : '';
                            if ($vLabel !== '' || $vPrice !== '') {
                                $cleanVariants[] = [
                                    'label' => $vLabel,
                                    'price' => $vPrice,
                                ];
                            }
                        }
                        if (!empty($cleanVariants)) {
                            $cleanItem['variants'] = $cleanVariants;
                        }
                    }

                    $cleanCategoryItems[] = $cleanItem;
                }
            }
            $cleanSpeisekarte[$catKey] = $cleanCategoryItems;
        }
    }

    $jsonOutput = json_encode($cleanSpeisekarte, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

    if ($jsonOutput !== false && @file_put_contents(SPEISEKARTE_JSON_PATH, $jsonOutput) !== false) {
        $message = 'Die gesamte Speisekarte wurde erfolgreich in speisekarte.json gespeichert!';
        $messageType = 'success';
    } else {
        $message = 'Fehler beim Schreiben der speisekarte.json! Bitte Schreibrechte auf dem Server prüfen.';
        $messageType = 'error';
    }
}

// Aktuelle Angebote laden
$angebote = [];
if ($isLoggedIn && file_exists(JSON_FILE_PATH)) {
    $jsonContent = @file_get_contents(JSON_FILE_PATH);
    if ($jsonContent) {
        $decoded = json_decode($jsonContent, true);
        if (is_array($decoded)) {
            $angebote = $decoded;
        }
    }
}

// Aktuelle Speisekarte laden (falls speisekarte.json noch nicht existiert, verwende speisekarte.default.json als Vorbelegung)
$speisekarteData = [];
if ($isLoggedIn) {
    $targetPath = file_exists(SPEISEKARTE_JSON_PATH) ? SPEISEKARTE_JSON_PATH : SPEISEKARTE_DEFAULT_JSON_PATH;
    if (file_exists($targetPath)) {
        $jsonContent = @file_get_contents($targetPath);
        if ($jsonContent) {
            $decoded = json_decode($jsonContent, true);
            if (is_array($decoded)) {
                $speisekarteData = $decoded;
            }
        }
    }
}

// Rubriken-Definition für Speisekarte & Getränke
$categoriesDef = [
    'vorspeisenWarm' => ['title' => 'Vorspeisen (Warm)', 'defaultType' => 'vorspeise'],
    'vorspeisenKalt' => ['title' => 'Vorspeisen (Kalt)', 'defaultType' => 'vorspeise'],
    'hauptErwachsene' => ['title' => 'Hauptspeisen (Für Erwachsene)', 'defaultType' => 'hauptgang'],
    'hauptKinder' => ['title' => 'Hauptspeisen (Für Kinder)', 'defaultType' => 'hauptgang'],
    'nachspeisen' => ['title' => 'Nachspeisen', 'defaultType' => 'nachspeise'],
    'saefte' => ['title' => 'Agrest & Verjus (Fruchtsäfte)', 'defaultType' => 'getraenk'],
    'wasser' => ['title' => 'Wasser (Quellwasser)', 'defaultType' => 'getraenk'],
    'zuckerwasserFass' => ['title' => 'Ungebrautes (Zuckerwasser vom Fass)', 'defaultType' => 'getraenk'],
    'zuckerwasserFlasche' => ['title' => 'Ungebrautes (Zuckerwasser aus der Vlesche)', 'defaultType' => 'getraenk'],
    'bitterzuckerwasser' => ['title' => 'Ungebrautes (Bitterzuckerwasser)', 'defaultType' => 'getraenk'],
    'heissGetraenke' => ['title' => 'Absud & Kraut (Heiße Tränke)', 'defaultType' => 'getraenk'],
    'likoere' => ['title' => 'Geistiges (Liköre & Alchemistenküche)', 'defaultType' => 'getraenk'],
    'weine' => ['title' => 'Vinum (Weine)', 'defaultType' => 'getraenk'],
    'met' => ['title' => 'Trunk der Asen (Met)', 'defaultType' => 'getraenk'],
    'biere' => ['title' => 'Gebräu (Biere)', 'defaultType' => 'getraenk'],
    'spezialitaeten' => ['title' => 'Spezialitäten (Hochprozentiges)', 'defaultType' => 'getraenk'],
    'cocktails' => ['title' => 'Hexens Gebräu (Cocktails)', 'defaultType' => 'getraenk'],
];
?>
<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Wirt-Verwaltung | Drachen Schänke Zittau</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Faustina:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
    <?php if ($isLoggedIn): ?>
    <script src="assets/chart.umd.min.js" defer></script>
    <?php endif; ?>
    <style>
        :root {
            --bg-dark: #0c0a09;
            --card-bg: #1c1917;
            --gold-bright: #f59e0b;
            --gold-primary: #d4af37;
            --gold-dim: #92400e;
            --text-cream: #f5f5f4;
            --text-muted: #a8a29e;
            --border-gold: rgba(212, 175, 55, 0.4);
            --danger: #ef4444;
            --success: #10b981;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            background-color: var(--bg-dark);
            color: var(--text-cream);
            font-family: 'Faustina', serif;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 20px;
        }

        .header {
            text-align: center;
            margin-top: 20px;
            margin-bottom: 24px;
        }

        .header h1 {
            font-family: 'Cinzel', serif;
            font-weight: 900;
            color: var(--gold-bright);
            text-transform: uppercase;
            letter-spacing: 2px;
            font-size: 1.8rem;
            margin-bottom: 8px;
        }

        .header p {
            color: var(--text-muted);
            font-size: 1rem;
            font-style: italic;
        }

        .container {
            width: 100%;
            max-width: 1120px;
            background-color: var(--card-bg);
            border: 2px solid var(--border-gold);
            padding: 30px;
            border-radius: 4px;
            box-shadow: 0 0 25px rgba(212, 175, 55, 0.1);
            position: relative;
        }

        .alert {
            padding: 14px 18px;
            border-radius: 4px;
            margin-bottom: 24px;
            font-size: 1rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        .alert-error {
            background-color: rgba(239, 68, 68, 0.15);
            border: 1px solid var(--danger);
            color: #fca5a5;
        }
        .alert-success {
            background-color: rgba(16, 185, 129, 0.15);
            border: 1px solid var(--success);
            color: #6ee7b7;
        }

        /* Login Form */
        .login-box {
            max-width: 400px;
            margin: 40px auto;
            text-align: center;
        }
        .form-group {
            margin-bottom: 16px;
            text-align: left;
        }
        label {
            display: block;
            font-family: 'Cinzel', serif;
            font-size: 0.85rem;
            color: var(--gold-primary);
            margin-bottom: 6px;
            letter-spacing: 1px;
        }
        input[type="text"],
        input[type="password"],
        select,
        textarea {
            width: 100%;
            background-color: #09090b;
            border: 1px solid var(--border-gold);
            color: var(--text-cream);
            padding: 10px 14px;
            font-family: inherit;
            font-size: 0.95rem;
            border-radius: 3px;
            outline: none;
            transition: border-color 0.2s;
        }
        input[type="text"]:focus,
        input[type="password"]:focus,
        select:focus,
        textarea:focus {
            border-color: var(--gold-bright);
        }

        .checkbox-group {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-top: 8px;
        }
        .checkbox-group input[type="checkbox"] {
            width: 18px;
            height: 18px;
            accent-color: var(--gold-bright);
            cursor: pointer;
        }
        .checkbox-group label {
            margin-bottom: 0;
            cursor: pointer;
        }

        .btn {
            display: inline-block;
            background-color: var(--gold-dim);
            color: #fff;
            border: 1px solid var(--gold-bright);
            font-family: 'Cinzel', serif;
            font-weight: 700;
            text-transform: uppercase;
            padding: 10px 20px;
            cursor: pointer;
            border-radius: 3px;
            letter-spacing: 1px;
            transition: all 0.2s;
            text-decoration: none;
            font-size: 0.9rem;
        }
        .btn:hover {
            background-color: var(--gold-bright);
            color: #000;
            box-shadow: 0 0 12px rgba(245, 158, 11, 0.4);
        }
        .btn-success {
            background-color: #065f46;
            border-color: var(--success);
            font-size: 1.1rem;
            padding: 16px 32px;
            width: 100%;
            margin-top: 20px;
        }
        .btn-success:hover {
            background-color: var(--success);
            color: #000;
            box-shadow: 0 0 15px rgba(16, 185, 129, 0.4);
        }
        .btn-danger {
            background-color: rgba(239, 68, 68, 0.2);
            border-color: var(--danger);
            color: #fca5a5;
            padding: 6px 12px;
            font-size: 0.85rem;
        }
        .btn-danger:hover {
            background-color: var(--danger);
            color: #fff;
        }
        .btn-add {
            background-color: rgba(212, 175, 55, 0.15);
            border: 1px dashed var(--gold-primary);
            color: var(--gold-bright);
            width: 100%;
            margin-bottom: 16px;
            padding: 10px;
        }
        .btn-add:hover {
            background-color: rgba(212, 175, 55, 0.3);
            color: #fff;
        }
        .btn-small {
            padding: 4px 10px;
            font-size: 0.8rem;
        }

        /* Nav Tabs */
        .tabs {
            display: flex;
            gap: 12px;
            margin-bottom: 24px;
            border-bottom: 2px solid var(--border-gold);
            padding-bottom: 12px;
        }
        .tab-btn {
            background-color: transparent;
            border: 1px solid var(--border-gold);
            color: var(--text-muted);
            font-family: 'Cinzel', serif;
            font-weight: 700;
            padding: 12px 20px;
            cursor: pointer;
            border-radius: 4px 4px 0 0;
            transition: all 0.2s;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .tab-btn.active, .tab-btn:hover {
            background-color: var(--gold-dim);
            color: #fff;
            border-color: var(--gold-bright);
            box-shadow: 0 0 10px rgba(245, 158, 11, 0.2);
        }

        .top-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 24px;
            border-bottom: 1px solid var(--border-gold);
            padding-bottom: 16px;
        }
        .offer-card {
            background-color: #12100e;
            border: 1px solid rgba(212, 175, 55, 0.25);
            padding: 18px;
            margin-bottom: 16px;
            border-radius: 4px;
            position: relative;
        }
        .offer-card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
        }
        .offer-card-title {
            font-family: 'Cinzel', serif;
            font-size: 1rem;
            color: var(--gold-bright);
        }
        .grid-2 {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 16px;
            margin-bottom: 12px;
        }
        .grid-variants {
            background: rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(212, 175, 55, 0.15);
            padding: 12px;
            border-radius: 4px;
            margin-top: 12px;
            margin-bottom: 12px;
        }
        .variant-row {
            display: flex;
            gap: 10px;
            margin-bottom: 8px;
            align-items: center;
        }
        .variant-row input {
            font-size: 0.85rem;
            padding: 6px 10px;
        }

        .rubrik-section {
            border: 1px solid var(--border-gold);
            background: rgba(20, 18, 16, 0.7);
            padding: 20px;
            margin-bottom: 28px;
            border-radius: 4px;
        }
        .rubrik-header {
            font-family: 'Cinzel', serif;
            font-size: 1.2rem;
            color: var(--gold-bright);
            margin-bottom: 16px;
            padding-bottom: 8px;
            border-bottom: 1px solid rgba(212, 175, 55, 0.3);
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .quick-nav {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-bottom: 24px;
            background: rgba(0,0,0,0.4);
            padding: 12px;
            border-radius: 4px;
            border: 1px solid rgba(212, 175, 55, 0.2);
        }
        .quick-nav a {
            color: var(--gold-primary);
            text-decoration: none;
            font-size: 0.82rem;
            padding: 4px 8px;
            background: rgba(212, 175, 55, 0.1);
            border-radius: 3px;
            transition: all 0.2s;
        }
        .quick-nav a:hover {
            background: var(--gold-dim);
            color: #fff;
        }

        /* Allergene Chips & Box */
        .allergens-box {
            margin-top: 14px;
            margin-bottom: 14px;
            background-color: rgba(0, 0, 0, 0.4);
            border: 1px solid rgba(212, 175, 55, 0.25);
            border-radius: 4px;
            padding: 12px 14px;
        }
        .allergens-title {
            font-family: 'Cinzel', serif;
            font-size: 0.8rem;
            color: var(--gold-primary);
            margin-bottom: 8px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            letter-spacing: 0.5px;
        }
        .allergens-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
            gap: 6px 8px;
        }
        .allergen-chip {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background-color: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(212, 175, 55, 0.2);
            border-radius: 3px;
            padding: 4px 8px;
            cursor: pointer;
            user-select: none;
            transition: all 0.15s ease;
            font-size: 0.78rem;
            color: var(--text-muted);
        }
        .allergen-chip:hover {
            border-color: var(--gold-bright);
            color: var(--text-cream);
            background-color: rgba(212, 175, 55, 0.08);
        }
        .allergen-chip input[type="checkbox"] {
            accent-color: var(--gold-bright);
            width: 14px;
            height: 14px;
            cursor: pointer;
            margin: 0;
        }
        .allergen-chip.active,
        .allergen-chip:has(input:checked) {
            background-color: rgba(212, 175, 55, 0.18);
            border-color: var(--gold-bright);
            color: var(--gold-bright);
            font-weight: 600;
        }
        .allergen-code {
            font-family: 'Cinzel', serif;
            font-weight: 700;
            color: var(--gold-bright);
            font-size: 0.85rem;
        }

        /* Statistik-Dashboard */
        .stats-header-bar {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            margin-bottom: 18px;
            padding: 12px 16px;
            background: rgba(12, 10, 9, 0.55);
            border: 1px solid var(--border-gold);
            border-radius: 4px;
        }
        .readonly-badge {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 6px 12px;
            border-radius: 999px;
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.45);
            color: #6ee7b7;
            font-size: 0.88rem;
            font-weight: 600;
        }
        .stats-meta {
            color: var(--text-muted);
            font-size: 0.88rem;
        }
        .stats-filters {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 12px;
            align-items: end;
            margin-bottom: 22px;
            padding: 16px;
            background: rgba(12, 10, 9, 0.45);
            border: 1px solid rgba(212, 175, 55, 0.22);
            border-radius: 4px;
        }
        .stats-filters .form-group {
            margin-bottom: 0;
        }
        .stats-filters select {
            width: 100%;
            padding: 10px 12px;
            background-color: var(--bg-dark);
            border: 1px solid var(--border-gold);
            color: var(--text-cream);
            font-family: 'Faustina', serif;
            font-size: 0.98rem;
            border-radius: 3px;
        }
        .stats-filters select:focus {
            outline: none;
            border-color: var(--gold-bright);
        }
        .kpi-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
            gap: 14px;
            margin-bottom: 24px;
        }
        .kpi-card {
            background: rgba(12, 10, 9, 0.58);
            border: 1px solid rgba(212, 175, 55, 0.28);
            border-top: 3px solid var(--gold-primary);
            border-radius: 4px;
            padding: 16px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .kpi-label {
            font-family: 'Cinzel', serif;
            font-size: 0.78rem;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            color: var(--text-muted);
        }
        .kpi-value {
            font-family: 'Cinzel', serif;
            font-size: 1.75rem;
            font-weight: 900;
            color: var(--gold-bright);
            line-height: 1.1;
        }
        .kpi-sub {
            font-size: 0.92rem;
            color: var(--text-cream);
            line-height: 1.35;
        }
        .kpi-sub-muted {
            color: var(--text-muted);
            font-size: 0.85rem;
        }
        .stats-card {
            background: rgba(12, 10, 9, 0.5);
            border: 1px solid rgba(212, 175, 55, 0.25);
            border-radius: 4px;
            padding: 20px;
            margin-bottom: 22px;
        }
        .stats-card-header {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid rgba(212, 175, 55, 0.2);
        }
        .stats-card-title {
            font-family: 'Cinzel', serif;
            font-size: 1.1rem;
            color: var(--gold-bright);
            margin-bottom: 2px;
        }
        .stats-card-desc {
            color: var(--text-muted);
            font-size: 0.92rem;
        }
        .segmented-group {
            display: inline-flex;
            flex-wrap: wrap;
            gap: 6px;
        }
        .seg-btn {
            background: rgba(28, 25, 23, 0.9);
            border: 1px solid var(--border-gold);
            color: var(--text-muted);
            padding: 7px 12px;
            font-family: 'Cinzel', serif;
            font-size: 0.78rem;
            font-weight: 700;
            letter-spacing: 0.5px;
            border-radius: 3px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .seg-btn:hover {
            color: var(--text-cream);
            border-color: var(--gold-bright);
        }
        .seg-btn.active {
            background: var(--gold-primary);
            color: #0c0a09;
            border-color: var(--gold-bright);
        }
        .chart-wrap {
            position: relative;
            width: 100%;
            height: 300px;
        }
        .chart-wrap-sm {
            height: 250px;
        }
        .stats-split-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 22px;
        }
        .stats-split-2 .stats-card {
            margin-bottom: 0;
        }
        .weekday-list {
            display: grid;
            grid-template-columns: 1fr;
            gap: 8px;
            margin-top: 18px;
        }
        .weekday-row {
            display: grid;
            grid-template-columns: 155px 1fr auto;
            gap: 12px;
            align-items: center;
            padding: 10px 14px;
            background: rgba(28, 25, 23, 0.75);
            border: 1px solid rgba(212, 175, 55, 0.16);
            border-left: 3px solid var(--gold-dim);
            border-radius: 3px;
        }
        .weekday-row.is-top {
            border-left-color: var(--success);
            background: rgba(16, 185, 129, 0.08);
        }
        .weekday-row.is-weak {
            border-left-color: #f97316;
            background: rgba(249, 115, 22, 0.08);
        }
        .weekday-row.is-rest {
            border-left-color: #57534e;
            opacity: 0.78;
        }
        .weekday-name-col {
            display: flex;
            align-items: center;
            gap: 8px;
            font-family: 'Cinzel', serif;
            font-weight: 700;
            font-size: 0.95rem;
            color: var(--text-cream);
        }
        .day-badge {
            font-family: 'Faustina', serif;
            font-size: 0.75rem;
            font-weight: 600;
            padding: 2px 7px;
            border-radius: 999px;
            white-space: nowrap;
        }
        .day-badge-top {
            background: rgba(16, 185, 129, 0.18);
            border: 1px solid rgba(16, 185, 129, 0.5);
            color: #6ee7b7;
        }
        .day-badge-weak {
            background: rgba(249, 115, 22, 0.18);
            border: 1px solid rgba(249, 115, 22, 0.5);
            color: #fdba74;
        }
        .day-badge-rest {
            background: rgba(120, 113, 108, 0.25);
            border: 1px solid rgba(168, 162, 158, 0.4);
            color: #d6d3d1;
        }
        .weekday-bar-col {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }
        .weekday-progress-track {
            width: 100%;
            height: 8px;
            background: rgba(255, 255, 255, 0.06);
            border-radius: 999px;
            overflow: hidden;
            display: flex;
        }
        .weekday-progress-online {
            background: #f59e0b;
            height: 100%;
        }
        .weekday-progress-manual {
            background: #38bdf8;
            height: 100%;
        }
        .weekday-channel-meta {
            font-size: 0.82rem;
            color: var(--text-muted);
        }
        .weekday-metrics-col {
            text-align: right;
            white-space: nowrap;
        }
        .weekday-metrics-main {
            font-weight: 700;
            color: var(--gold-bright);
            font-size: 1rem;
        }
        .weekday-metrics-sub {
            font-size: 0.82rem;
            color: var(--text-muted);
        }
        .insights-box {
            display: grid;
            grid-template-columns: 1.2fr 1fr;
            gap: 16px;
            background: linear-gradient(135deg, rgba(146, 64, 14, 0.16), rgba(12, 10, 9, 0.72));
            border: 1px solid var(--gold-primary);
            border-radius: 4px;
            padding: 18px 20px;
            margin-bottom: 22px;
        }
        .insights-title {
            font-family: 'Cinzel', serif;
            font-size: 1.05rem;
            color: var(--gold-bright);
            margin-bottom: 10px;
        }
        .insight-item {
            padding: 8px 12px;
            background: rgba(12, 10, 9, 0.55);
            border: 1px solid rgba(212, 175, 55, 0.2);
            border-radius: 3px;
            margin-bottom: 8px;
            font-size: 0.95rem;
        }
        .insight-item:last-child {
            margin-bottom: 0;
        }
        .vault-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
            margin-top: 16px;
        }
        .vault-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            padding: 10px 12px;
            background: rgba(28, 25, 23, 0.75);
            border: 1px solid rgba(212, 175, 55, 0.18);
            border-radius: 3px;
        }
        .stats-empty, .stats-loading {
            text-align: center;
            padding: 40px 20px;
            color: var(--text-muted);
            font-style: italic;
        }
        .legend-inline {
            display: inline-flex;
            flex-wrap: wrap;
            gap: 14px;
            font-size: 0.85rem;
            color: var(--text-muted);
        }
        .legend-dot {
            display: inline-block;
            width: 10px;
            height: 10px;
            border-radius: 2px;
            margin-right: 5px;
            vertical-align: middle;
        }

        @media (max-width: 820px) {
            .stats-split-2,
            .insights-box {
                grid-template-columns: 1fr;
            }
            .weekday-row {
                grid-template-columns: 1fr;
                gap: 8px;
            }
            .weekday-metrics-col {
                text-align: left;
            }
        }

        @media (max-width: 600px) {
            .grid-2 {
                grid-template-columns: 1fr;
            }
            .tabs {
                flex-direction: column;
            }
        }
    </style>
</head>
<body>

    <div class="header">
        <h1>Drachen Schänke Zittau</h1>
        <p>Verwaltung der Wochenangebote & Speisekarte</p>
    </div>

    <div class="container">
        <?php if ($message): ?>
            <div class="alert alert-<?= htmlspecialchars($messageType) ?>">
                <span><?= htmlspecialchars($message) ?></span>
            </div>
        <?php endif; ?>

        <?php if (!$isLoggedIn): ?>
            <!-- Login Formular -->
            <div class="login-box">
                <form method="POST" action="admin.php">
                    <input type="hidden" name="login_action" value="1">
                    <input type="hidden" name="redirect_tab" value="<?= htmlspecialchars($activeTab) ?>">
                    <div class="form-group">
                        <label for="password">Passwort eingeben</label>
                        <input type="password" id="password" name="password" required autofocus placeholder="Passwort...">
                    </div>
                    <button type="submit" class="btn" style="width: 100%;">Anmelden</button>
                </form>
            </div>
        <?php else: ?>
            <!-- Bearbeitungs-Oberfläche -->
            <div class="top-bar">
                <span style="color: var(--gold-primary); font-family: 'Cinzel', serif;">Eingeloggt als Wirt</span>
                <div style="display: flex; gap: 10px; align-items: center;">
                    <a href="tischplan.php" class="btn" style="background: var(--gold-dim); border-color: var(--gold-bright); color: #fff;">📅 Zum Tischplan (iPad)</a>
                    <a href="admin.php?action=logout" class="btn btn-danger">Abmelden</a>
                </div>
            </div>

            <!-- Tab Navigation -->
            <div class="tabs">
                <button type="button" class="tab-btn <?= $activeTab === 'wochenangebote' ? 'active' : '' ?>" data-tab="wochenangebote" onclick="switchTab('wochenangebote')">
                    📜 Wochenangebote
                </button>
                <button type="button" class="tab-btn <?= $activeTab === 'speisekarte' ? 'active' : '' ?>" data-tab="speisekarte" onclick="switchTab('speisekarte')">
                    🍲 Gesamte Speisekarte & Tränke
                </button>
                <button type="button" class="tab-btn <?= $activeTab === 'statistiken' ? 'active' : '' ?>" data-tab="statistiken" onclick="switchTab('statistiken')">
                    📊 Statistiken
                </button>
            </div>

            <!-- TAB 1: WOCHENANGEBOTE -->
            <div id="tab-wochenangebote" style="display: <?= $activeTab === 'wochenangebote' ? 'block' : 'none' ?>;">
                <form method="POST" action="admin.php" id="offers-form">
                    <input type="hidden" name="save_offers" value="1">
                    <input type="hidden" name="active_tab" value="wochenangebote">

                    <div id="offers-container">
                        <?php if (empty($angebote)): ?>
                            <p id="no-offers-msg" style="color: var(--text-muted); text-align: center; margin-bottom: 20px;">
                                Aktuell sind keine Wochenangebote eingetragen. Klicke auf "Neues Angebot hinzufügen".
                            </p>
                        <?php endif; ?>

                        <?php foreach ($angebote as $idx => $item): ?>
                            <div class="offer-card" data-idx="<?= $idx ?>">
                                <div class="offer-card-header">
                                    <span class="offer-card-title">Angebot #<span class="card-num"><?= $idx + 1 ?></span></span>
                                    <button type="button" class="btn btn-danger btn-remove" onclick="removeOffer(this)">Löschen</button>
                                </div>
                                <div class="grid-2">
                                    <div class="form-group">
                                        <label>Gericht / Name *</label>
                                        <input type="text" name="items[<?= $idx ?>][name]" value="<?= htmlspecialchars($item['name'] ?? '') ?>" required placeholder="z.B. Kassler Schnitzel">
                                    </div>
                                    <div class="form-group">
                                        <label>Preis</label>
                                        <input type="text" name="items[<?= $idx ?>][preis]" value="<?= htmlspecialchars($item['preis'] ?? '') ?>" placeholder="z.B. 17 Silber & 90 Kupfer">
                                    </div>
                                </div>
                                <div class="form-group" style="margin-bottom: 0;">
                                    <label>Beschreibung</label>
                                    <textarea name="items[<?= $idx ?>][beschreibung]" rows="2" placeholder="z.B. Mit Grillgemüse und Kartoffelecken"><?= htmlspecialchars($item['beschreibung'] ?? '') ?></textarea>
                                </div>

                                <?php $offerAllergens = $item['allergens'] ?? []; ?>
                                <div class="allergens-box">
                                    <div class="allergens-title">
                                        <span>14 Hauptallergene (EU-LMIV)</span>
                                        <span style="font-size: 0.75rem; color: var(--text-muted); font-family: 'Faustina', serif; font-style: italic;">(Klick zum Auswählen)</span>
                                    </div>
                                    <div class="allergens-grid">
                                        <?php foreach ($ALLERGENS_DEF as $aCode => $aMeta): ?>
                                            <?php $isChecked = in_array($aCode, $offerAllergens, true); ?>
                                            <label class="allergen-chip <?= $isChecked ? 'active' : '' ?>">
                                                <input type="checkbox" 
                                                       name="items[<?= $idx ?>][allergens][]" 
                                                       value="<?= $aCode ?>" 
                                                       <?= $isChecked ? 'checked' : '' ?>
                                                       onchange="this.closest('.allergen-chip').classList.toggle('active', this.checked)">
                                                <span class="allergen-code"><?= $aCode ?></span>
                                                <span><?= htmlspecialchars($aMeta['short']) ?></span>
                                            </label>
                                        <?php endforeach; ?>
                                    </div>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>

                    <button type="button" class="btn btn-add" onclick="addOffer()">+ Neues Wochenangebot hinzufügen</button>

                    <button type="submit" class="btn btn-success">
                        Wochenangebote speichern (angebote.json überschreiben)
                    </button>
                </form>
            </div>

            <!-- TAB 2: SPEISEKARTE & GETRÄNKE -->
            <div id="tab-speisekarte" style="display: <?= $activeTab === 'speisekarte' ? 'block' : 'none' ?>;">
                <!-- Schnellnavigation -->
                <div class="quick-nav">
                    <span style="width:100%; color: var(--gold-bright); font-size:0.8rem; font-family:'Cinzel';">Direktsprung zu Rubrik:</span>
                    <?php foreach ($categoriesDef as $catKey => $catInfo): ?>
                        <a href="#rubrik-<?= $catKey ?>"><?= htmlspecialchars($catInfo['title']) ?></a>
                    <?php endforeach; ?>
                </div>

                <form method="POST" action="admin.php" id="speisekarte-form">
                    <input type="hidden" name="save_speisekarte" value="1">
                    <input type="hidden" name="active_tab" value="speisekarte">

                    <?php foreach ($categoriesDef as $catKey => $catInfo): ?>
                        <?php 
                        $itemsInCat = $speisekarteData[$catKey] ?? []; 
                        ?>
                        <div class="rubrik-section" id="rubrik-<?= $catKey ?>" data-cat="<?= $catKey ?>" data-defaulttype="<?= $catInfo['defaultType'] ?>">
                            <div class="rubrik-header">
                                <span><?= htmlspecialchars($catInfo['title']) ?></span>
                                <span style="font-size: 0.85rem; color: var(--text-muted);">(<span class="item-count"><?= count($itemsInCat) ?></span> Gerichte/Tränke)</span>
                            </div>

                            <div class="cat-items-container">
                                <?php foreach ($itemsInCat as $itemIdx => $item): ?>
                                    <div class="offer-card speise-item" data-idx="<?= $itemIdx ?>">
                                        <div class="offer-card-header">
                                            <span class="offer-card-title">Eintrag #<span class="item-num"><?= $itemIdx + 1 ?></span></span>
                                            <button type="button" class="btn btn-danger btn-remove" onclick="removeSpeiseItem(this)">Löschen</button>
                                        </div>

                                        <input type="hidden" name="categories[<?= $catKey ?>][<?= $itemIdx ?>][id]" value="<?= htmlspecialchars($item['id'] ?? '') ?>">
                                        <input type="hidden" name="categories[<?= $catKey ?>][<?= $itemIdx ?>][type]" value="<?= htmlspecialchars($item['type'] ?? $catInfo['defaultType']) ?>">

                                        <div class="grid-2">
                                            <div class="form-group">
                                                <label>Name des Gerichts / Tranks *</label>
                                                <input type="text" name="categories[<?= $catKey ?>][<?= $itemIdx ?>][name]" value="<?= htmlspecialchars($item['name'] ?? '') ?>" required placeholder="z.B. Knoblauchsuppe">
                                            </div>
                                            <div class="form-group">
                                                <label>Einzelpreis (Standard)</label>
                                                <input type="text" name="categories[<?= $catKey ?>][<?= $itemIdx ?>][price]" value="<?= htmlspecialchars($item['price'] ?? '') ?>" placeholder="z.B. 6 Silber & 90 Kupfer (Freilassen wenn Varianten)">
                                            </div>
                                        </div>

                                        <div class="form-group">
                                            <label>Beschreibung / Zutaten</label>
                                            <textarea name="categories[<?= $catKey ?>][<?= $itemIdx ?>][description]" rows="2" placeholder="z.B. Kräftige Brühe nach Wikinger Art..."><?= htmlspecialchars($item['description'] ?? '') ?></textarea>
                                        </div>

                                        <div class="checkbox-group" style="margin-bottom: 12px;">
                                            <input type="checkbox" id="special_<?= $catKey ?>_<?= $itemIdx ?>" name="categories[<?= $catKey ?>][<?= $itemIdx ?>][isSpecial]" value="1" <?= !empty($item['isSpecial']) ? 'checked' : '' ?>>
                                            <label for="special_<?= $catKey ?>_<?= $itemIdx ?>">Als „HAUS-SPEZIALITÄT“ hervorheben</label>
                                        </div>

                                        <?php $itemAllergens = $item['allergens'] ?? []; ?>
                                        <div class="allergens-box">
                                            <div class="allergens-title">
                                                <span>14 Hauptallergene (EU-LMIV)</span>
                                                <span style="font-size: 0.75rem; color: var(--text-muted); font-family: 'Faustina', serif; font-style: italic;">(Klick zum Auswählen)</span>
                                            </div>
                                            <div class="allergens-grid">
                                                <?php foreach ($ALLERGENS_DEF as $aCode => $aMeta): ?>
                                                    <?php $isChecked = in_array($aCode, $itemAllergens, true); ?>
                                                    <label class="allergen-chip <?= $isChecked ? 'active' : '' ?>">
                                                        <input type="checkbox" 
                                                               name="categories[<?= $catKey ?>][<?= $itemIdx ?>][allergens][]" 
                                                               value="<?= $aCode ?>" 
                                                               <?= $isChecked ? 'checked' : '' ?>
                                                               onchange="this.closest('.allergen-chip').classList.toggle('active', this.checked)">
                                                        <span class="allergen-code"><?= $aCode ?></span>
                                                        <span><?= htmlspecialchars($aMeta['short']) ?></span>
                                                    </label>
                                                <?php endforeach; ?>
                                            </div>
                                        </div>

                                        <!-- Preis-Varianten (z.B. 0,2L / 0,4L oder Rind / Wildschwein) -->
                                        <div class="grid-variants">
                                            <label style="margin-bottom: 8px;">Preisvarianten / Größen (Optional, z.B. 0,2L / 0,4L oder Portionsgrößen):</label>
                                            <div class="variants-container">
                                                <?php 
                                                $variants = $item['variants'] ?? [];
                                                foreach ($variants as $vIdx => $v): 
                                                ?>
                                                    <div class="variant-row">
                                                        <input type="text" name="categories[<?= $catKey ?>][<?= $itemIdx ?>][variants][<?= $vIdx ?>][label]" value="<?= htmlspecialchars($v['label'] ?? '') ?>" placeholder="Bezeichnung (z.B. 0,2L)">
                                                        <input type="text" name="categories[<?= $catKey ?>][<?= $itemIdx ?>][variants][<?= $vIdx ?>][price]" value="<?= htmlspecialchars($v['price'] ?? '') ?>" placeholder="Preis (z.B. 3 Silber & 20 Kupfer)">
                                                        <button type="button" class="btn btn-danger btn-small" onclick="removeVariant(this)">✕</button>
                                                    </div>
                                                <?php endforeach; ?>
                                            </div>
                                            <button type="button" class="btn btn-add btn-small" style="margin-top: 6px; margin-bottom: 0;" onclick="addVariant(this, '<?= $catKey ?>')">+ Variante hinzufügen</button>
                                        </div>
                                    </div>
                                <?php endforeach; ?>
                            </div>

                            <button type="button" class="btn btn-add" onclick="addSpeiseItem('<?= $catKey ?>')">+ Neues Gericht/Trank in <?= htmlspecialchars($catInfo['title']) ?> hinzufügen</button>
                        </div>
                    <?php endforeach; ?>

                    <button type="submit" class="btn btn-success">
                        Gesamte Speisekarte speichern (speisekarte.json überschreiben)
                    </button>
                </form>
            </div>

            <!-- TAB 3: STATISTIKEN (READ-ONLY) -->
            <div id="tab-statistiken" style="display: <?= $activeTab === 'statistiken' ? 'block' : 'none' ?>;">
                <div class="stats-header-bar">
                    <span class="readonly-badge">🔒 Nur-Lese-Modus (Read-Only) · Keine personenbezogenen Daten</span>
                    <span class="stats-meta" id="stats-generated-at">Wird geladen...</span>
                </div>

                <!-- Filterleiste -->
                <div class="stats-filters">
                    <div class="form-group">
                        <label for="filter-range">Zeitraum</label>
                        <select id="filter-range" onchange="loadStats(true)">
                            <option value="all" selected>Gesamter Zeitraum</option>
                            <option value="this_year">Dieses Jahr</option>
                            <option value="last_12m">Letzte 12 Monate</option>
                            <option value="last_90d">Letzte 90 Tage</option>
                            <option value="last_30d">Letzte 30 Tage</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="filter-channel">Buchungskanal</label>
                        <select id="filter-channel" onchange="loadStats(true)">
                            <option value="all" selected>Alle (Online &amp; Manuell)</option>
                            <option value="online">Nur Online-Buchungen</option>
                            <option value="manual">Nur Manuell / Telefon (Tischplan)</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="filter-status">Buchungsstatus</label>
                        <select id="filter-status" onchange="loadStats(true)">
                            <option value="active" selected>Bestätigt &amp; Großgruppen-Anfragen</option>
                            <option value="confirmed">Nur direkt bestätigt</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="filter-date-basis">Zeitraum-Bezug</label>
                        <select id="filter-date-basis" onchange="loadStats(true)">
                            <option value="visit" selected>Für wann (Besuchstag)</option>
                            <option value="booking">Wann gebucht (Eingangstag)</option>
                        </select>
                    </div>
                    <div>
                        <button type="button" class="btn" style="width: 100%;" onclick="loadStats(true)">🔄 Aktualisieren</button>
                    </div>
                </div>

                <div id="stats-feedback"></div>

                <div id="stats-content" style="display: none;">
                    <!-- KPI-Karten -->
                    <div class="kpi-grid" id="stats-kpi-grid"></div>

                    <!-- Sektion 1: Monatsentwicklung -->
                    <div class="stats-card">
                        <div class="stats-card-header">
                            <div>
                                <div class="stats-card-title">📅 Entwicklung pro Monat</div>
                                <div class="stats-card-desc">Verteilung auf Online-Buchungen und manuelle Tischplan-Einträge im Zeitverlauf</div>
                            </div>
                            <div class="segmented-group">
                                <button type="button" class="seg-btn active" data-monthly-metric="guests" onclick="setMonthlyMetric('guests')">Personen (Gäste)</button>
                                <button type="button" class="seg-btn" data-monthly-metric="bookings" onclick="setMonthlyMetric('bookings')">Buchungen</button>
                            </div>
                        </div>
                        <div class="legend-inline" style="margin-bottom: 12px;">
                            <span><span class="legend-dot" style="background: #f59e0b;"></span>Online-Buchungen</span>
                            <span><span class="legend-dot" style="background: #38bdf8;"></span>Manuell / Telefon (Tischplan)</span>
                        </div>
                        <div class="chart-wrap">
                            <canvas id="chart-monthly"></canvas>
                        </div>
                    </div>

                    <!-- Sektion 2: Wochentags-Auswertung (Wann eingegangen vs. Für wann gebucht) -->
                    <div class="stats-card">
                        <div class="stats-card-header">
                            <div>
                                <div class="stats-card-title">📊 Wochentage (Montag – Sonntag)</div>
                                <div class="stats-card-desc" id="weekdays-subtitle">Wann gehen Buchungen ein vs. für welchen Tag wird gebucht?</div>
                            </div>
                            <div style="display: flex; flex-wrap: wrap; gap: 10px;">
                                <div class="segmented-group">
                                    <button type="button" class="seg-btn active" data-wd-perspective="created" onclick="setWeekdayPerspective('created')">📥 Wann eingetragen (Eingang)</button>
                                    <button type="button" class="seg-btn" data-wd-perspective="visit" onclick="setWeekdayPerspective('visit')">🍽️ Für wann terminiert (Besuchstag)</button>
                                </div>
                                <div class="segmented-group">
                                    <button type="button" class="seg-btn active" data-wd-metric="guests" onclick="setWeekdayMetric('guests')">Personen</button>
                                    <button type="button" class="seg-btn" data-wd-metric="bookings" onclick="setWeekdayMetric('bookings')">Buchungen</button>
                                </div>
                                <div class="segmented-group">
                                    <button type="button" class="seg-btn active" data-wd-sort="chrono" onclick="setWeekdaySort('chrono')">Mo – So</button>
                                    <button type="button" class="seg-btn" data-wd-sort="rank" onclick="setWeekdaySort('rank')">Stärkste zuerst</button>
                                </div>
                            </div>
                        </div>

                        <div class="legend-inline" style="margin-bottom: 12px;">
                            <span><span class="legend-dot" style="background: #f59e0b;"></span>Online</span>
                            <span><span class="legend-dot" style="background: #38bdf8;"></span>Manuell / Telefon</span>
                            <span><span class="legend-dot" style="background: #57534e;"></span>Ruhetag (Dienstag)</span>
                        </div>

                        <div class="chart-wrap">
                            <canvas id="chart-weekdays"></canvas>
                        </div>

                        <div class="weekday-list" id="weekday-list"></div>
                    </div>

                    <!-- Sektion 3: Schwächste Öffnungstage & Angebots-Empfehlung -->
                    <div class="insights-box" id="stats-insights-box"></div>

                    <!-- Sektion 4: Wohin wird gebucht & Beliebteste Uhrzeiten -->
                    <div class="stats-split-2">
                        <div class="stats-card">
                            <div class="stats-card-header">
                                <div>
                                    <div class="stats-card-title">🏰 Wohin wird gebucht? (Gewölbe / Bereiche)</div>
                                    <div class="stats-card-desc">Verteilung nach Personen und Buchungen inkl. Online/Manuell</div>
                                </div>
                            </div>
                            <div class="chart-wrap chart-wrap-sm">
                                <canvas id="chart-vaults"></canvas>
                            </div>
                            <div class="vault-list" id="vault-list"></div>
                        </div>

                        <div class="stats-card">
                            <div class="stats-card-header">
                                <div>
                                    <div class="stats-card-title">⏰ Beliebteste Uhrzeiten</div>
                                    <div class="stats-card-desc">Personen &amp; Buchungen je Termin-Uhrzeit</div>
                                </div>
                            </div>
                            <div class="chart-wrap">
                                <canvas id="chart-timeslots"></canvas>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <script>
                let statsLoadedOnce = false;
                let lastStatsData = null;
                let monthlyMetric = 'guests';
                let weekdayPerspective = 'created';
                let weekdayMetric = 'guests';
                let weekdaySort = 'chrono';
                const statsCharts = {
                    monthly: null,
                    weekdays: null,
                    vaults: null,
                    timeslots: null
                };

                function switchTab(tabName) {
                    const allowed = ['wochenangebote', 'speisekarte', 'statistiken'];
                    const target = allowed.includes(tabName) ? tabName : 'wochenangebote';

                    allowed.forEach(t => {
                        const panel = document.getElementById('tab-' + t);
                        if (panel) {
                            panel.style.display = t === target ? 'block' : 'none';
                        }
                    });

                    document.querySelectorAll('.tab-btn').forEach(btn => {
                        btn.classList.toggle('active', btn.getAttribute('data-tab') === target);
                    });

                    if (window.history && window.history.replaceState) {
                        const url = new URL(window.location.href);
                        if (target === 'wochenangebote') {
                            url.searchParams.delete('tab');
                        } else {
                            url.searchParams.set('tab', target);
                        }
                        window.history.replaceState(null, '', url.toString());
                    }

                    if (target === 'statistiken' && !statsLoadedOnce) {
                        loadStats(false);
                    }
                }

                function escapeHtml(str) {
                    return String(str ?? '')
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;');
                }

                function formatInt(num) {
                    return Number(num || 0).toLocaleString('de-DE');
                }

                function formatDec(num) {
                    return Number(num || 0).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
                }

                function destroyChart(key) {
                    if (statsCharts[key]) {
                        statsCharts[key].destroy();
                        statsCharts[key] = null;
                    }
                }

                function setMonthlyMetric(metric) {
                    monthlyMetric = metric;
                    document.querySelectorAll('[data-monthly-metric]').forEach(b => {
                        b.classList.toggle('active', b.getAttribute('data-monthly-metric') === metric);
                    });
                    if (lastStatsData) renderMonthlyChart(lastStatsData);
                }

                function setWeekdayPerspective(perspective) {
                    weekdayPerspective = perspective;
                    document.querySelectorAll('[data-wd-perspective]').forEach(b => {
                        b.classList.toggle('active', b.getAttribute('data-wd-perspective') === perspective);
                    });
                    if (lastStatsData) renderWeekdaysSection(lastStatsData);
                }

                function setWeekdayMetric(metric) {
                    weekdayMetric = metric;
                    document.querySelectorAll('[data-wd-metric]').forEach(b => {
                        b.classList.toggle('active', b.getAttribute('data-wd-metric') === metric);
                    });
                    if (lastStatsData) renderWeekdaysSection(lastStatsData);
                }

                function setWeekdaySort(sortMode) {
                    weekdaySort = sortMode;
                    document.querySelectorAll('[data-wd-sort]').forEach(b => {
                        b.classList.toggle('active', b.getAttribute('data-wd-sort') === sortMode);
                    });
                    if (lastStatsData) renderWeekdaysSection(lastStatsData);
                }

                async function loadStats(forceReload) {
                    const feedbackEl = document.getElementById('stats-feedback');
                    const contentEl = document.getElementById('stats-content');
                    const generatedEl = document.getElementById('stats-generated-at');

                    if (!forceReload && statsLoadedOnce && lastStatsData) {
                        return;
                    }

                    feedbackEl.innerHTML = '<div class="stats-loading">⏳ Lade schreibgeschützte Statistiken aus der Reservierungs-Datenbank...</div>';
                    contentEl.style.display = 'none';

                    const params = new URLSearchParams({
                        range: document.getElementById('filter-range').value,
                        channel: document.getElementById('filter-channel').value,
                        status: document.getElementById('filter-status').value,
                        dateBasis: document.getElementById('filter-date-basis').value
                    });

                    try {
                        const res = await fetch('get-stats.php?' + params.toString(), {
                            method: 'GET',
                            credentials: 'same-origin',
                            cache: 'no-store'
                        });

                        if (res.status === 401) {
                            feedbackEl.innerHTML = '<div class="alert alert-error">Sitzung abgelaufen. Bitte Seite neu laden und erneut anmelden.</div>';
                            return;
                        }

                        const data = await res.json();
                        if (!res.ok || !data.success) {
                            feedbackEl.innerHTML = `<div class="alert alert-error">${escapeHtml(data.error || 'Fehler beim Laden der Statistiken.')}</div>`;
                            return;
                        }

                        statsLoadedOnce = true;
                        lastStatsData = data;
                        generatedEl.textContent = 'Stand: ' + escapeHtml(data.generatedAt) + ' Uhr';

                        if (!data.hasDatabase && data.kpis.totalBookings === 0 && data.kpis.cancelledBookings === 0) {
                            feedbackEl.innerHTML = '<div class="stats-empty">Noch keine Reservierungs-Datenbank vorhanden (<code>public/data/reservations.sqlite</code>). Sobald erste Reservierungen vorliegen, erscheinen hier alle Auswertungen.</div>';
                            return;
                        }

                        if (data.kpis.totalBookings === 0 && data.kpis.cancelledBookings === 0) {
                            feedbackEl.innerHTML = '<div class="stats-empty">Für die gewählten Filter liegen aktuell keine Buchungen vor.</div>';
                            return;
                        }

                        feedbackEl.innerHTML = '';
                        contentEl.style.display = 'block';
                        renderAllStats(data);
                    } catch (err) {
                        feedbackEl.innerHTML = '<div class="alert alert-error">Verbindungsfehler beim Laden der Statistiken.</div>';
                    }
                }

                function renderAllStats(data) {
                    renderKpis(data.kpis);
                    renderMonthlyChart(data);
                    renderWeekdaysSection(data);
                    renderInsightsBox(data);
                    renderVaultsSection(data);
                    renderTimeSlotsChart(data);
                }

                function renderKpis(kpis) {
                    const grid = document.getElementById('stats-kpi-grid');
                    grid.innerHTML = `
                        <div class="kpi-card">
                            <div class="kpi-label">Gäste gesamt</div>
                            <div class="kpi-value">${formatInt(kpis.totalGuests)}</div>
                            <div class="kpi-sub">aus <strong>${formatInt(kpis.totalBookings)}</strong> Buchungen</div>
                            <div class="kpi-sub-muted">Bestätigt: ${formatInt(kpis.confirmedBookings)} (${formatInt(kpis.confirmedGuests)} Pers.)</div>
                        </div>
                        <div class="kpi-card">
                            <div class="kpi-label">Online vs. Manuell</div>
                            <div class="kpi-value">${formatDec(kpis.onlineShareBookingsPercent)} %</div>
                            <div class="kpi-sub"><strong>Online:</strong> ${formatInt(kpis.onlineBookings)} Buch. (${formatInt(kpis.onlineGuests)} Pers.)</div>
                            <div class="kpi-sub-muted"><strong>Manuell/Tel.:</strong> ${formatInt(kpis.manualBookings)} Buch. (${formatInt(kpis.manualGuests)} Pers.)</div>
                        </div>
                        <div class="kpi-card">
                            <div class="kpi-label">Ø Gruppengröße</div>
                            <div class="kpi-value">${formatDec(kpis.avgGroupSize)}</div>
                            <div class="kpi-sub">Personen pro Buchung</div>
                            <div class="kpi-sub-muted">Online-Gästeanteil: ${formatDec(kpis.onlineShareGuestsPercent)} %</div>
                        </div>
                        <div class="kpi-card">
                            <div class="kpi-label">Großgruppen (≥11 Pers.)</div>
                            <div class="kpi-value">${formatInt(kpis.inquiryBookings)}</div>
                            <div class="kpi-sub">Voranfragen gesamt</div>
                            <div class="kpi-sub-muted">${formatInt(kpis.inquiryGuests)} angekündigte Gäste</div>
                        </div>
                        <div class="kpi-card">
                            <div class="kpi-label">Stornierungen</div>
                            <div class="kpi-value">${formatDec(kpis.cancellationRatePercent)} %</div>
                            <div class="kpi-sub"><strong>${formatInt(kpis.cancelledBookings)}</strong> storniert</div>
                            <div class="kpi-sub-muted">${formatInt(kpis.cancelledGuests)} stornierte Plätze (separat)</div>
                        </div>
                    `;
                }

                function renderMonthlyChart(data) {
                    destroyChart('monthly');
                    const canvas = document.getElementById('chart-monthly');
                    if (!canvas || typeof Chart === 'undefined') return;

                    const items = data.monthly || [];
                    const isGuests = monthlyMetric === 'guests';

                    statsCharts.monthly = new Chart(canvas, {
                        type: 'bar',
                        data: {
                            labels: items.map(m => m.label),
                            datasets: [
                                {
                                    label: 'Online',
                                    data: items.map(m => isGuests ? m.onlineGuests : m.onlineBookings),
                                    backgroundColor: 'rgba(245, 158, 11, 0.85)',
                                    borderColor: '#f59e0b',
                                    borderWidth: 1,
                                    borderRadius: 3
                                },
                                {
                                    label: 'Manuell / Telefon',
                                    data: items.map(m => isGuests ? m.manualGuests : m.manualBookings),
                                    backgroundColor: 'rgba(56, 189, 248, 0.8)',
                                    borderColor: '#38bdf8',
                                    borderWidth: 1,
                                    borderRadius: 3
                                }
                            ]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            interaction: { mode: 'index', intersect: false },
                            plugins: {
                                legend: { display: false },
                                tooltip: {
                                    backgroundColor: '#1c1917',
                                    borderColor: '#d4af37',
                                    borderWidth: 1,
                                    titleColor: '#f59e0b',
                                    bodyColor: '#f5f5f4',
                                    callbacks: {
                                        afterBody: function(contexts) {
                                            const idx = contexts[0]?.dataIndex;
                                            const item = items[idx];
                                            if (!item) return [];
                                            return [
                                                `Gesamt: ${formatInt(item.bookings)} Buchungen · ${formatInt(item.guests)} Personen`,
                                                `Online: ${formatInt(item.onlineBookings)} Buch. (${formatInt(item.onlineGuests)} Pers.)`,
                                                `Manuell: ${formatInt(item.manualBookings)} Buch. (${formatInt(item.manualGuests)} Pers.)`
                                            ];
                                        }
                                    }
                                }
                            },
                            scales: {
                                x: {
                                    stacked: true,
                                    ticks: { color: '#a8a29e' },
                                    grid: { color: 'rgba(212, 175, 55, 0.08)' }
                                },
                                y: {
                                    stacked: true,
                                    beginAtZero: true,
                                    ticks: { color: '#a8a29e', precision: 0 },
                                    grid: { color: 'rgba(212, 175, 55, 0.12)' }
                                }
                            }
                        }
                    });
                }

                function renderWeekdaysSection(data) {
                    const isCreated = weekdayPerspective === 'created';
                    const isGuests = weekdayMetric === 'guests';
                    const items = (isCreated ? data.weekdaysByBookingCreated : data.weekdaysByVisitDate) || [];

                    const subtitleEl = document.getElementById('weekdays-subtitle');
                    subtitleEl.textContent = isCreated
                        ? 'Wann wurde die Buchung eingetragen? (Zeigt die stärksten Bestell-Tage wie z. B. Montag oder Dienstag)'
                        : 'Für welchen Wochentag liegt der Besuchstermin? (Zeigt starke & schwache Restaurant-Tage, Dienstag = Ruhetag)';

                    // Top- und schwächste Tage bestimmen
                    const openOrAll = isCreated ? items : items.filter(d => !d.isRestDay);
                    const sortedForBadges = [...openOrAll].filter(d => d.bookings > 0).sort((a, b) => (b.guests - a.guests) || (b.bookings - a.bookings));
                    const topDayIndices = new Set(sortedForBadges.slice(0, 2).map(d => d.dayIndex));

                    const weakCandidates = [...openOrAll].sort((a, b) => (a.guests - b.guests) || (a.bookings - b.bookings));
                    const totalInView = openOrAll.reduce((acc, d) => acc + d.bookings, 0);
                    const weakDayIndices = new Set(
                        totalInView > 0
                            ? weakCandidates.filter(d => !topDayIndices.has(d.dayIndex)).slice(0, 2).map(d => d.dayIndex)
                            : []
                    );

                    // Chart immer Mo–So zeichnen
                    destroyChart('weekdays');
                    const canvas = document.getElementById('chart-weekdays');
                    if (canvas && typeof Chart !== 'undefined') {
                        statsCharts.weekdays = new Chart(canvas, {
                            type: 'bar',
                            data: {
                                labels: items.map(d => d.isRestDay && !isCreated ? `${d.name} (Ruhetag)` : d.name),
                                datasets: [
                                    {
                                        label: 'Online',
                                        data: items.map(d => isGuests ? d.onlineGuests : d.onlineBookings),
                                        backgroundColor: items.map(d => (!isCreated && d.isRestDay) ? 'rgba(87, 83, 78, 0.7)' : 'rgba(245, 158, 11, 0.88)'),
                                        borderColor: items.map(d => (!isCreated && d.isRestDay) ? '#78716c' : '#f59e0b'),
                                        borderWidth: 1,
                                        borderRadius: 3
                                    },
                                    {
                                        label: 'Manuell / Telefon',
                                        data: items.map(d => isGuests ? d.manualGuests : d.manualBookings),
                                        backgroundColor: items.map(d => (!isCreated && d.isRestDay) ? 'rgba(120, 113, 108, 0.5)' : 'rgba(56, 189, 248, 0.82)'),
                                        borderColor: items.map(d => (!isCreated && d.isRestDay) ? '#a8a29e' : '#38bdf8'),
                                        borderWidth: 1,
                                        borderRadius: 3
                                    }
                                ]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                interaction: { mode: 'index', intersect: false },
                                plugins: {
                                    legend: { display: false },
                                    tooltip: {
                                        backgroundColor: '#1c1917',
                                        borderColor: '#d4af37',
                                        borderWidth: 1,
                                        titleColor: '#f59e0b',
                                        bodyColor: '#f5f5f4',
                                        callbacks: {
                                            afterBody: function(contexts) {
                                                const idx = contexts[0]?.dataIndex;
                                                const d = items[idx];
                                                if (!d) return [];
                                                const lines = [
                                                    `Gesamt: ${formatInt(d.bookings)} Buchungen · ${formatInt(d.guests)} Personen (${formatDec(isGuests ? d.shareGuestsPercent : d.shareBookingsPercent)} %)`,
                                                    `Online: ${formatInt(d.onlineBookings)} Buch. · ${formatInt(d.onlineGuests)} Pers.`,
                                                    `Manuell: ${formatInt(d.manualBookings)} Buch. · ${formatInt(d.manualGuests)} Pers.`,
                                                    `Ø Gruppengröße: ${formatDec(d.avgGuests)} Pers.`
                                                ];
                                                if (!isCreated && d.isRestDay) {
                                                    lines.push('Hinweis: Regulärer Ruhetag');
                                                }
                                                return lines;
                                            }
                                        }
                                    }
                                },
                                scales: {
                                    x: {
                                        stacked: true,
                                        ticks: { color: '#a8a29e' },
                                        grid: { color: 'rgba(212, 175, 55, 0.08)' }
                                    },
                                    y: {
                                        stacked: true,
                                        beginAtZero: true,
                                        ticks: { color: '#a8a29e', precision: 0 },
                                        grid: { color: 'rgba(212, 175, 55, 0.12)' }
                                    }
                                }
                            }
                        });
                    }

                    // Liste (sortierbar Mo–So oder stärkste zuerst)
                    const listEl = document.getElementById('weekday-list');
                    const maxVal = Math.max(1, ...items.map(d => isGuests ? d.guests : d.bookings));
                    const displayItems = weekdaySort === 'rank'
                        ? [...items].sort((a, b) => {
                            const av = isGuests ? a.guests : a.bookings;
                            const bv = isGuests ? b.guests : b.bookings;
                            return (bv - av) || (b.bookings - a.bookings) || (a.dayIndex - b.dayIndex);
                        })
                        : items;

                    listEl.innerHTML = displayItems.map(d => {
                        const isTop = topDayIndices.has(d.dayIndex);
                        const isWeak = weakDayIndices.has(d.dayIndex);
                        const isRest = !isCreated && d.isRestDay;
                        const rowCls = isRest ? 'is-rest' : (isTop ? 'is-top' : (isWeak ? 'is-weak' : ''));

                        let badgeHtml = '';
                        if (isRest) {
                            badgeHtml = '<span class="day-badge day-badge-rest">☾ Ruhetag</span>';
                        } else if (isTop) {
                            badgeHtml = '<span class="day-badge day-badge-top">★ Top-Tag</span>';
                        } else if (isWeak) {
                            badgeHtml = '<span class="day-badge day-badge-weak">▼ Schwächer</span>';
                        }

                        const onlineVal = isGuests ? d.onlineGuests : d.onlineBookings;
                        const manualVal = isGuests ? d.manualGuests : d.manualBookings;
                        const onlineWidth = Math.round((onlineVal / maxVal) * 100);
                        const manualWidth = Math.round((manualVal / maxVal) * 100);
                        const sharePct = isGuests ? d.shareGuestsPercent : d.shareBookingsPercent;

                        return `
                            <div class="weekday-row ${rowCls}">
                                <div class="weekday-name-col">
                                    <span>${escapeHtml(d.name)}</span>
                                    ${badgeHtml}
                                </div>
                                <div class="weekday-bar-col">
                                    <div class="weekday-progress-track">
                                        <div class="weekday-progress-online" style="width: ${onlineWidth}%;"></div>
                                        <div class="weekday-progress-manual" style="width: ${manualWidth}%;"></div>
                                    </div>
                                    <div class="weekday-channel-meta">
                                        Online: <strong>${formatInt(d.onlineBookings)}</strong> Buch. (${formatInt(d.onlineGuests)} Pers.)
                                        · Manuell: <strong>${formatInt(d.manualBookings)}</strong> Buch. (${formatInt(d.manualGuests)} Pers.)
                                    </div>
                                </div>
                                <div class="weekday-metrics-col">
                                    <div class="weekday-metrics-main">${formatInt(d.guests)} Pers. · ${formatInt(d.bookings)} Buch.</div>
                                    <div class="weekday-metrics-sub">Anteil: ${formatDec(sharePct)} % · Ø ${formatDec(d.avgGuests)} Pers.</div>
                                </div>
                            </div>
                        `;
                    }).join('');
                }

                function renderInsightsBox(data) {
                    const box = document.getElementById('stats-insights-box');
                    const ins = data.insights || {};
                    const weakest = ins.weakestOpenVisitDays || [];
                    const strongestOnline = ins.strongestOnlineCreatedDays || [];
                    const strongestVisit = ins.strongestVisitDays || [];
                    const restDays = (ins.restDays || []).join(', ') || 'Keine';

                    const weakHtml = weakest.length > 0
                        ? weakest.map(d => {
                            const diffTxt = d.diffFromAvgPercent < 0
                                ? `${formatDec(Math.abs(d.diffFromAvgPercent))} % unter Ø`
                                : `${formatDec(d.diffFromAvgPercent)} % ggü. Ø`;
                            return `
                                <div class="insight-item">
                                    <strong>${escapeHtml(d.name)}</strong>: ${formatInt(d.guests)} Gäste (${formatInt(d.bookings)} Buchungen) —
                                    <span style="color: #fdba74;">${diffTxt}</span>
                                    <span class="kpi-sub-muted"> (Öffnungstags-Ø: ${formatDec(ins.avgOpenDayGuests)} Gäste)</span>
                                </div>
                            `;
                        }).join('')
                        : '<div class="insight-item">Noch zu wenig Daten für eine Schwachstellen-Analyse.</div>';

                    const onlineTopHtml = strongestOnline.length > 0
                        ? strongestOnline.map(d => `<strong>${escapeHtml(d.name)}</strong> (${formatInt(d.onlineBookings)} Online-Buch. / ${formatInt(d.onlineGuests)} Pers.)`).join(' &amp; ')
                        : 'Noch keine Online-Eingänge mit Zeitstempel';

                    const visitTopHtml = strongestVisit.length > 0
                        ? strongestVisit.map(d => `<strong>${escapeHtml(d.name)}</strong> (${formatInt(d.guests)} Pers.)`).join(' &amp; ')
                        : 'Keine Daten';

                    box.innerHTML = `
                        <div>
                            <div class="insights-title">🎯 Schwächste Öffnungstage (Angebots-Potenzial)</div>
                            ${weakHtml}
                            <div style="margin-top: 12px;">
                                <button type="button" class="btn" onclick="switchTab('wochenangebote')">
                                    📜 Passendes Wochenangebot anlegen →
                                </button>
                            </div>
                        </div>
                        <div>
                            <div class="insights-title">📣 Timing &amp; Auslastung auf einen Blick</div>
                            <div class="insight-item">
                                <strong>Stärkste Online-Buchungstage (Eingang):</strong><br>
                                ${onlineTopHtml}
                            </div>
                            <div class="insight-item">
                                <strong>Stärkste Besuchstage:</strong><br>
                                ${visitTopHtml}
                            </div>
                            <div class="insight-item">
                                <strong>Regulärer Ruhetag (ausgeklammert):</strong> ${escapeHtml(restDays)}
                            </div>
                        </div>
                    `;
                }

                function renderVaultsSection(data) {
                    destroyChart('vaults');
                    const vaults = data.vaults || [];
                    const canvas = document.getElementById('chart-vaults');
                    const palette = ['#f59e0b', '#38bdf8', '#10b981', '#a78bfa', '#f97316'];

                    if (canvas && typeof Chart !== 'undefined') {
                        statsCharts.vaults = new Chart(canvas, {
                            type: 'doughnut',
                            data: {
                                labels: vaults.map(v => v.name),
                                datasets: [{
                                    data: vaults.map(v => v.guests),
                                    backgroundColor: vaults.map((_, i) => palette[i % palette.length]),
                                    borderColor: '#1c1917',
                                    borderWidth: 2
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: {
                                    legend: {
                                        position: 'bottom',
                                        labels: { color: '#f5f5f4', font: { family: 'Faustina' } }
                                    },
                                    tooltip: {
                                        backgroundColor: '#1c1917',
                                        borderColor: '#d4af37',
                                        borderWidth: 1,
                                        titleColor: '#f59e0b',
                                        bodyColor: '#f5f5f4',
                                        callbacks: {
                                            label: function(ctx) {
                                                const v = vaults[ctx.dataIndex];
                                                if (!v) return '';
                                                return ` ${v.name}: ${formatInt(v.guests)} Pers. (${formatDec(v.shareGuestsPercent)} %) · ${formatInt(v.bookings)} Buch.`;
                                            }
                                        }
                                    }
                                }
                            }
                        });
                    }

                    const listEl = document.getElementById('vault-list');
                    listEl.innerHTML = vaults.map((v, idx) => `
                        <div class="vault-item">
                            <div>
                                <div style="font-family: 'Cinzel', serif; font-weight: 700; color: var(--gold-bright);">
                                    <span class="legend-dot" style="background: ${palette[idx % palette.length]};"></span>
                                    ${escapeHtml(v.name)}
                                </div>
                                <div class="kpi-sub-muted">
                                    Online: ${formatInt(v.onlineBookings)} Buch. (${formatInt(v.onlineGuests)} Pers.) ·
                                    Manuell: ${formatInt(v.manualBookings)} Buch. (${formatInt(v.manualGuests)} Pers.)
                                </div>
                            </div>
                            <div style="text-align: right; white-space: nowrap;">
                                <div style="font-weight: 700; color: var(--text-cream);">${formatInt(v.guests)} Pers.</div>
                                <div class="kpi-sub-muted">${formatInt(v.bookings)} Buch. · ${formatDec(v.shareGuestsPercent)} %</div>
                            </div>
                        </div>
                    `).join('');
                }

                function renderTimeSlotsChart(data) {
                    destroyChart('timeslots');
                    const slots = data.timeSlots || [];
                    const canvas = document.getElementById('chart-timeslots');
                    if (!canvas || typeof Chart === 'undefined') return;

                    statsCharts.timeslots = new Chart(canvas, {
                        type: 'bar',
                        data: {
                            labels: slots.map(s => s.time + ' Uhr'),
                            datasets: [
                                {
                                    label: 'Online',
                                    data: slots.map(s => s.onlineGuests),
                                    backgroundColor: 'rgba(245, 158, 11, 0.86)',
                                    borderColor: '#f59e0b',
                                    borderWidth: 1,
                                    borderRadius: 3
                                },
                                {
                                    label: 'Manuell / Telefon',
                                    data: slots.map(s => s.manualGuests),
                                    backgroundColor: 'rgba(56, 189, 248, 0.82)',
                                    borderColor: '#38bdf8',
                                    borderWidth: 1,
                                    borderRadius: 3
                                }
                            ]
                        },
                        options: {
                            indexAxis: 'y',
                            responsive: true,
                            maintainAspectRatio: false,
                            interaction: { mode: 'index', intersect: false },
                            plugins: {
                                legend: {
                                    position: 'bottom',
                                    labels: { color: '#a8a29e', font: { family: 'Faustina' } }
                                },
                                tooltip: {
                                    backgroundColor: '#1c1917',
                                    borderColor: '#d4af37',
                                    borderWidth: 1,
                                    titleColor: '#f59e0b',
                                    bodyColor: '#f5f5f4',
                                    callbacks: {
                                        afterBody: function(contexts) {
                                            const idx = contexts[0]?.dataIndex;
                                            const s = slots[idx];
                                            if (!s) return [];
                                            return [
                                                `Gesamt: ${formatInt(s.guests)} Pers. (${formatInt(s.bookings)} Buch.)`,
                                                `Online: ${formatInt(s.onlineGuests)} Pers. · Manuell: ${formatInt(s.manualGuests)} Pers.`
                                            ];
                                        }
                                    }
                                }
                            },
                            scales: {
                                x: {
                                    stacked: true,
                                    beginAtZero: true,
                                    ticks: { color: '#a8a29e', precision: 0 },
                                    grid: { color: 'rgba(212, 175, 55, 0.12)' }
                                },
                                y: {
                                    stacked: true,
                                    ticks: { color: '#f5f5f4' },
                                    grid: { color: 'rgba(212, 175, 55, 0.06)' }
                                }
                            }
                        }
                    });
                }

                document.addEventListener('DOMContentLoaded', function() {
                    const initialTab = <?= json_encode($activeTab) ?>;
                    if (initialTab === 'statistiken') {
                        loadStats(false);
                    }
                });

                const ALLERGENS_CLIENT_LIST = [
                    { code: 'A', short: 'Gluten' },
                    { code: 'B', short: 'Krebstiere' },
                    { code: 'C', short: 'Eier' },
                    { code: 'D', short: 'Fisch' },
                    { code: 'E', short: 'Erdnüsse' },
                    { code: 'F', short: 'Soja' },
                    { code: 'G', short: 'Milch/Laktose' },
                    { code: 'H', short: 'Schalenfrüchte' },
                    { code: 'I', short: 'Sellerie' },
                    { code: 'J', short: 'Senf' },
                    { code: 'K', short: 'Sesam' },
                    { code: 'L', short: 'Sulfite' },
                    { code: 'M', short: 'Lupinen' },
                    { code: 'N', short: 'Weichtiere' }
                ];

                function renderAllergensBox(fieldNamePrefix) {
                    const chips = ALLERGENS_CLIENT_LIST.map(a => `
                        <label class="allergen-chip">
                            <input type="checkbox" name="${fieldNamePrefix}[allergens][]" value="${a.code}" onchange="this.closest('.allergen-chip').classList.toggle('active', this.checked)">
                            <span class="allergen-code">${a.code}</span>
                            <span>${a.short}</span>
                        </label>
                    `).join('');

                    return `
                        <div class="allergens-box">
                            <div class="allergens-title">
                                <span>14 Hauptallergene (EU-LMIV)</span>
                                <span style="font-size: 0.75rem; color: var(--text-muted); font-family: 'Faustina', serif; font-style: italic;">(Klick zum Auswählen)</span>
                            </div>
                            <div class="allergens-grid">
                                ${chips}
                            </div>
                        </div>
                    `;
                }

                /* --- WOCHENANGEBOTE SCRIPT --- */
                function updateOfferNumbers() {
                    const cards = document.querySelectorAll('#offers-container .offer-card');
                    cards.forEach((card, index) => {
                        card.setAttribute('data-idx', index);
                        const numSpan = card.querySelector('.card-num');
                        if (numSpan) numSpan.textContent = index + 1;

                        const nameInput = card.querySelector('input[name*="[name]"]');
                        if (nameInput) nameInput.name = `items[${index}][name]`;

                        const preisInput = card.querySelector('input[name*="[preis]"]');
                        if (preisInput) preisInput.name = `items[${index}][preis]`;

                        const descTextarea = card.querySelector('textarea[name*="[beschreibung]"]');
                        if (descTextarea) descTextarea.name = `items[${index}][beschreibung]`;

                        const allergenInputs = card.querySelectorAll('input[name*="[allergens]"]');
                        allergenInputs.forEach((aInput) => {
                            aInput.name = `items[${index}][allergens][]`;
                        });
                    });
                }

                function removeOffer(button) {
                    if (confirm('Möchtest du dieses Angebot wirklich entfernen?')) {
                        const card = button.closest('.offer-card');
                        card.remove();
                        updateOfferNumbers();
                    }
                }

                function addOffer() {
                    const container = document.getElementById('offers-container');
                    const noOffersMsg = document.getElementById('no-offers-msg');
                    if (noOffersMsg) noOffersMsg.style.display = 'none';

                    const newIndex = container.querySelectorAll('.offer-card').length;

                    const cardHtml = `
                        <div class="offer-card" data-idx="${newIndex}">
                            <div class="offer-card-header">
                                <span class="offer-card-title">Angebot #<span class="card-num">${newIndex + 1}</span></span>
                                <button type="button" class="btn btn-danger btn-remove" onclick="removeOffer(this)">Löschen</button>
                            </div>
                            <div class="grid-2">
                                <div class="form-group">
                                    <label>Gericht / Name *</label>
                                    <input type="text" name="items[${newIndex}][name]" required placeholder="z.B. Biergulasch">
                                </div>
                                <div class="form-group">
                                    <label>Preis</label>
                                    <input type="text" name="items[${newIndex}][preis]" placeholder="z.B. 16 Silber & 90 Kupfer">
                                </div>
                            </div>
                            <div class="form-group" style="margin-bottom: 0;">
                                <label>Beschreibung</label>
                                <textarea name="items[${newIndex}][beschreibung]" rows="2" placeholder="z.B. Mit Semmelknödel"></textarea>
                            </div>
                            ${renderAllergensBox(`items[${newIndex}]`)}
                        </div>
                    `;

                    container.insertAdjacentHTML('beforeend', cardHtml);
                    updateOfferNumbers();
                }

                /* --- SPEISEKARTE SCRIPT --- */
                function reindexCategory(catKey) {
                    const section = document.getElementById(`rubrik-${catKey}`);
                    if (!section) return;

                    const cards = section.querySelectorAll('.speise-item');
                    const countSpan = section.querySelector('.item-count');
                    if (countSpan) countSpan.textContent = cards.length;

                    cards.forEach((card, itemIdx) => {
                        card.setAttribute('data-idx', itemIdx);
                        const numSpan = card.querySelector('.item-num');
                        if (numSpan) numSpan.textContent = itemIdx + 1;

                        const idInput = card.querySelector('input[name*="[id]"]');
                        if (idInput) idInput.name = `categories[${catKey}][${itemIdx}][id]`;

                        const typeInput = card.querySelector('input[name*="[type]"]');
                        if (typeInput) typeInput.name = `categories[${catKey}][${itemIdx}][type]`;

                        const nameInput = card.querySelector('input[name*="[name]"]');
                        if (nameInput) nameInput.name = `categories[${catKey}][${itemIdx}][name]`;

                        const priceInput = card.querySelector('input[name*="[price]"]');
                        if (priceInput) priceInput.name = `categories[${catKey}][${itemIdx}][price]`;

                        const descInput = card.querySelector('textarea[name*="[description]"]');
                        if (descInput) descInput.name = `categories[${catKey}][${itemIdx}][description]`;

                        const specialInput = card.querySelector('input[name*="[isSpecial]"]');
                        if (specialInput) {
                            specialInput.name = `categories[${catKey}][${itemIdx}][isSpecial]`;
                            specialInput.id = `special_${catKey}_${itemIdx}`;
                            const specialLabel = card.querySelector('label[for^="special_"]');
                            if (specialLabel) specialLabel.setAttribute('for', `special_${catKey}_${itemIdx}`);
                        }

                        // Allergene Inputs neu indizieren
                        const allergenInputs = card.querySelectorAll('input[name*="[allergens]"]');
                        allergenInputs.forEach((aInput) => {
                            aInput.name = `categories[${catKey}][${itemIdx}][allergens][]`;
                        });

                        const variantRows = card.querySelectorAll('.variant-row');
                        variantRows.forEach((vRow, vIdx) => {
                            const vLabel = vRow.querySelector('input[name*="[label]"]');
                            if (vLabel) vLabel.name = `categories[${catKey}][${itemIdx}][variants][${vIdx}][label]`;

                            const vPrice = vRow.querySelector('input[name*="[price]"]');
                            if (vPrice) vPrice.name = `categories[${catKey}][${itemIdx}][variants][${vIdx}][price]`;
                        });
                    });
                }

                function removeSpeiseItem(button) {
                    if (confirm('Möchtest du diesen Eintrag wirklich aus der Speisekarte entfernen?')) {
                        const card = button.closest('.speise-item');
                        const section = card.closest('.rubrik-section');
                        const catKey = section.getAttribute('data-cat');
                        card.remove();
                        reindexCategory(catKey);
                    }
                }

                function addSpeiseItem(catKey) {
                    const section = document.getElementById(`rubrik-${catKey}`);
                    const container = section.querySelector('.cat-items-container');
                    const defaultType = section.getAttribute('data-defaulttype') || 'hauptgang';
                    const newIndex = container.querySelectorAll('.speise-item').length;
                    const newId = catKey.substring(0, 3) + '_' + Date.now();

                    const cardHtml = `
                        <div class="offer-card speise-item" data-idx="${newIndex}">
                            <div class="offer-card-header">
                                <span class="offer-card-title">Eintrag #<span class="item-num">${newIndex + 1}</span></span>
                                <button type="button" class="btn btn-danger btn-remove" onclick="removeSpeiseItem(this)">Löschen</button>
                            </div>

                            <input type="hidden" name="categories[${catKey}][${newIndex}][id]" value="${newId}">
                            <input type="hidden" name="categories[${catKey}][${newIndex}][type]" value="${defaultType}">

                            <div class="grid-2">
                                <div class="form-group">
                                    <label>Name des Gerichts / Tranks *</label>
                                    <input type="text" name="categories[${catKey}][${newIndex}][name]" required placeholder="Neuer Eintrag Name...">
                                </div>
                                <div class="form-group">
                                    <label>Einzelpreis (Standard)</label>
                                    <input type="text" name="categories[${catKey}][${newIndex}][price]" placeholder="z.B. 12 Silber & 50 Kupfer">
                                </div>
                            </div>

                            <div class="form-group">
                                <label>Beschreibung / Zutaten</label>
                                <textarea name="categories[${catKey}][${newIndex}][description]" rows="2" placeholder="Beschreibung..."></textarea>
                            </div>

                            <div class="checkbox-group" style="margin-bottom: 12px;">
                                <input type="checkbox" id="special_${catKey}_${newIndex}" name="categories[${catKey}][${newIndex}][isSpecial]" value="1">
                                <label for="special_${catKey}_${newIndex}">Als „HAUS-SPEZIALITÄT“ hervorheben</label>
                            </div>

                            ${renderAllergensBox(`categories[${catKey}][${newIndex}]`)}

                            <div class="grid-variants">
                                <label style="margin-bottom: 8px;">Preisvarianten / Größen (Optional):</label>
                                <div class="variants-container"></div>
                                <button type="button" class="btn btn-add btn-small" style="margin-top: 6px; margin-bottom: 0;" onclick="addVariant(this, '${catKey}')">+ Variante hinzufügen</button>
                            </div>
                        </div>
                    `;

                    container.insertAdjacentHTML('beforeend', cardHtml);
                    reindexCategory(catKey);
                }

                function addVariant(button, catKey) {
                    const card = button.closest('.speise-item');
                    const itemIdx = card.getAttribute('data-idx');
                    const vContainer = card.querySelector('.variants-container');
                    const vIndex = vContainer.querySelectorAll('.variant-row').length;

                    const vHtml = `
                        <div class="variant-row">
                            <input type="text" name="categories[${catKey}][${itemIdx}][variants][${vIndex}][label]" placeholder="Bezeichnung (z.B. 0,2L)">
                            <input type="text" name="categories[${catKey}][${itemIdx}][variants][${vIndex}][price]" placeholder="Preis (z.B. 3 Silber & 20 Kupfer)">
                            <button type="button" class="btn btn-danger btn-small" onclick="removeVariant(this)">✕</button>
                        </div>
                    `;
                    vContainer.insertAdjacentHTML('beforeend', vHtml);
                    reindexCategory(catKey);
                }

                function removeVariant(button) {
                    const vRow = button.closest('.variant-row');
                    const card = button.closest('.speise-item');
                    const section = card.closest('.rubrik-section');
                    const catKey = section.getAttribute('data-cat');
                    vRow.remove();
                    reindexCategory(catKey);
                }
            </script>
        <?php endif; ?>
    </div>

</body>
</html>
