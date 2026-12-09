<?php
/**
 * Drachen Taverne Zittau - Strikter Read-Only Statistik-Endpunkt
 * Liefert ausschließlich aggregierte, nicht-personenbezogene Kennzahlen (0 % PII).
 */

declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Validiert Query-Parameter gegen strikte Whitelists.
 */
function sanitizeStatsParams(array $rawParams): array {
    $allowedRanges = ['all', 'this_year', 'last_12m', 'last_90d', 'last_30d'];
    $allowedChannels = ['all', 'online', 'manual'];
    $allowedStatuses = ['active', 'confirmed'];
    $allowedDateBases = ['visit', 'booking'];

    $range = isset($rawParams['range']) && in_array($rawParams['range'], $allowedRanges, true)
        ? $rawParams['range']
        : 'all';
    $channel = isset($rawParams['channel']) && in_array($rawParams['channel'], $allowedChannels, true)
        ? $rawParams['channel']
        : 'all';
    $status = isset($rawParams['status']) && in_array($rawParams['status'], $allowedStatuses, true)
        ? $rawParams['status']
        : 'active';
    $dateBasis = isset($rawParams['dateBasis']) && in_array($rawParams['dateBasis'], $allowedDateBases, true)
        ? $rawParams['dateBasis']
        : 'visit';

    return [
        'range'     => $range,
        'channel'   => $channel,
        'status'    => $status,
        'dateBasis' => $dateBasis,
    ];
}

/**
 * Liest ausschließlich nicht-personenbezogene Felder aus der SQLite-Datenbank.
 */
function fetchAnonymousReservationRows(PDO $pdo): array {
    $tableCheck = $pdo->query("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'reservations'");
    if (!$tableCheck || !$tableCheck->fetchColumn()) {
        return [];
    }

    $stmt = $pdo->query("
        SELECT
            guests,
            date,
            time,
            vault,
            status,
            created_at,
            CASE
                WHEN id LIKE 'DRAK-MAN%' OR LOWER(COALESCE(notes, '')) LIKE '%telefon%' THEN 'manual'
                ELSE 'online'
            END AS channel
        FROM reservations
        WHERE status != 'blocked'
          AND id NOT LIKE 'DRAK-LOCK%'
          AND time != 'ALL'
    ");

    return $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];
}

/**
 * Wandelt optional noch in der Fallback-Queue liegende Einträge rein lesend und ohne PII um.
 */
function normalizeAnonymousFallbackRows(array $fallbackItems): array {
    $rows = [];
    foreach ($fallbackItems as $item) {
        if (!is_array($item)) {
            continue;
        }
        $id = (string)($item['id'] ?? '');
        $status = (string)($item['status'] ?? 'confirmed');
        $time = trim((string)($item['time'] ?? ''));
        $notes = (string)($item['notes'] ?? '');

        if ($status === 'blocked' || str_starts_with($id, 'DRAK-LOCK') || $time === 'ALL') {
            continue;
        }

        $isManual = str_starts_with($id, 'DRAK-MAN') || str_contains(mb_strtolower($notes), 'telefon');

        $rows[] = [
            'guests'     => (int)($item['guests'] ?? 0),
            'date'       => (string)($item['date'] ?? ''),
            'time'       => $time,
            'vault'      => (string)($item['vault'] ?? 'Die Grosse Kathedrale'),
            'status'     => $status,
            'created_at' => (string)($item['created_at'] ?? ''),
            'channel'    => $isManual ? 'manual' : 'online',
        ];
    }
    return $rows;
}

/**
 * Parst einen SQLite-Zeitstempel (UTC) sicher in die Berliner Zeitzone.
 */
function parseCreatedAtBerlin(?string $raw, DateTimeZone $utcTz, DateTimeZone $berlinTz): ?DateTimeImmutable {
    $val = trim((string)$raw);
    if ($val === '') {
        return null;
    }

    $dt = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $val, $utcTz);
    if ($dt instanceof DateTimeImmutable) {
        return $dt->setTimezone($berlinTz);
    }

    try {
        $fallback = new DateTimeImmutable($val, $utcTz);
        return $fallback->setTimezone($berlinTz);
    } catch (Throwable $e) {
        return null;
    }
}

/**
 * Parst ein Besuchsdatum (YYYY-MM-DD) sicher in der Berliner Zeitzone.
 */
