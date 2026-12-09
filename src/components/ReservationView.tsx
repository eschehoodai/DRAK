/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Screen, Reservation, ReservationPrefill } from '../types';
import { 
  Calendar, User, Mail, Phone, Hourglass, Shield, Search, Sparkles, Trash2,
  ChevronLeft, ChevronRight, Clock, AlertTriangle, Check, X, Copy, ChevronDown, Snowflake
} from 'lucide-react';
import { getOpeningHoursForDate, useIsTavernOpen } from '../utils/openingHours';
import { trackReservationSuccess, trackPhoneCallClick } from '../utils/gtag';
import {
  getDayOfWeek,
  getTimeSlotsForDate,
  getNextOpenDate,
  formatGermanDate,
  formatShortGermanDate,
} from '../utils/reservationHelpers';

interface ReservationViewProps {
  initialPrefill?: ReservationPrefill;
  onClearPrefill?: () => void;
}

/* ================= CUSTOM CALENDAR MODAL COMPONENT ================= */
interface CustomCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
}

function CustomCalendarModal({ isOpen, onClose, selectedDate, onSelectDate }: CustomCalendarModalProps) {
  if (!isOpen) return null;

  const initialParts = selectedDate ? selectedDate.split('-').map(Number) : [];
  const initialMonthDate = initialParts.length === 3 ? new Date(initialParts[0], initialParts[1] - 1, 1) : new Date();
  const [viewDate, setViewDate] = useState<Date>(initialMonthDate);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  // Monats-Sperren vom Server laden (nur komplett geschlossene Tage, teilbelegte Tage bleiben anklickbar)
  useEffect(() => {
    const monthStr = `${year}-${(month + 1).toString().padStart(2, '0')}`;
    let isCancelled = false;

    const fetchMonthBlocked = async () => {
      try {
        const res = await fetch(`/get-availability.php?month=${encodeURIComponent(monthStr)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.blockedDates) && !isCancelled) {
            setBlockedDates(data.blockedDates);
          }
        }
      } catch (e) {
        console.warn('Monats-Sperren konnten nicht geladen werden:', e);
      }
    };

    fetchMonthBlocked();
    return () => {
      isCancelled = true;
    };
  }, [year, month]);

  const monthNames = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];

  const firstDayOfMonth = new Date(year, month, 1);
  const startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7; // European Monday=0 start
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < startDayOfWeek; i++) {
    calendarDays.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md border-2 border-gold-primary bg-void-black p-6 shadow-2xl text-cream-parchment">
        <div className="gilded-corner gilded-corner-tl" />
        <div className="gilded-corner gilded-corner-tr" />
        <div className="gilded-corner gilded-corner-bl" />
        <div className="gilded-corner gilded-corner-br" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-gold-secondary/30 pb-4 mb-4">
          <button 
            type="button" 
            onClick={prevMonth}
            className="p-2 text-gold-secondary hover:text-gold-bright hover:bg-gold-primary/10 rounded transition-all cursor-pointer"
            title="Vorheriger Monat"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="font-cinzel text-base font-bold text-gold-bright tracking-widest uppercase">
            {monthNames[month]} {year}
          </div>
          <button 
            type="button" 
            onClick={nextMonth}
            className="p-2 text-gold-secondary hover:text-gold-bright hover:bg-gold-primary/10 rounded transition-all cursor-pointer"
            title="Nächster Monat"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-1 text-center font-cinzel text-xs font-bold text-gold-secondary uppercase mb-2">
          <span>Mo</span>
          <span>Di</span>
          <span>Mi</span>
          <span>Do</span>
          <span>Fr</span>
          <span>Sa</span>
          <span>So</span>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="h-10" />;
            }

            const currentDayDate = new Date(year, month, day);
            currentDayDate.setHours(0, 0, 0, 0);

            const dayStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
            const isPast = currentDayDate < today;
            const isTuesday = currentDayDate.getDay() === 2;
            const isDayBlocked = blockedDates.includes(dayStr);
            const isDisabled = isPast || isTuesday || isDayBlocked;

            const isSelected = dayStr === selectedDate;
            const isToday = currentDayDate.getTime() === today.getTime();

            return (
              <button
                key={day}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  onSelectDate(dayStr);
                  onClose();
                }}
                className={`h-10 flex flex-col items-center justify-center font-serif text-sm transition-all rounded relative cursor-pointer ${
                  isSelected
                    ? 'bg-gold-primary text-void-black font-bold shadow-md shadow-gold-primary/20 scale-105 z-10'
                    : isDisabled
                    ? 'text-cream-parchment/20 bg-tavern-dark/20 cursor-not-allowed'
                    : 'text-cream-parchment hover:bg-gold-primary/20 hover:text-gold-bright'
                } ${isToday && !isSelected ? 'border border-gold-primary/60 text-gold-primary font-bold' : ''}`}
              >
                <span>{day}</span>
                {isTuesday ? (
                  <span className="text-[8px] leading-none text-red-400 font-cinzel tracking-tighter uppercase">Ruhe</span>
                ) : isDayBlocked ? (
                  <span className="text-[8px] leading-none text-red-400 font-cinzel tracking-tighter uppercase">Gesperrt</span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Legend / Info footer */}
        <div className="mt-6 pt-4 border-t border-gold-secondary/20 flex items-center justify-between text-xs text-cream-parchment/60 font-serif">
          <div className="flex items-center space-x-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/80 inline-block" />
            <span>Dienstag (Ruhe) · 🔴 Gesperrt</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 border border-gold-secondary/40 font-cinzel text-xs text-gold-primary hover:bg-gold-primary/10 transition-colors uppercase tracking-wider cursor-pointer"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================= MAIN RESERVATION VIEW COMPONENT ================= */
export default function ReservationView({ initialPrefill, onClearPrefill }: ReservationViewProps) {
  const isTavernOpenNow = useIsTavernOpen();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState(() => initialPrefill?.guests ?? 2);
  const isInquiry = guests >= 11;
  const isLargeGroup = guests >= 20;
  
  // Deterministic initial date for SSR/hydration; client sets next open day in useEffect
  const [date, setDate] = useState(() => initialPrefill?.date || '');

  useEffect(() => {
    if (!date && !initialPrefill?.date) {
      setDate(getNextOpenDate(new Date()));
    }
  }, [date, initialPrefill?.date]);
  const [time, setTime] = useState(() => initialPrefill?.time || '18:00');
  const [vault, setVault] = useState('Die Grosse Kathedrale');
  const [notes, setNotes] = useState(() => initialPrefill?.notes || '');
  const [prefillBanner, setPrefillBanner] = useState<{ date: string; time: string; guests: number } | null>(() =>
    initialPrefill?.fromQuickBooking && initialPrefill.date && initialPrefill.time
      ? { date: initialPrefill.date, time: initialPrefill.time, guests: initialPrefill.guests ?? 2 }
      : null,
  );
  
  // Custom Calendar Modal state
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  // App states
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [searchCode, setSearchCode] = useState('');
  const [activeTab, setActiveTab] = useState<'create' | 'search'>('create');
  const [lastCreated, setLastCreated] = useState<Reservation | null>(null);
  const [searchedReservation, setSearchedReservation] = useState<Reservation | null>(null);
  const [searchError, setSearchError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  const copyBookingCode = () => {
    if (lastCreated?.id) {
      navigator.clipboard.writeText(lastCreated.id);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    }
  };

  // Kapazitäts- & Slot-Belegungsstatus nach Plan B
  interface SlotInfo {
    booked: number;
    bookingCount: number;
    hasLargeGroup: boolean;
    isBlocked?: boolean;
    remaining: number;
    maxSingleGroup: number;
    isFull: boolean;
  }

  const [availability, setAvailability] = useState<{ [slotTime: string]: SlotInfo }>({});
  const [availabilityDate, setAvailabilityDate] = useState<string | null>(null);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);
  const [slotNotice, setSlotNotice] = useState<string>('');
  const [isDayFullyBlocked, setIsDayFullyBlocked] = useState(false);
  const [dayBlockedReason, setDayBlockedReason] = useState<string | null>(null);
  const latestAvailabilityRequestRef = useRef(0);

  // Verfügbarkeit für das gewählte Datum vom Server abrufen
  const fetchAvailability = async (targetDate: string) => {
    if (!targetDate) return;
    const requestId = ++latestAvailabilityRequestRef.current;
    setIsLoadingAvailability(true);
    setAvailability({});
    setIsDayFullyBlocked(false);
    setDayBlockedReason(null);
    try {
      const res = await fetch(`/get-availability.php?date=${encodeURIComponent(targetDate)}`);
      if (requestId !== latestAvailabilityRequestRef.current) return;
      if (res.ok) {
        const data = await res.json();
        if (requestId !== latestAvailabilityRequestRef.current) return;
        if (data.success) {
          setAvailability(data.slots || {});
          setIsDayFullyBlocked(Boolean(data.isDayBlocked));
          setDayBlockedReason(data.dayBlockReason || null);
        }
      }
    } catch (err) {
      console.warn('Verfügbarkeitsprüfung fehlgeschlagen (evtl. lokale Entwicklungsumgebung):', err);
    } finally {
      if (requestId === latestAvailabilityRequestRef.current) {
        setAvailabilityDate(targetDate);
        setIsLoadingAvailability(false);
      }
    }
  };

  // Bei Datumsänderung Verfügbarkeiten neu laden
  useEffect(() => {
    if (date) {
      fetchAvailability(date);
    }
  }, [date]);

  // Prüft die Verfügbarkeit eines Zeitslots nach Plan B:
  // - Sperre durch Wirt (isBlocked): Sofort dicht
  // - Wenn Slot noch ungebucht: Einzelgruppe bis zu 20 Personen erlaubt
  // - Sobald eine Großgruppe (>10) bucht: Slot komplett dicht
  // - Wenn normale Buchungen drin sind: nur noch kleine Gruppen bis max. 10 Personen gesamt
  const getSlotDetails = (slotTime: string, partySize: number) => {
    const slotInfo = availability[slotTime];

    // Wenn für diesen Slot noch gar kein Eintrag existiert -> komplett leer
    if (!slotInfo) {
      const hasEnoughRoom = partySize <= 20;
      return { booked: 0, remaining: 10, isCompletelyFull: false, hasEnoughRoom, isBlocked: false };
    }

    const { booked, hasLargeGroup, remaining, isFull, isBlocked } = slotInfo;

    // 1. Sperre durch Wirt hat oberste Priorität
    if (isBlocked) {
      return { booked, remaining: 0, isCompletelyFull: true, hasEnoughRoom: false, isBlocked: true };
    }

    // 2. Slot ist durch Großgruppe (>10) oder durch 10 Gäste bereits voll
    if (isFull || hasLargeGroup) {
      return { booked, remaining: 0, isCompletelyFull: true, hasEnoughRoom: false, isBlocked: false };
    }

    // 3. Wenn noch keine Buchungen vorliegen (und nicht gesperrt):
    if (slotInfo.bookingCount === 0) {
      const hasEnoughRoom = partySize <= 20;
      return { booked: 0, remaining: 10, isCompletelyFull: false, hasEnoughRoom, isBlocked: false };
    }

    // 4. Wenn bereits kleine Tische gebucht haben, darf keine Großgruppe (>10) mehr hinzukommen
    if (partySize > 10) {
      return { booked, remaining, isCompletelyFull: false, hasEnoughRoom: false, isBlocked: false };
    }

    // 5. Für normale Gruppen (<= 10): Prüfen ob Restplätze ausreichen
    const hasEnoughRoom = remaining >= partySize;
    return { booked, remaining, isCompletelyFull: remaining <= 0, hasEnoughRoom, isBlocked: false };
  };

  // Zeitslot-Auswahl synchronisieren: Falls Slot belegt ist, automatisch nächsten freien Termin wählen
  useEffect(() => {
    if (!date) {
      setTime('');
      setSlotNotice('');
      return;
    }

    // Auf Server-Verfügbarkeit für das aktuelle Datum warten, damit eine Vorauswahl nicht vorab verworfen wird
    if (availabilityDate !== date) {
      return;
    }

    if (isDayFullyBlocked) {
      setTime('');
      setSlotNotice(
        dayBlockedReason
          ? `Die Taverne ist an diesem Tag für Reservierungen geschlossen (${dayBlockedReason}). Bitte wählt über das Kalendersymbol einen anderen Tag für Euer Festmahl.`
          : `An diesem Tag können leider keine Online-Reservierungen angenommen werden. Bitte wählt über das Kalendersymbol einen anderen Tag für Euer Festmahl.`
      );
      return;
    }

    const availableSlots = getTimeSlotsForDate(date);
    if (availableSlots.length === 0) {
      setTime('');
      setSlotNotice('');
      return;
    }

    // Prüfen, ob der aktuell gewählte Slot noch genug Plätze für 'guests' hat
    const isCurrentTimeValid = time && availableSlots.includes(time) && getSlotDetails(time, guests).hasEnoughRoom;

    if (!isCurrentTimeValid) {
      // Nächsten freien Zeitslot finden, der noch Platz für die gesamte Gruppe hat
      const nextAvailableSlot = availableSlots.find((s) => getSlotDetails(s, guests).hasEnoughRoom);

      if (nextAvailableSlot) {
        if (time && time !== nextAvailableSlot) {
          setSlotNotice(`Für ${guests} Gefährten ist der nächste freie Termin um ${nextAvailableSlot} Uhr verfügbar.`);
        } else {
          setSlotNotice('');
        }
        setTime(nextAvailableSlot);
      } else {
        setTime('');
        setSlotNotice(`Für ${guests} Gefährten sind an diesem Tag leider keine freien Tische mehr verfügbar. Bitte wählt einen anderen Tag oder ruft uns persönlich an.`);
      }
    } else {
      setSlotNotice('');
    }
  }, [date, guests, availability, availabilityDate, isDayFullyBlocked, dayBlockedReason]);

  // Handle incoming pre-filled reservation data (QuickBookingBar, MenuView or Silvester event)
  useEffect(() => {
    if (!initialPrefill) return;

    if (initialPrefill.date) {
      setDate(initialPrefill.date);
    }
    if (initialPrefill.time) {
      setTime(initialPrefill.time);
    }
    if (typeof initialPrefill.guests === 'number') {
      setGuests(initialPrefill.guests);
    }
    if (initialPrefill.notes !== undefined) {
      setNotes(initialPrefill.notes);
    }

    setActiveTab('create');
    setLastCreated(null);

    if (initialPrefill.fromQuickBooking && initialPrefill.date && initialPrefill.time) {
      setPrefillBanner({
        date: initialPrefill.date,
        time: initialPrefill.time,
        guests: initialPrefill.guests ?? 2,
      });
      requestAnimationFrame(() => {
        document.getElementById('input-name')?.focus({ preventScroll: true });
      });
    }

    if (onClearPrefill) {
      onClearPrefill();
    }
  }, [initialPrefill]);

  // Load existing bookings
  useEffect(() => {
    try {
      const stored = localStorage.getItem('drak_reservations');
      if (stored) {
        setReservations(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const saveBookings = (newBookings: Reservation[]) => {
    setReservations(newBookings);
    try {
      localStorage.setItem('drak_reservations', JSON.stringify(newBookings));
    } catch (e) {
      console.error(e);
    }
  };

  // Convert number to roman numerals for flavor
  const toRoman = (num: number): string => {
    const lookup: { [key: string]: number } = {
      M: 1000, CM: 900, D: 500, CD: 400, C: 100, XC: 90, L: 50, XL: 40, X: 10, IX: 9, V: 5, IV: 4, I: 1
    };
    let roman = '';
    let i;
    for (i in lookup) {
      while (num >= lookup[i]) {
        roman += i;
        num -= lookup[i];
      }
    }
    return roman;
  };

  const handleCreateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !date) {
      alert('Seid gegrüßt! Bitte füllt alle Pflichtfelder aus, um Eure Zunft anzumelden.');
      return;
    }

    if (isInquiry && (!phone || phone.trim().length < 5)) {
      alert('Für Gruppen ab 11 Gefährten benötigen wir zwingend Eure Handynummer, damit unsere Wirtsleute Euch schnellstmöglich zurückrufen und alles Weitere persönlich besprechen können.');
      return;
    }

    if (getDayOfWeek(date) === 2) {
      alert('An Dienstagen ruhen Drachen und Wirtsleute. Bitte wählt einen anderen Tag für Euer Festmahl!');
      return;
    }

    setIsSubmitting(true);

    const randomCode = Math.floor(100000 + Math.random() * 900000);
    const id = `DRAK-${randomCode}`;

    const newRes: Reservation = {
      id,
      name,
      phone: phone.trim() || undefined,
      guests,
      date,
      time,
      vault,
      notes,
      status: isLargeGroup ? 'inquiry' : 'confirmed',
    };

    // Send email notification to server via PHP mail()
    try {
      const sendRequest = async () => {
        return await fetch('/send-booking.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(newRes),
        });
      };

      let response = await sendRequest().catch(() => null);
      // Kurzer automatischer Wiederholungsversuch im Hintergrund bei kurzem Netzwerkwackler
      if (!response || (!response.ok && response.status !== 400 && response.status !== 409)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        response = await sendRequest().catch(() => null);
      }

      const result = response ? await response.json().catch(() => null) : null;

      if (response && (response.status === 409 || (result && result.success === false))) {
        alert(result?.error || 'Dieser Termin ist leider nicht mehr für die gewünschte Personenanzahl verfügbar.');
        if (date) fetchAvailability(date);
        return;
      }

      // Falls das Backend die ID geräuschlos verfeinert hat (z. B. Suffix bei Kollision)
      if (result && result.id) {
        newRes.id = result.id;
      }
    } catch (err) {
      console.warn('Hintergrund-Synchronisation fehlgeschlagen:', err);
    } finally {
      setIsSubmitting(false);
    }

    const updated = [newRes, ...reservations];
    saveBookings(updated);
    setLastCreated(newRes);
    trackReservationSuccess(newRes.id, newRes.guests);
    
    // Clear form
    setName('');
    setPhone('');
    setNotes('');
    setPrefillBanner(null);

    // Verfügbarkeit sofort aktualisieren
    if (date) {
      fetchAvailability(date);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    setSearchedReservation(null);

    const rawTerm = searchCode.trim();
    const term = rawTerm.toLowerCase();
    if (!term) {
      setSearchError('Bitte tragt einen gültigen 6-stelligen Reservierungscode oder Eure Telefonnummer ein.');
      return;
    }

    const cleanTerm = term.replace(/[^a-z0-9]/g, '');
    const cleanDigits = term.replace(/[^0-9]/g, '');

    if (cleanTerm.length < 6 && cleanDigits.length < 5) {
      setSearchError('Bitte gebt den vollständigen 6-stelligen Reservierungscode (z.B. DRAK-482193 oder 482193) oder Eure Telefonnummer ein.');
      return;
    }

    setIsSearching(true);
    try {
      const res = await fetch(`/get-reservation.php?q=${encodeURIComponent(rawTerm)}`);
      const contentType = res.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success && data.reservation) {
          setSearchedReservation(data.reservation);
        } else {
          setSearchError(
            data.error ||
              'Kein Zunftbrief unter diesem Reservierungscode oder dieser Telefonnummer gefunden. Überprüft Eure Inschrift.'
          );
        }
        return;
      }
      // Falls kein JSON zurückkommt (z.B. lokale Vite-Dev-Umgebung ohne PHP), Fallback auf localStorage
      throw new Error('Kein PHP-Backend erreichbar');
    } catch {
      const target = reservations.find((r) => {
        const resId = r.id.toLowerCase();
        const cleanResId = resId.replace(/[^a-z0-9]/g, '');

        // 1. Direkter ID-Treffer (z.B. "DRAK-482193" oder "DRAK482193")
        if (resId === term || cleanResId === cleanTerm) return true;

        // 2. 6-stelliger Nummern-Code ohne Präfix (z.B. "482193" -> "DRAK-482193")
        if (cleanDigits.length === 6 && cleanTerm === cleanDigits) {
          if (cleanResId === `drak${cleanDigits}` || cleanResId.startsWith(`drak${cleanDigits}`)) {
            return true;
          }
        }

        // 3. Telefonnummer-Treffer (ignoriert Leerzeichen, Bindestriche, Schrägstriche)
        if (r.phone && cleanDigits.length >= 5) {
          const cleanPhone = r.phone.replace(/[^0-9]/g, '');
          if (cleanPhone.includes(cleanDigits)) {
            return true;
          }
        }

        return false;
      });

      if (target) {
        setSearchedReservation(target);
      } else {
        setSearchError('Kein Zunftbrief unter diesem Reservierungscode oder dieser Telefonnummer gefunden. Überprüft Eure Inschrift.');
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Seid Ihr sicher, dass Ihr Euer Mahl stornieren wollt?')) {
      const targetRes =
        reservations.find((r) => r.id === id) ||
        (searchedReservation?.id === id ? searchedReservation : undefined) ||
        (lastCreated?.id === id ? lastCreated : undefined);

      if (targetRes) {
        try {
          await fetch('/send-cancellation.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(targetRes),
          });
        } catch (err) {
          console.warn('Stornierungs-E-Mail fehlgeschlagen (evtl. lokale Entwicklungsumgebung):', err);
        }
        if (date) {
          fetchAvailability(date);
        }
      }

      const updated = reservations.filter((r) => r.id !== id);
      saveBookings(updated);
      if (searchedReservation?.id === id) {
        setSearchedReservation(null);
      }
      if (lastCreated?.id === id) {
        setLastCreated(null);
      }
      alert('Eure Reservierung wurde aus unseren Folianten gestrichen.');
    }
  };

  const selectedDayOfWeek = getDayOfWeek(date);
  const selectedDayConfig = getOpeningHoursForDate(date);
  const isTuesdaySelected = selectedDayOfWeek === 2 && !selectedDayConfig?.isOpen;
  const availableSlots = getTimeSlotsForDate(date);

  return (
    <section className="relative mx-auto max-w-5xl px-4 py-12 md:px-8">
      {/* Visual background lights */}
      <div className="absolute top-[10%] left-[20%] h-72 w-72 rounded-full bg-gold-primary/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[20%] right-[10%] h-72 w-72 rounded-full bg-gold-secondary/5 blur-3xl pointer-events-none" />

      {/* Custom Calendar Modal */}
      <CustomCalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        selectedDate={date}
        onSelectDate={(newDate) => setDate(newDate)}
      />

      {/* View Header Tabs */}
      <div className="flex border-b border-gold-secondary/30 mb-8 max-w-lg mx-auto">
        <button
          id="tab-create-booking"
          onClick={() => {
            setActiveTab('create');
            setLastCreated(null);
          }}
          className={`flex-1 py-4 text-center font-cinzel text-xs font-black tracking-widest uppercase transition-all border-b-2 cursor-pointer ${
            activeTab === 'create'
              ? 'border-gold-primary text-gold-bright'
              : 'border-transparent text-cream-parchment/50 hover:text-cream-parchment'
          }`}
        >
          Hoftafel Buchen
        </button>
        <button
          id="tab-search-booking"
          onClick={() => {
            setActiveTab('search');
            setSearchedReservation(null);
            setSearchError('');
          }}
          className={`flex-1 py-4 text-center font-cinzel text-xs font-black tracking-widest uppercase transition-all border-b-2 cursor-pointer ${
            activeTab === 'search'
              ? 'border-gold-primary text-gold-bright'
              : 'border-transparent text-cream-parchment/50 hover:text-cream-parchment'
          }`}
        >
          Zunftbrief Suchen
        </button>
      </div>

      {/* ================= TAB 1: CREATE BOOKING ================= */}
      {activeTab === 'create' && (
        <div className="max-w-3xl mx-auto">
          {lastCreated ? (
            /* Success Certificate */
            <div 
              id="booking-certificate-card"
              className="relative border-4 border-double border-gold-primary bg-void-black p-8 md:p-12 text-center text-cream-parchment animate-in fade-in duration-300"
            >
              <div className="gilded-corner gilded-corner-tl" />
              <div className="gilded-corner gilded-corner-tr" />
              <div className="gilded-corner gilded-corner-bl" />
              <div className="gilded-corner gilded-corner-br" />

              {lastCreated.guests >= 11 ? (
                <>
                  <div className="flex justify-center mb-6 text-gold-primary candle-glow">
                    <Sparkles className="h-16 w-16 text-gold-bright" />
                  </div>

                  <h2 className="font-cinzel text-2xl md:text-3xl font-bold tracking-widest text-gold-bright uppercase mb-2">
                    ANFRAGE ERFOLGREICH EINGEGANGEN
                  </h2>
                  <p className="font-serif text-sm italic text-gold-secondary/80 mb-6">
                    {lastCreated.guests >= 20
                      ? '~ Eure Großgruppen-Anfrage wird geprüft ~'
                      : '~ Eure Voranfrage wird geprüft ~'}
                  </p>

                  <div className="my-6 p-5 border-2 border-gold-primary bg-gold-primary/10 text-left rounded-sm relative shadow-lg">
                    <div className="flex items-center gap-2 mb-2 text-gold-bright font-cinzel text-xs md:text-sm font-bold uppercase tracking-wider">
                      <Sparkles className="h-4 w-4 text-gold-primary shrink-0" />
                      <span>Eingangsbestätigung Eurer Voranfrage</span>
                    </div>
                    <p className="font-serif text-sm text-cream-parchment leading-relaxed">
                      Seid gegrüßt, <strong>{lastCreated.name}</strong>! Eure Anfrage für <strong>{lastCreated.guests >= 20 ? '20+' : lastCreated.guests} Gefährten</strong> am <strong>{formatGermanDate(lastCreated.date)} um {lastCreated.time} Uhr</strong> ist wohlbehalten in der Drachen Taverne eingegangen.
                    </p>
                    <div className="mt-3 p-3.5 bg-tavern-dark/90 border border-gold-primary/50 rounded font-serif text-xs md:text-sm text-gold-bright flex items-start sm:items-center gap-3">
                      <Phone className="h-5 w-5 text-gold-primary shrink-0 mt-0.5 sm:mt-0" />
                      <span>
                        Wir werden uns <strong>schnellstmöglich telefonisch unter {lastCreated.phone}</strong> bei Euch melden, um die Tischordnung, Speisenfolge und alle weiteren Details persönlich mit Euch zu besprechen.
                      </span>
                    </div>
                    <p className="mt-3 text-xs font-serif italic text-cream-parchment/75">
                      * Nach unserer gemeinsamen telefonischen Absprache wird Eure Tafel fest und verbindlich im Folianten der Taverne eingetragen.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-center mb-6 text-gold-primary candle-glow">
                    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                  </div>

                  <h2 className="font-cinzel text-2xl md:text-3xl font-bold tracking-widest text-gold-bright uppercase mb-2">
                    ZUNFTBRIEF BESTÄTIGT
                  </h2>
                  <p className="font-serif text-sm italic text-gold-secondary/80 mb-6">
                    ~ Gezeichnet im Folianten der Drachen Taverne ~
                  </p>
                </>
              )}

              <div className="my-8 border-y border-gold-secondary/30 py-6 space-y-3 font-serif text-base">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="text-gold-primary uppercase font-cinzel text-xs font-bold mr-1">
                    {lastCreated.guests >= 11 ? 'Anfragenummer:' : 'Nummer:'}
                  </span>
                  <strong className="text-gold-bright text-lg font-cinzel tracking-wider">{lastCreated.id}</strong>
                  <button
                    type="button"
                    onClick={copyBookingCode}
                    title="Buchungscode kopieren"
                    className="ml-2 inline-flex items-center gap-1.5 text-xs font-cinzel text-gold-secondary hover:text-gold-bright border border-gold-secondary/40 hover:border-gold-primary px-2.5 py-1 rounded bg-tavern-dark/50 hover:bg-tavern-dark transition-all cursor-pointer"
                  >
                    {hasCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-green-400" />
                        <span className="text-green-400 text-[11px] font-bold">Kopiert!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span className="text-[11px]">Kopieren</span>
                      </>
                    )}
                  </button>
                </div>
                <p><span className="text-gold-primary uppercase font-cinzel text-xs font-bold mr-2">Großmeister/in:</span> {lastCreated.name}</p>
                {lastCreated.phone && (
                  <p><span className="text-gold-primary uppercase font-cinzel text-xs font-bold mr-2">Telefon / Handy:</span> {lastCreated.phone}</p>
                )}
                <p>
                  <span className="text-gold-primary uppercase font-cinzel text-xs font-bold mr-2">Gefährten:</span>
                  {lastCreated.guests >= 20
                    ? '20+ Ritter / Ladies'
                    : lastCreated.guests === 1
                    ? '1 Ritter / Ladie'
                    : `${lastCreated.guests} Ritter / Ladies`}
                  {lastCreated.guests >= 20 ? (
                    <span className="ml-2 text-[10px] uppercase font-cinzel text-gold-bright border border-gold-primary/40 px-1.5 py-0.5 rounded bg-gold-primary/10">
                      Großgruppen-Anfrage
                    </span>
                  ) : lastCreated.guests >= 11 ? (
                    <span className="ml-2 text-[10px] uppercase font-cinzel text-gold-bright border border-gold-primary/40 px-1.5 py-0.5 rounded bg-gold-primary/10">
                      Voranfrage
                    </span>
                  ) : null}
                </p>
                <p><span className="text-gold-primary uppercase font-cinzel text-xs font-bold mr-2">Festmahl-Zeit:</span> {formatGermanDate(lastCreated.date)} um {lastCreated.time} Uhr</p>
                <p><span className="text-gold-primary uppercase font-cinzel text-xs font-bold mr-2">Gewölbe:</span> {lastCreated.vault}</p>
                {lastCreated.notes && (
                  <p><span className="text-gold-primary uppercase font-cinzel text-xs font-bold mr-2">Wünsche:</span> <span className="italic">{lastCreated.notes}</span></p>
                )}
              </div>

              {lastCreated.guests >= 11 ? (
                <div className="my-6 p-5 border border-gold-secondary/30 bg-tavern-dark/40 text-left rounded-sm">
                  <div className="flex items-center gap-2 mb-2 text-gold-bright font-cinzel text-xs font-bold uppercase tracking-wider">
                    <Clock className="h-4 w-4 text-gold-secondary shrink-0" />
                    <span>Nächste Schritte & Rückfragen</span>
                  </div>
                  <p className="font-serif text-xs md:text-sm text-cream-parchment/90 leading-relaxed">
                    Haltet bitte Euer Telefon bereit – unsere Wirtsleute werden sich schnellstmöglich bei Euch melden.
                    Möchtet Ihr vorab noch etwas ändern oder habt dringende Fragen? Ihr erreicht uns zu unseren Öffnungszeiten auch direkt in der Taverne:
                  </p>
                  <div className="mt-3 pt-3 border-t border-gold-secondary/20 text-xs font-serif text-cream-parchment/80 flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-gold-primary shrink-0" />
                    <span>
                      Tavernen-Telefon:{' '}
                      <a href="tel:035839389365" onClick={trackPhoneCallClick} className="text-gold-bright hover:text-gold-primary underline font-bold">
                        03583 9389365
                      </a>
                    </span>
                  </div>
                </div>
              ) : (
                /* Notice for kitchen planning & timely cancellation */
                <div className="my-6 p-5 border border-gold-primary/40 bg-gold-primary/5 text-left rounded-sm relative">
                  <div className="flex items-center gap-2 mb-2 text-gold-bright font-cinzel text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="h-4 w-4 text-gold-primary shrink-0" />
                    <span>Ein Wort unserer Küchenmeister & Schankwirte</span>
                  </div>
                  <p className="font-serif text-xs md:text-sm text-cream-parchment/90 leading-relaxed">
                    In unserer Taverne wird jedes Festmahl mit frischen Zutaten und viel Herzblut zubereitet.
                    Sollte Euer Bund verhindert sein oder sich Eure Pläne ändern, bitten wir Euch herzlich, uns dies so zeitig wie möglich mitzuteilen.
                  </p>
                  <div className="mt-3 pt-3 border-t border-gold-secondary/20 text-xs font-serif text-cream-parchment/80 space-y-1.5">
                    <p>
                      • <strong className="text-gold-bright">Online stornieren:</strong> Direkt hier unten über die rote Schaltfläche <span className="text-red-400 font-cinzel text-[11px] font-bold">„Stornieren“</span> oder später jederzeit im Reiter <span className="text-gold-primary font-cinzel text-[11px] font-bold">„Zunftbrief suchen“</span> mit Eurem Buchungscode <strong className="text-gold-bright">{lastCreated.id}</strong>.
                    </p>
                    <p>
                      • <strong className="text-gold-bright">Persönlich Bescheid geben:</strong> Ruft uns gern direkt unter{' '}
                      <a href="tel:035839389365" onClick={trackPhoneCallClick} className="text-gold-bright hover:text-gold-primary underline font-bold">
                        03583 9389365
                      </a>{' '}
                      an – besonders bei kurzfristigen Änderungen oder veränderter Gästeanzahl.
                    </p>
                  </div>
                  <p className="mt-3 text-[11px] font-serif italic text-gold-secondary/80">
                    So verderben keine köstlichen Speisen und andere hungrige Wanderer erhalten Einlass an die Tafel. Habt Dank für Eure Zunft-Ehre!
                  </p>
                </div>
              )}

              <p className="font-serif text-xs text-cream-parchment/60 mb-6 max-w-md mx-auto">
                Notiert Euch Euren Buchungscode <strong>{lastCreated.id}</strong> zum späteren Nachschlagen oder Verwalten.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  id="btn-new-booking"
                  onClick={() => setLastCreated(null)}
                  className="bg-gold-primary px-6 py-3 font-cinzel text-xs font-bold tracking-widest uppercase text-void-black hover:bg-gold-bright transition-colors cursor-pointer"
                >
                  {lastCreated.guests >= 11 ? 'Neue Reservierung / Anfrage' : 'Weiteren Tisch reservieren'}
                </button>
                <button
                  id="btn-cancel-this-booking"
                  onClick={() => handleDelete(lastCreated.id)}
                  className="border border-red-500/50 px-6 py-3 font-cinzel text-xs font-bold tracking-widest uppercase text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  {lastCreated.guests >= 11 ? 'Anfrage zurückziehen' : 'Stornieren'}
                </button>
              </div>
            </div>
          ) : (
            /* Booking Form */
            <form 
              onSubmit={handleCreateReservation} 
              className="relative border border-gold-secondary/30 bg-tavern-dark/30 p-6 md:p-10 shadow-2xl backdrop-blur-sm"
            >
              <div className="gilded-corner gilded-corner-tl" />
              <div className="gilded-corner gilded-corner-tr" />
              <div className="gilded-corner gilded-corner-bl" />
              <div className="gilded-corner gilded-corner-br" />

              <div className="text-center mb-6">
                <h1 className="font-cinzel text-2xl font-bold tracking-widest text-gold-bright uppercase">
                  EINE TAFEL RESERVIEREN
                </h1>
                <p className="font-serif text-xs italic text-cream-parchment/70 mt-1.5">
                  Online-Tischreservierung im Mittelalter-Restaurant Drachen Taverne Zittau · Historisches Gewölbe &amp; Biergarten
                </p>
              </div>

              {/* Phone reservation direct banner */}
              {isTavernOpenNow ? (
                <div className="mb-8 border border-gold-primary/40 bg-gold-primary/15 p-4 text-center gilded-border">
                  <p className="font-cinzel text-xs font-bold uppercase tracking-wider text-gold-bright flex items-center justify-center gap-2">
                    <Phone className="h-4 w-4 text-gold-primary shrink-0" />
                    <span>Lieber persönlich am Telefon reservieren?</span>
                  </p>
                  <p className="font-serif text-sm text-cream-parchment/90 mt-1">
                    Ruft unsere Wirtsleute direkt in der Taverne an:{' '}
                    <a 
                      href="tel:035839389365" 
                      onClick={trackPhoneCallClick}
                      className="font-bold text-gold-bright hover:text-gold-primary underline tracking-wider inline-flex items-center gap-1"
                    >
                      03583 9389365
                    </a>
                  </p>
                </div>
              ) : (
                <div className="mb-8 border border-gold-secondary/30 bg-tavern-dark/60 p-4 text-center gilded-border">
                  <p className="font-cinzel text-xs font-bold uppercase tracking-wider text-gold-secondary flex items-center justify-center gap-2">
                    <Clock className="h-4 w-4 text-gold-secondary shrink-0" />
                    <span>Die Taverne hat aktuell geschlossen</span>
                  </p>
                  <p className="font-serif text-sm text-cream-parchment/80 mt-1">
                    Reserviert Euren Tisch bequem online oder ruft uns zu den Öffnungszeiten persönlich an.
                  </p>
                </div>
              )}

              <div className="space-y-6">
                {prefillBanner && (
                  <div className="flex items-center justify-between gap-3 rounded-sm border border-gold-primary/40 bg-gold-primary/10 px-3.5 py-2.5 text-xs font-serif text-gold-bright">
                    <div className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-gold-primary shrink-0" aria-hidden="true" />
                      <span>
                        Vorauswahl übernommen:{' '}
                        <strong>
                          {formatShortGermanDate(date || prefillBanner.date)} · {(time || prefillBanner.time)} Uhr ·{' '}
                          {guests >= 20 ? '20+' : guests} {guests === 1 ? 'Gefährte' : 'Gefährten'}
                        </strong>{' '}
                        — nur noch Euren Namen eintragen.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrefillBanner(null)}
                      aria-label="Hinweis schließen"
                      className="p-0.5 text-gold-secondary/70 hover:text-gold-bright transition-colors cursor-pointer shrink-0"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {/* Name & Email inputs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col space-y-2">
                    <label className="font-cinzel text-xs font-bold tracking-widest text-gold-primary uppercase flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" /> Großmeister/in *
                    </label>
                    <input
                      id="input-name"
                      type="text"
                      required
                      placeholder="z.B. Burgherr von Drachenfels"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="border-0 border-b-2 border-gold-secondary/40 bg-transparent py-2 font-serif text-base text-cream-parchment placeholder:text-cream-parchment/30 outline-none focus:border-gold-primary focus:drop-shadow-[0_4px_6px_rgba(212,175,55,0.15)] transition-all"
                    />
                  </div>

                  <div className="flex flex-col space-y-2">
                    <label className="font-cinzel text-xs font-bold tracking-widest text-gold-primary uppercase flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" /> {isInquiry ? 'Handynummer *' : 'Telefonnummer'}
                      </span>
                      {isInquiry ? (
                        <span className="text-[10px] font-normal lowercase text-gold-bright tracking-normal">
                          (Pflichtfeld für Rückruf)
                        </span>
                      ) : (
                        <span className="text-[10px] font-normal lowercase opacity-75 tracking-normal">
                          (optional)
                        </span>
                      )}
                    </label>
                    <input
                      id="input-phone"
                      type="tel"
                      required={isInquiry}
                      placeholder={isInquiry ? 'z.B. 0170 1234567 (für telefonischen Rückruf)' : 'z.B. 0170 1234567'}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={`border-0 border-b-2 bg-transparent py-2 font-serif text-base text-cream-parchment placeholder:text-cream-parchment/30 outline-none transition-all ${
                        isInquiry
                          ? 'border-gold-primary/80 focus:border-gold-bright focus:drop-shadow-[0_4px_6px_rgba(212,175,55,0.25)]'
                          : 'border-gold-secondary/40 focus:border-gold-primary focus:drop-shadow-[0_4px_6px_rgba(212,175,55,0.15)]'
                      }`}
                    />
                  </div>
                </div>

                {/* Guests, Date & Time selectors */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
                  {/* Guests Selector */}
                  <div className="flex flex-col space-y-2">
                    <label className="font-cinzel text-xs font-bold tracking-widest text-gold-primary uppercase flex items-center justify-between">
                      <span>Anzahl Gefährten *</span>
                      {isInquiry && (
                        <span className="text-[10px] text-gold-bright font-normal uppercase tracking-wider">
                          {isLargeGroup ? '[Großgruppe]' : '[Anfrage]'}
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <select
                        id="select-guests"
                        value={guests}
                        onChange={(e) => setGuests(parseInt(e.target.value))}
                        className="w-full appearance-none border-0 border-b-2 border-gold-secondary/40 bg-tavern-dark py-3 pr-10 pl-2 font-serif text-base text-cream-parchment outline-none focus:border-gold-primary transition-all cursor-pointer"
                      >
                        {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                          <option key={num} value={num} className="bg-void-black text-cream-parchment py-2">
                            {num === 20
                              ? '20+ (Großgruppen-Anfrage)'
                              : num >= 11
                              ? `${num} Ritter / Ladies [Anfrage]`
                              : num === 1
                              ? '1 Ritter / Ladie'
                              : `${num} Ritter / Ladies`}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-secondary" />
                    </div>
                    {isLargeGroup ? (
                      <p className="text-[11px] font-serif italic text-gold-bright leading-tight pt-1">
                        * Ab 20 Personen als Großgruppen-Anfrage: Bitte Handynummer angeben. Wir melden uns zeitnah persönlich zur Abstimmung.
                      </p>
                    ) : isInquiry ? (
                      <p className="text-[11px] font-serif italic text-gold-bright leading-tight pt-1">
                        * Ab 11 Personen als Voranfrage: Bitte Handynummer angeben. Wir melden uns zeitnah persönlich zur Abstimmung.
                      </p>
                    ) : (
                      <p className="text-[11px] font-serif italic text-cream-parchment/60 leading-tight pt-1">
                        * Bis 10 Personen sofort online reservieren. Ab 11 Personen als Voranfrage mit persönlicher Absprache.
                      </p>
                    )}
                  </div>

                  {/* Date Input with Custom Visual Calendar */}
                  <div className="flex flex-col space-y-2 col-span-1 md:col-span-1">
                    <label className="font-cinzel text-xs font-bold tracking-widest text-gold-primary uppercase flex items-center justify-between">
                      <span>Tag des Festmahls *</span>
                    </label>

                    {/* Interactive Calendar Button */}
                    <div className="relative">
                      <button
                        type="button"
                        id="btn-open-calendar"
                        onClick={() => setIsCalendarOpen(true)}
                        className="w-full border-0 border-b-2 border-gold-secondary/40 bg-tavern-dark/60 py-2 px-1 font-serif text-sm md:text-base text-gold-bright text-left flex items-center justify-between hover:border-gold-primary hover:bg-gold-primary/10 transition-all cursor-pointer group"
                      >
                        <span className="truncate">{formatGermanDate(date) || 'Tag wählen...'}</span>
                        <Calendar className="h-4 w-4 text-gold-secondary group-hover:text-gold-bright shrink-0 ml-2" />
                      </button>

                      {/* Hidden native input fallback sync */}
                      <input
                        id="input-date"
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="sr-only"
                        tabIndex={-1}
                      />
                    </div>
                  </div>

                  {/* Dynamic Time Select */}
                  <div className="flex flex-col space-y-2">
                    <label className="font-cinzel text-xs font-bold tracking-widest text-gold-primary uppercase flex items-center justify-between">
                      <span>Stunde des Tages *</span>
                      {date && !isTuesdaySelected && (
                        <span className="text-[10px] text-cream-parchment/50 font-serif lowercase font-normal">
                          (küchenschluss-regelung)
                        </span>
                      )}
                    </label>

                    <div className="relative">
                      <select
                        id="select-time"
                        disabled={isTuesdaySelected || isDayFullyBlocked || availableSlots.length === 0}
                        value={time}
                        onChange={(e) => {
                          setTime(e.target.value);
                          setSlotNotice('');
                        }}
                        className="w-full appearance-none border-0 border-b-2 border-gold-secondary/40 bg-tavern-dark py-3 pr-10 pl-2 font-serif text-base text-cream-parchment outline-none focus:border-gold-primary transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isTuesdaySelected ? (
                          <option value="" className="bg-void-black text-red-400">
                            Geschlossen (Ruhetag)
                          </option>
                        ) : isDayFullyBlocked ? (
                          <option value="" className="bg-void-black text-red-400">
                            Geschlossen {dayBlockedReason ? `(${dayBlockedReason})` : '(Gesperrt)'}
                          </option>
                        ) : availableSlots.length > 0 ? (
                          availableSlots.map((hr) => {
                            const { remaining, isCompletelyFull, hasEnoughRoom, isBlocked } = getSlotDetails(hr, guests);

                            let label = `${hr} Uhr`;
                            if (isBlocked) {
                              label = `${hr} Uhr — Gesperrt`;
                            } else if (isCompletelyFull) {
                              label = `${hr} Uhr — Ausgebucht`;
                            } else if (!hasEnoughRoom) {
                              if (guests > 10) {
                                label = `${hr} Uhr — Für Großgruppen belegt`;
                              } else if (remaining > 0) {
                                label = `${hr} Uhr — Nur noch ${remaining} ${remaining === 1 ? 'Platz' : 'Plätze'} frei`;
                              } else {
                                label = `${hr} Uhr — Ausgebucht`;
                              }
                            } else if (guests <= 10 && remaining < 10) {
                              label = `${hr} Uhr (${remaining} Plätze frei)`;
                            }

                            return (
                              <option
                                key={hr}
                                value={hr}
                                disabled={!hasEnoughRoom}
                                className={
                                  !hasEnoughRoom
                                    ? 'bg-void-black text-cream-parchment/35 italic'
                                    : 'bg-void-black text-cream-parchment'
                                }
                              >
                                {label}
                              </option>
                            );
                          })
                        ) : (
                          <option value="" className="bg-void-black text-cream-parchment">
                            Keine Zeiten verfügbar
                          </option>
                        )}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-secondary" />
                    </div>
                    {slotNotice && !isTuesdaySelected && (
                      <div className="mt-2 p-2.5 border border-gold-primary/30 bg-gold-primary/10 rounded flex items-center gap-2 text-xs font-serif text-gold-bright animate-in fade-in duration-200">
                        <Sparkles className="h-3.5 w-3.5 text-gold-primary shrink-0" />
                        <span>{slotNotice}</span>
                      </div>
                    )}
                    {date && !isTuesdaySelected && selectedDayConfig?.isOpen && (
                      <p className="text-[11px] font-serif italic text-cream-parchment/60 leading-tight pt-1">
                        * Küchenschluss abends 1 Stunde vor Schließung{selectedDayOfWeek === 0 ? ' (20:00 Uhr)' : ' (21:00 Uhr)'}.
                      </p>
                    )}
                  </div>
                </div>

                {/* Large group inquiry info banner */}
                {isInquiry && (
                  <div className="p-4 border border-gold-primary/50 bg-gold-primary/10 rounded flex items-start space-x-3 animate-in fade-in duration-200">
                    <Sparkles className="h-5 w-5 text-gold-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold font-cinzel text-xs text-gold-bright tracking-wide uppercase">
                        {isLargeGroup ? 'Großgruppen-Anfrage (20+ Gefährten)' : `Voranfrage (${guests} Gefährten)`}
                      </p>
                      <p className="mt-1 text-xs md:text-sm font-serif text-cream-parchment/90 leading-relaxed">
                        {isLargeGroup
                          ? 'Für Gesellschaften ab 20 Personen bereiten wir die Hoftafel individuell vor. Daher ist die Angabe Eurer Handynummer erforderlich. Wir rufen Euch schnellstmöglich persönlich an, um Tischordnung, Speisenfolge und alle Wünsche abzustimmen.'
                          : 'Für Gruppen ab 11 Personen bereiten wir die Hoftafel individuell vor. Daher ist die Angabe Eurer Handynummer erforderlich. Wir rufen Euch schnellstmöglich persönlich an, um Tischordnung, Speisenfolge und alle Wünsche abzustimmen.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Tuesday Ruhetag Warning Banner */}
                {isTuesdaySelected && (
                  <div className="p-4 border border-red-500/50 bg-red-950/30 text-red-200 text-xs md:text-sm font-serif flex items-start space-x-3 rounded animate-in fade-in duration-200">
                    <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold font-cinzel text-red-300 tracking-wide uppercase">
                        Dienstags ist die Taverne geschlossen
                      </p>
                      <p className="mt-1 text-cream-parchment/80 leading-relaxed">
                        An Dienstagen ruhen Drachen und Wirtsleute. Bitte wählt über den Kalender einen anderen Tag für Eure Tischreservierung!
                      </p>
                    </div>
                  </div>
                )}

                {/* Ganztags-Sperre Warning Banner */}
                {isDayFullyBlocked && !isTuesdaySelected && (
                  <div className="p-4 border border-red-500/50 bg-red-950/30 text-red-200 text-xs md:text-sm font-serif flex items-start space-x-3 rounded animate-in fade-in duration-200">
                    <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold font-cinzel text-red-300 tracking-wide uppercase">
                        {dayBlockedReason ? `Geschlossen: ${dayBlockedReason}` : 'Taverne an diesem Tag geschlossen'}
                      </p>
                      <p className="mt-1 text-cream-parchment/80 leading-relaxed">
                        An diesem Tag können leider keine Online-Reservierungen angenommen werden. Bitte wählt über das Kalendersymbol einen anderen Tag für Euer Festmahl!
                      </p>
                    </div>
                  </div>
                )}

                {/* Vault / Location Selection */}
                <div className="flex flex-col space-y-3 pt-2">
                  <label className="font-cinzel text-xs font-bold tracking-widest text-gold-primary uppercase mb-1">
                    Wählt Euer Gewölbe
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      {
                        name: 'Die Grosse Kathedrale',
                        desc: 'Massive, kreuzförmige Deckenbögen und schwere Eichentische für große Bünde, getaucht in warmes, flackerndes Kerzenlicht. Ideal für königliche Gelage.',
                        isWinterPaused: false,
                      },
                      {
                        name: 'Unter den alten Linden',
                        desc: 'Ein lauschiger Biergarten im Schatten uralter Linden. Ruht im Winterschlaf – zur kalten Jahreszeit geschlossen. Wiedereröffnung im Frühjahr.',
                        isWinterPaused: true,
                      },
                    ].map((v) => (
                      <div
                        key={v.name}
                        id={`vault-option-${v.name.replace(/\s+/g, '-').toLowerCase()}`}
                        onClick={() => {
                          if (!v.isWinterPaused) {
                            setVault(v.name);
                          }
                        }}
                        className={`border-2 p-4 transition-all duration-300 text-left flex flex-col relative ${
                          v.isWinterPaused
                            ? 'border-zinc-700/50 bg-zinc-950/60 opacity-60 cursor-not-allowed select-none'
                            : vault === v.name
                            ? 'border-gold-primary bg-gold-primary/10 cursor-pointer'
                            : 'border-gold-secondary/20 bg-void-black/20 hover:border-gold-secondary/50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`font-cinzel text-xs font-black tracking-wider block ${
                            v.isWinterPaused ? 'text-zinc-400' : 'text-gold-bright'
                          }`}>
                            {v.name}
                          </span>
                          {v.isWinterPaused && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-cinzel font-bold text-sky-200 bg-sky-950/70 border border-sky-400/30">
                              <Snowflake className="w-2.5 h-2.5 text-sky-300 animate-spin-slow" />
                              Winterschlaf
                            </span>
                          )}
                        </div>
                        <p className={`font-serif text-[11px] leading-relaxed ${
                          v.isWinterPaused ? 'text-zinc-400/80' : 'text-cream-parchment/60'
                        }`}>
                          {v.desc}
                        </p>
                        {v.isWinterPaused && (
                          <p className="mt-2 font-cinzel text-[10px] text-sky-300/80 uppercase tracking-wide">
                            ❄ Erst im Frühjahr wieder reservierbar
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes Input */}
                <div className="flex flex-col space-y-2">
                  <label className="font-cinzel text-xs font-bold tracking-widest text-gold-primary uppercase">
                    Sonderwünsche an die Taverne
                  </label>
                  <textarea
                    id="input-notes"
                    rows={3}
                    placeholder="Eintragungen über Allergien, besondere Gerichte oder Feierlichkeiten..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="border-0 border-b-2 border-gold-secondary/40 bg-transparent py-2 font-serif text-sm text-cream-parchment placeholder:text-cream-parchment/30 outline-none focus:border-gold-primary transition-all resize-none"
                  />
                </div>
              </div>

              <div className="mt-10 text-center">
                <button
                  id="btn-submit-booking"
                  type="submit"
                  disabled={isSubmitting || isTuesdaySelected || isDayFullyBlocked || !time}
                  className="w-full sm:w-auto bg-gold-primary border border-gold-primary px-10 py-4 font-cinzel text-sm font-black tracking-widest uppercase text-void-black hover:bg-gold-bright transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting
                    ? 'Brieftaube fliegt...'
                    : isTuesdaySelected
                    ? 'Dienstags geschlossen'
                    : isDayFullyBlocked
                    ? '🔒 Tag geschlossen'
                    : isLargeGroup
                    ? 'Großgruppen-Anfrage absenden'
                    : isInquiry
                    ? 'Voranfrage absenden'
                    : 'Tischvertragsbrief absenden'}
                </button>
                <p className="text-[11px] font-serif italic text-cream-parchment/50 mt-3 max-w-md mx-auto">
                  {isLargeGroup
                    ? 'Bei Gesellschaften ab 20 Gefährten handelt es sich um eine Großgruppen-Anfrage. Unsere Wirtsleute prüfen den Termin und melden sich schnellstmöglich telefonisch bei Euch, um alles Weitere persönlich zu besprechen.'
                    : isInquiry
                    ? 'Bei Gruppen ab 11 Gefährten handelt es sich um eine Voranfrage. Unsere Wirtsleute prüfen den Termin und melden sich schnellstmöglich telefonisch bei Euch, um alles Weitere persönlich zu besprechen.'
                    : 'Mit Absenden haltet Ihr Eurem Bund die Plätze frei. Sollte sich Euer Plan ändern, bitten wir um baldigste Nachricht oder Stornierung.'}
                </p>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ================= TAB 2: SEARCH DATA ================= */}
      {activeTab === 'search' && (
        <div className="max-w-2xl mx-auto">
          {/* Query Form */}
          <form 
            onSubmit={handleSearch} 
            className="flex flex-col space-y-4 border border-gold-secondary/30 p-6 bg-tavern-dark/20 mb-8"
          >
            <label className="font-cinzel text-xs font-black tracking-widest text-gold-primary uppercase">
              RESERVIERUNGSCODE ODER TELEFONNUMMER EINGEBEN
            </label>
            <div className="flex flex-col sm:flex-row gap-4">
              <input
                id="search-input"
                type="text"
                placeholder="z.B. DRAK-482193, 482193 oder 0170 1234567"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                className="flex-1 border-0 border-b-2 border-gold-secondary bg-transparent py-2.5 font-serif text-base text-cream-parchment outline-none focus:border-gold-primary tracking-wider"
              />
              <button
                id="btn-search"
                type="submit"
                disabled={isSearching}
                className="bg-gold-primary text-void-black px-6 py-2.5 font-cinzel text-xs font-bold uppercase tracking-widest hover:bg-gold-bright transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSearching ? 'Suche läuft...' : 'Im Folianten Suchen'}
              </button>
            </div>
          </form>

          {searchError && (
            <div className="p-4 border border-red-500/40 bg-red-950/20 text-red-300 text-sm font-serif mb-6 text-center">
              {searchError}
            </div>
          )}

          {searchedReservation && (
            <div className="border border-gold-primary/50 bg-tavern-dark/40 p-6 space-y-4 font-serif text-sm">
              <div className="flex justify-between items-center border-b border-gold-secondary/20 pb-3">
                <span className="font-cinzel text-gold-bright font-bold">{searchedReservation.id}</span>
                <span className="text-xs text-gold-secondary">{searchedReservation.vault}</span>
              </div>
              {searchedReservation.guests >= 11 || searchedReservation.status === 'inquiry' ? (
                <div className="p-3 border border-gold-primary/40 bg-gold-primary/10 text-xs font-serif text-gold-bright rounded flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-gold-primary shrink-0" />
                  <span>
                    <strong>Status: Voranfrage eingegangen</strong> – Unsere Wirtsleute melden sich zeitnah telefonisch unter {searchedReservation.phone || 'Eurer Handynummer'} zur persönlichen Abstimmung.
                  </span>
                </div>
              ) : (
                <div className="p-2 border border-green-500/30 bg-green-950/20 text-xs font-serif text-green-300 rounded flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-400 shrink-0" />
                  <span><strong>Status: Tischreservierung bestätigt</strong></span>
                </div>
              )}
              <div className="space-y-1">
                <p><strong>Großmeister/in:</strong> {searchedReservation.name}</p>
                {searchedReservation.phone && <p><strong>Handy / Telefon:</strong> {searchedReservation.phone}</p>}
                {searchedReservation.email && <p><strong>E-Mail:</strong> {searchedReservation.email}</p>}
                <p>
                  <strong>{searchedReservation.guests === 1 ? 'Ritter / Ladie:' : 'Ritter / Ladies:'}</strong>{' '}
                  {searchedReservation.guests >= 20
                    ? '20+ Personen (Großgruppen-Anfrage)'
                    : searchedReservation.guests >= 11
                    ? `${searchedReservation.guests} Personen (Voranfrage)`
                    : searchedReservation.guests === 1
                    ? '1 Person'
                    : `${searchedReservation.guests} Personen`}
                </p>
                <p><strong>Zeitpunkt:</strong> {formatGermanDate(searchedReservation.date)} um {searchedReservation.time} Uhr</p>
                {searchedReservation.notes && <p><strong>Wünsche:</strong> {searchedReservation.notes}</p>}
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => handleDelete(searchedReservation.id)}
                  className="text-xs text-red-400 hover:text-red-300 underline font-cinzel uppercase tracking-wider cursor-pointer"
                >
                  {searchedReservation.guests >= 11 || searchedReservation.status === 'inquiry'
                    ? 'Anfrage zurückziehen'
                    : 'Reservierung Stornieren'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
