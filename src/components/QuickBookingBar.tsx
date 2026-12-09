import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Users, ArrowRight, X } from 'lucide-react';
import { ReservationPrefill, Screen } from '../types';
import { useCookieConsent } from '../context/CookieContext';
import {
  formatYYYYMMDD,
  getNextOpenDate,
  getPreferredDefaultSlot,
  getTimeSlotsForDate,
} from '../utils/reservationHelpers';

interface QuickBookingBarProps {
  currentScreen: Screen;
  onQuickBook: (prefill: ReservationPrefill) => void;
}

const ALLOWED_SCREENS = new Set<Screen>([
  Screen.HOME,
  Screen.MENU,
  Screen.GALLERY,
]);

const DISMISS_STORAGE_KEY = 'drak_quick_bar_dismissed';

export default function QuickBookingBar({ currentScreen, onQuickBook }: QuickBookingBarProps) {
  const { isReady, hasConsented, isSettingsOpen } = useCookieConsent();

  const [mounted, setMounted] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [hasScrolledEnough, setHasScrolledEnough] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  const [todayStr, setTodayStr] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('18:00');
  const [guests, setGuests] = useState(2);

  // Client-only initialization so SSR/prerendering never mismatches hydration
  useEffect(() => {
    const now = new Date();
    const initialDate = getNextOpenDate(now);
    const initialSlots = getTimeSlotsForDate(initialDate);

    setTodayStr(formatYYYYMMDD(now));
    setDate(initialDate);
    setTime(getPreferredDefaultSlot(initialSlots));

    try {
      if (sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1') {
        setIsDismissed(true);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }

    setMounted(true);
  }, []);

  // Track relaxed scroll threshold per screen
  useEffect(() => {
    if (!mounted) return;

    const threshold = currentScreen === Screen.HOME ? 240 : 120;
    const handleScroll = () => {
      setHasScrolledEnough(window.scrollY > threshold);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mounted, currentScreen]);

  // Hide bar gently before reaching the footer so legal links remain uncovered
  useEffect(() => {
    if (!mounted) return;
    const footerEl = document.querySelector('footer[role="contentinfo"]');
    if (!footerEl || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const anyIntersecting = entries.some((entry) => entry.isIntersecting);
        setIsFooterVisible(anyIntersecting);
      },
      { threshold: 0.05 },
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, [mounted]);

  const slots = date ? getTimeSlotsForDate(date) : [];
  const isClosedDay = Boolean(date) && slots.length === 0;

  // Keep selected time synced when user switches date
  useEffect(() => {
    if (!date) return;
    if (slots.length === 0) {
      setTime('');
      return;
    }
    if (!slots.includes(time)) {
      setTime(getPreferredDefaultSlot(slots));
    }
  }, [date, slots, time]);

  if (!mounted) return null;

  const isAllowedScreen = ALLOWED_SCREENS.has(currentScreen);
  const canShowOverCookie = isReady && hasConsented && !isSettingsOpen;
  const isVisible =
    isAllowedScreen &&
    !isDismissed &&
    canShowOverCookie &&
    hasScrolledEnough &&
    !isFooterVisible;

  const isInquiry = guests >= 11;
  const interactiveTabIndex = isVisible ? 0 : -1;

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage access errors
    }
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isClosedDay || !date || !time) return;
    onQuickBook({
      date,
      time,
      guests,
      fromQuickBooking: true,
    });
  };

  return (
    <aside
      aria-label="Schnellreservierung"
      aria-hidden={!isVisible}
      className={`hidden lg:block fixed bottom-0 inset-x-0 z-[45] transition-all duration-500 ease-out motion-reduce:transition-none ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="border-t border-gold-primary/30 bg-void-black/92 backdrop-blur-md shadow-[0_-8px_30px_rgba(0,0,0,0.65)]">
        <div className="mx-auto max-w-5xl px-6 py-2.5 flex items-center justify-between gap-4">
          {/* Subtle label */}
          <div className="flex items-center gap-2 shrink-0">
            <Calendar className="h-4 w-4 text-gold-primary shrink-0" aria-hidden="true" />
            <span className="font-cinzel text-[11px] font-bold tracking-[0.18em] text-gold-primary uppercase whitespace-nowrap">
              Schnellreservierung
            </span>
          </div>

          {/* Minimalist inline selection + CTA */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            {/* Date */}
            <label className="relative flex items-center">
              <span className="sr-only">Datum</span>
              <input
                type="date"
                aria-label="Datum"
                tabIndex={interactiveTabIndex}
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="h-9 rounded-sm border border-gold-secondary/35 bg-tavern-dark/90 px-2.5 font-serif text-xs text-cream-parchment outline-none focus:border-gold-primary transition-colors [color-scheme:dark] cursor-pointer"
              />
            </label>

            {/* Time */}
            <div className="relative flex items-center">
              <Clock
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-gold-secondary/80"
                aria-hidden="true"
              />
              <select
                aria-label="Uhrzeit"
                tabIndex={interactiveTabIndex}
                disabled={isClosedDay || slots.length === 0}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-9 rounded-sm border border-gold-secondary/35 bg-tavern-dark/90 pl-8 pr-6 font-serif text-xs text-cream-parchment outline-none focus:border-gold-primary transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isClosedDay ? (
                  <option value="" className="bg-void-black text-red-400">
                    Geschlossen (Ruhetag)
                  </option>
                ) : (
                  slots.map((slot) => (
                    <option key={slot} value={slot} className="bg-void-black text-cream-parchment">
                      {slot} Uhr
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Guests */}
            <div className="relative flex items-center">
              <Users
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-gold-secondary/80"
                aria-hidden="true"
              />
              <select
                aria-label="Anzahl Personen"
                tabIndex={interactiveTabIndex}
                value={guests}
                onChange={(e) => setGuests(parseInt(e.target.value, 10))}
                className="h-9 rounded-sm border border-gold-secondary/35 bg-tavern-dark/90 pl-8 pr-6 font-serif text-xs text-cream-parchment outline-none focus:border-gold-primary transition-colors cursor-pointer"
              >
                {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={num} className="bg-void-black text-cream-parchment">
                    {num === 20
                      ? '20+ Pers. (Anfrage)'
                      : num >= 11
                      ? `${num} Pers. (Anfrage)`
                      : num === 1
                      ? '1 Person'
                      : `${num} Personen`}
                  </option>
                ))}
              </select>
            </div>

            {/* Primary CTA */}
            <button
              id="quick-booking-submit"
              type="submit"
              tabIndex={interactiveTabIndex}
              disabled={isClosedDay || !date || !time}
              className="inline-flex items-center gap-1.5 h-9 rounded-sm bg-gold-primary px-4 font-cinzel text-xs font-bold uppercase tracking-wider text-void-black hover:bg-gold-bright transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shadow-[0_0_14px_rgba(212,175,55,0.25)]"
            >
              <span>{isInquiry ? 'Tisch anfragen' : 'Tisch sichern'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>

          {/* Dismiss */}
          <button
            type="button"
            tabIndex={interactiveTabIndex}
            onClick={handleDismiss}
            aria-label="Schnellreservierung schließen"
            title="Leiste ausblenden"
            className="p-1.5 text-cream-parchment/50 hover:text-gold-primary transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