function parseVisitDateBerlin(?string $raw, DateTimeZone $berlinTz): ?DateTimeImmutable {
    $val = trim((string)$raw);
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $val)) {
        return null;
    }
    $dt = DateTimeImmutable::createFromFormat('!Y-m-d', $val, $berlinTz);
    if (!$dt || $dt->format('Y-m-d') !== $val) {
        return null;
    }
    return $dt;
}

/**
 * Ermittelt das Startdatum (inklusiv) für den gewählten Zeitraumfilter.
 */
function getRangeCutoffDate(string $range, DateTimeImmutable $nowBerlin): ?string {
    switch ($range) {
        case 'this_year':
            return $nowBerlin->format('Y') . '-01-01';
        case 'last_12m':
            return $nowBerlin->modify('first day of -11 months')->format('Y-m-01');
        case 'last_90d':
            return $nowBerlin->modify('-89 days')->format('Y-m-d');
        case 'last_30d':
            return $nowBerlin->modify('-29 days')->format('Y-m-d');
        case 'all':
        default:
            return null;
    }
}

/**
 * Erstellt die leere 7-Tage-Struktur (1 = Montag bis 7 = Sonntag) anhand der Öffnungszeiten.
 */
function initWeekdayBuckets(array $openingHours): array {
    $labels = [
        1 => ['name' => 'Montag', 'short' => 'Mo'],
        2 => ['name' => 'Dienstag', 'short' => 'Di'],
        3 => ['name' => 'Mittwoch', 'short' => 'Mi'],
        4 => ['name' => 'Donnerstag', 'short' => 'Do'],
        5 => ['name' => 'Freitag', 'short' => 'Fr'],
        6 => ['name' => 'Samstag', 'short' => 'Sa'],
        7 => ['name' => 'Sonntag', 'short' => 'So'],
    ];

    $buckets = [];
    foreach ($labels as $dayIdx => $meta) {
        $phpDayOfWeek = $dayIdx % 7; // 0 = Sonntag, 1 = Montag, ..., 6 = Samstag
        $isOpen = (bool)($openingHours[$phpDayOfWeek]['isOpen'] ?? true);
        $buckets[$dayIdx] = [
            'dayIndex'             => $dayIdx,
            'name'                 => $meta['name'],
            'short'                => $meta['short'],
            'isRestDay'            => !$isOpen,
            'bookings'             => 0,
            'guests'               => 0,
            'avgGuests'            => 0.0,
            'onlineBookings'       => 0,
            'onlineGuests'         => 0,
            'manualBookings'       => 0,
            'manualGuests'         => 0,
            'shareBookingsPercent' => 0.0,
            'shareGuestsPercent'   => 0.0,
        ];
    }

    return $buckets;
}

/**
 * Fügt eine Buchung zu einem Wochentags-Bucket hinzu.
 */
function addRowToWeekdayBucket(array &$buckets, int $dayIdx, string $channel, int $guests): void {
    if (!isset($buckets[$dayIdx])) {
        return;
    }
    $buckets[$dayIdx]['bookings'] += 1;
    $buckets[$dayIdx]['guests'] += $guests;
    if ($channel === 'manual') {
        $buckets[$dayIdx]['manualBookings'] += 1;
        $buckets[$dayIdx]['manualGuests'] += $guests;
    } else {
        $buckets[$dayIdx]['onlineBookings'] += 1;
        $buckets[$dayIdx]['onlineGuests'] += $guests;
    }
}

/**
 * Berechnet Durchschnittswerte und Prozentanteile für ein Wochentags-Array.
 */
function finalizeWeekdayBuckets(array $buckets): array {
    $totalBookings = 0;
    $totalGuests = 0;
    foreach ($buckets as $b) {
        $totalBookings += $b['bookings'];
        $totalGuests += $b['guests'];
    }

    $result = [];
    foreach ($buckets as $b) {
        $b['avgGuests'] = $b['bookings'] > 0 ? round($b['guests'] / $b['bookings'], 1) : 0.0;
        $b['shareBookingsPercent'] = $totalBookings > 0 ? round(($b['bookings'] / $totalBookings) * 100, 1) : 0.0;
        $b['shareGuestsPercent'] = $totalGuests > 0 ? round(($b['guests'] / $totalGuests) * 100, 1) : 0.0;
        $result[] = $b;
    }
    return $result;
}

/**
 * Formatiert YYYY-MM als kompaktes deutsches Monatslabel (z. B. "Dez 2026").
 */
function formatGermanMonthLabel(string $ym): string {
    static $months = [
        '01' => 'Jan', '02' => 'Feb', '03' => 'Mär', '04' => 'Apr',
        '05' => 'Mai', '06' => 'Jun', '07' => 'Jul', '08' => 'Aug',
        '09' => 'Sep', '10' => 'Okt', '11' => 'Nov', '12' => 'Dez',
    ];
    if (!preg_match('/^(\d{4})-(\d{2})$/', $ym, $m)) {
        return $ym;
    }
    $monName = $months[$m[2]] ?? $m[2];
    return $monName . ' ' . $m[1];
}

/**
 * Füllt fehlende Monate zwischen dem frühesten und spätesten Monat mit Nullwerten auf.
 */
function buildContinuousMonthlySeries(array $monthMap, DateTimeZone $berlinTz): array {
    if (empty($monthMap)) {
        return [];
    }

    $keys = array_keys($monthMap);
    sort($keys);
    $firstYm = $keys[0];
    $lastYm = $keys[count($keys) - 1];

    $cursor = DateTimeImmutable::createFromFormat('!Y-m-d', $firstYm . '-01', $berlinTz);
    $end = DateTimeImmutable::createFromFormat('!Y-m-d', $lastYm . '-01', $berlinTz);
    if (!$cursor || !$end) {
        return array_values($monthMap);
    }

    $series = [];
    while ($cursor <= $end) {
        $ym = $cursor->format('Y-m');
        $series[] = $monthMap[$ym] ?? [
            'month'          => $ym,
            'label'          => formatGermanMonthLabel($ym),
            'bookings'       => 0,
            'guests'         => 0,
            'onlineBookings' => 0,
            'onlineGuests'   => 0,
            'manualBookings' => 0,
            'manualGuests'   => 0,
        ];
        $cursor = $cursor->modify('+1 month');
    }

    return $series;
}

/**
 * Berechnet Top- und schwächste Tage aus den Wochentags-Auswertungen.
 */
function computeWeekdayInsights(array $weekdaysByCreated, array $weekdaysByVisit): array {
    $createdWithBookings = array_values(array_filter($weekdaysByCreated, fn($d) => $d['bookings'] > 0));
    usort($createdWithBookings, fn($a, $b) => ($b['guests'] <=> $a['guests']) ?: ($b['bookings'] <=> $a['bookings']));
    $strongestCreated = array_slice($createdWithBookings, 0, 2);

    $createdOnline = array_values(array_filter($weekdaysByCreated, fn($d) => $d['onlineBookings'] > 0));
    usort($createdOnline, fn($a, $b) => ($b['onlineGuests'] <=> $a['onlineGuests']) ?: ($b['onlineBookings'] <=> $a['onlineBookings']));
    $strongestOnlineCreated = array_slice($createdOnline, 0, 2);

    $openVisitDays = array_values(array_filter($weekdaysByVisit, fn($d) => !$d['isRestDay']));
    $restDays = array_values(array_map(fn($d) => $d['name'], array_filter($weekdaysByVisit, fn($d) => $d['isRestDay'])));

    $openDayCount = count($openVisitDays);
    $sumOpenGuests = array_sum(array_column($openVisitDays, 'guests'));
    $sumOpenBookings = array_sum(array_column($openVisitDays, 'bookings'));
    $avgOpenDayGuests = $openDayCount > 0 ? round($sumOpenGuests / $openDayCount, 1) : 0.0;
    $avgOpenDayBookings = $openDayCount > 0 ? round($sumOpenBookings / $openDayCount, 1) : 0.0;

    $strongestVisitPool = array_values(array_filter($openVisitDays, fn($d) => $d['bookings'] > 0));
    usort($strongestVisitPool, fn($a, $b) => ($b['guests'] <=> $a['guests']) ?: ($b['bookings'] <=> $a['bookings']));
    $strongestVisitDays = array_slice($strongestVisitPool, 0, 2);

    $weakestPool = $openVisitDays;
    usort($weakestPool, fn($a, $b) => ($a['guests'] <=> $b['guests']) ?: ($a['bookings'] <=> $b['bookings']));
    $weakestOpenVisitDays = [];
    if ($sumOpenBookings > 0) {
        foreach (array_slice($weakestPool, 0, 2) as $day) {
            $diffPercent = $avgOpenDayGuests > 0
                ? round((($day['guests'] - $avgOpenDayGuests) / $avgOpenDayGuests) * 100, 1)
                : 0.0;
            $day['diffFromAvgPercent'] = $diffPercent;
            $weakestOpenVisitDays[] = $day;
        }
    }

    return [
        'strongestBookingCreatedDays' => $strongestCreated,
        'strongestOnlineCreatedDays'  => $strongestOnlineCreated,
        'strongestVisitDays'          => $strongestVisitDays,
        'weakestOpenVisitDays'        => $weakestOpenVisitDays,
        'avgOpenDayGuests'            => $avgOpenDayGuests,
        'avgOpenDayBookings'          => $avgOpenDayBookings,
        'restDays'                    => $restDays,
    ];
}

/**
 * Zentrale Aggregationsfunktion: rein lesend, deterministisch testbar, 0 % PII.
 */
function computeReservationStats(
    ?PDO $pdo,
    array $fallbackItems,
    array $rawParams,
    array $openingHours,
    ?DateTimeImmutable $referenceNow = null
): array {
    $utcTz = new DateTimeZone('UTC');
    $berlinTz = new DateTimeZone('Europe/Berlin');
    $nowBerlin = $referenceNow ? $referenceNow->setTimezone($berlinTz) : new DateTimeImmutable('now', $berlinTz);

    $filters = sanitizeStatsParams($rawParams);
    $cutoffDate = getRangeCutoffDate($filters['range'], $nowBerlin);

    $hasDatabase = $pdo !== null;
    $rows = $pdo !== null ? fetchAnonymousReservationRows($pdo) : [];
    $fallbackRows = normalizeAnonymousFallbackRows($fallbackItems);
    if (!empty($fallbackRows)) {
        $rows = array_merge($rows, $fallbackRows);
    }

    $allowedActiveStatuses = $filters['status'] === 'confirmed'
        ? ['confirmed']
        : ['confirmed', 'inquiry'];

    $kpis = [
        'totalGuests'                => 0,
        'totalBookings'              => 0,
        'avgGroupSize'               => 0.0,
        'onlineBookings'             => 0,
        'onlineGuests'               => 0,
        'manualBookings'             => 0,
        'manualGuests'               => 0,
        'onlineShareBookingsPercent' => 0.0,
        'onlineShareGuestsPercent'   => 0.0,
        'confirmedBookings'          => 0,
        'confirmedGuests'            => 0,
        'inquiryBookings'            => 0,
        'inquiryGuests'              => 0,
        'cancelledBookings'          => 0,
        'cancelledGuests'            => 0,
        'cancellationRatePercent'    => 0.0,
    ];

    $monthMap = [];
    $weekdaysCreatedBuckets = initWeekdayBuckets($openingHours);
    $weekdaysVisitBuckets = initWeekdayBuckets($openingHours);

    $vaultMap = [];
    foreach (['Die Grosse Kathedrale', 'Unter den alten Linden'] as $defaultVault) {
        $vaultMap[$defaultVault] = [
            'name'           => $defaultVault,
            'bookings'       => 0,
            'guests'         => 0,
            'onlineBookings' => 0,
            'onlineGuests'   => 0,
            'manualBookings' => 0,
            'manualGuests'   => 0,
        ];
    }
    $timeSlotMap = [];

    foreach ($rows as $row) {
        $status = (string)($row['status'] ?? 'confirmed');
        if (!in_array($status, ['confirmed', 'inquiry', 'cancelled'], true)) {
            continue;
        }

        $channel = ($row['channel'] ?? 'online') === 'manual' ? 'manual' : 'online';
        if ($filters['channel'] !== 'all' && $channel !== $filters['channel']) {
            continue;
        }

        $visitDt = parseVisitDateBerlin($row['date'] ?? '', $berlinTz);
        $createdDt = parseCreatedAtBerlin($row['created_at'] ?? '', $utcTz, $berlinTz);

        $basisDateStr = $filters['dateBasis'] === 'booking'
            ? ($createdDt ? $createdDt->format('Y-m-d') : ($visitDt ? $visitDt->format('Y-m-d') : null))
            : ($visitDt ? $visitDt->format('Y-m-d') : null);

        if ($cutoffDate !== null) {
            if ($basisDateStr === null || $basisDateStr < $cutoffDate) {
                continue;
            }
        }

        $guests = max(0, (int)($row['guests'] ?? 0));

        if ($status === 'cancelled') {
            $kpis['cancelledBookings'] += 1;
            $kpis['cancelledGuests'] += $guests;
            continue;
        }

        if (!in_array($status, $allowedActiveStatuses, true)) {
            continue;
        }

        $kpis['totalBookings'] += 1;
        $kpis['totalGuests'] += $guests;

        if ($status === 'inquiry') {
            $kpis['inquiryBookings'] += 1;
            $kpis['inquiryGuests'] += $guests;
        } else {
            $kpis['confirmedBookings'] += 1;
            $kpis['confirmedGuests'] += $guests;
        }

        if ($channel === 'manual') {
            $kpis['manualBookings'] += 1;
            $kpis['manualGuests'] += $guests;
        } else {
            $kpis['onlineBookings'] += 1;
            $kpis['onlineGuests'] += $guests;
        }

        // Monatsverlauf (nach gewählter Zeitbasis)
        $monthDt = $filters['dateBasis'] === 'booking' ? ($createdDt ?? $visitDt) : $visitDt;
        if ($monthDt instanceof DateTimeImmutable) {
            $ym = $monthDt->format('Y-m');
            if (!isset($monthMap[$ym])) {
                $monthMap[$ym] = [
                    'month'          => $ym,
                    'label'          => formatGermanMonthLabel($ym),
                    'bookings'       => 0,
                    'guests'         => 0,
                    'onlineBookings' => 0,
                    'onlineGuests'   => 0,
                    'manualBookings' => 0,
                    'manualGuests'   => 0,
                ];
            }
            $monthMap[$ym]['bookings'] += 1;
            $monthMap[$ym]['guests'] += $guests;
            if ($channel === 'manual') {
                $monthMap[$ym]['manualBookings'] += 1;
                $monthMap[$ym]['manualGuests'] += $guests;
            } else {
                $monthMap[$ym]['onlineBookings'] += 1;
                $monthMap[$ym]['onlineGuests'] += $guests;
            }
        }

        // Wochentag Buchungseingang (created_at in Europe/Berlin)
        if ($createdDt instanceof DateTimeImmutable) {
            addRowToWeekdayBucket($weekdaysCreatedBuckets, (int)$createdDt->format('N'), $channel, $guests);
        }

        // Wochentag Besuchstag (date)
        if ($visitDt instanceof DateTimeImmutable) {
            addRowToWeekdayBucket($weekdaysVisitBuckets, (int)$visitDt->format('N'), $channel, $guests);
        }

        // Gewölbe / Bereich
        $vaultName = trim((string)($row['vault'] ?? ''));
        if ($vaultName === '' || $vaultName === 'Komplett') {
            $vaultName = 'Die Grosse Kathedrale';
        }
        if (!isset($vaultMap[$vaultName])) {
            $vaultMap[$vaultName] = [
                'name'           => $vaultName,
                'bookings'       => 0,
                'guests'         => 0,
                'onlineBookings' => 0,
                'onlineGuests'   => 0,
                'manualBookings' => 0,
                'manualGuests'   => 0,
            ];
        }
        $vaultMap[$vaultName]['bookings'] += 1;
        $vaultMap[$vaultName]['guests'] += $guests;
        if ($channel === 'manual') {
            $vaultMap[$vaultName]['manualBookings'] += 1;
            $vaultMap[$vaultName]['manualGuests'] += $guests;
        } else {
            $vaultMap[$vaultName]['onlineBookings'] += 1;
            $vaultMap[$vaultName]['onlineGuests'] += $guests;
        }

        // Uhrzeit-Slot
        $timeVal = trim((string)($row['time'] ?? ''));
        if ($timeVal !== '' && $timeVal !== 'ALL') {
            if (!isset($timeSlotMap[$timeVal])) {
                $timeSlotMap[$timeVal] = [
                    'time'           => $timeVal,
                    'bookings'       => 0,
                    'guests'         => 0,
                    'onlineBookings' => 0,
                    'onlineGuests'   => 0,
                    'manualBookings' => 0,
                    'manualGuests'   => 0,
                ];
            }
            $timeSlotMap[$timeVal]['bookings'] += 1;
            $timeSlotMap[$timeVal]['guests'] += $guests;
            if ($channel === 'manual') {
                $timeSlotMap[$timeVal]['manualBookings'] += 1;
                $timeSlotMap[$timeVal]['manualGuests'] += $guests;
            } else {
                $timeSlotMap[$timeVal]['onlineBookings'] += 1;
                $timeSlotMap[$timeVal]['onlineGuests'] += $guests;
            }
        }
    }

    if ($kpis['totalBookings'] > 0) {
        $kpis['avgGroupSize'] = round($kpis['totalGuests'] / $kpis['totalBookings'], 1);
        $kpis['onlineShareBookingsPercent'] = round(($kpis['onlineBookings'] / $kpis['totalBookings']) * 100, 1);
    }
    if ($kpis['totalGuests'] > 0) {
        $kpis['onlineShareGuestsPercent'] = round(($kpis['onlineGuests'] / $kpis['totalGuests']) * 100, 1);
    }
    $evaluatedForCancel = $kpis['totalBookings'] + $kpis['cancelledBookings'];
    if ($evaluatedForCancel > 0) {
        $kpis['cancellationRatePercent'] = round(($kpis['cancelledBookings'] / $evaluatedForCancel) * 100, 1);
    }

    $monthly = buildContinuousMonthlySeries($monthMap, $berlinTz);
    $weekdaysByCreated = finalizeWeekdayBuckets($weekdaysCreatedBuckets);
    $weekdaysByVisit = finalizeWeekdayBuckets($weekdaysVisitBuckets);
    $insights = computeWeekdayInsights($weekdaysByCreated, $weekdaysByVisit);

    $vaults = [];
    foreach ($vaultMap as $v) {
        $v['shareBookingsPercent'] = $kpis['totalBookings'] > 0
            ? round(($v['bookings'] / $kpis['totalBookings']) * 100, 1)
            : 0.0;
        $v['shareGuestsPercent'] = $kpis['totalGuests'] > 0
            ? round(($v['guests'] / $kpis['totalGuests']) * 100, 1)
            : 0.0;
        $vaults[] = $v;
    }
    usort($vaults, fn($a, $b) => ($b['guests'] <=> $a['guests']) ?: ($b['bookings'] <=> $a['bookings']));

    ksort($timeSlotMap);
    $timeSlots = array_values($timeSlotMap);

    return [
        'success'                  => true,
        'readOnly'                 => true,
        'hasDatabase'              => $hasDatabase,
        'generatedAt'              => $nowBerlin->format('Y-m-d H:i:s'),
        'filters'                  => $filters,
        'kpis'                     => $kpis,
        'monthly'                  => $monthly,
        'weekdaysByBookingCreated' => $weekdaysByCreated,
        'weekdaysByVisitDate'      => $weekdaysByVisit,
        'insights'                 => $insights,
        'vaults'                   => $vaults,
        'timeSlots'                => $timeSlots,
    ];
}

// HTTP-Controller nur ausführen, wenn nicht als reine Bibliothek im Test eingebunden
if (!defined('DRAK_STATS_LIB_ONLY')) {
    session_start();

    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('X-Content-Type-Options: nosniff');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        http_response_code(405);
        echo json_encode([
            'success' => false,
            'error'   => 'Nur schreibgeschützte GET-Anfragen erlaubt.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $isAuthorized = !empty($_SESSION['admin_logged_in']) || !empty($_SESSION['tischplan_logged_in']);
    if (!$isAuthorized) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'error'   => 'Nicht autorisiert. Bitte im Wirt-Admin anmelden.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    try {
        $pdo = getReadOnlyDb();
        $fallbackItems = getFallbackReservations();
        $openingHours = getStandardOpeningHours();
        $payload = computeReservationStats($pdo, $fallbackItems, $_GET, $openingHours);

        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error'   => 'Statistiken konnten nicht schreibgeschützt geladen werden.',
        ], JSON_UNESCAPED_UNICODE);
    }
}
