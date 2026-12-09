import { getOpeningHoursForDate } from './openingHours';

/**
 * Format a Date object to YYYY-MM-DD using local time.
 */
export const formatYYYYMMDD = (d: Date): string => {
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Get the day of week (0 = Sun, 1 = Mon, ..., 6 = Sat) from a YYYY-MM-DD string.
 */
export const getDayOfWeek = (dateStr: string): number => {
  if (!dateStr) return -1;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return -1;
  return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
};

/**
 * Compute all valid 30-minute reservation slots for a given YYYY-MM-DD date.
 * Returns [] on closed days (e.g. Tuesday).
 */
export const getTimeSlotsForDate = (dateStr: string): string[] => {
  const config = getOpeningHoursForDate(dateStr);
  if (!config || !config.isOpen || !config.shifts) return [];

  const slots: string[] = [];
  for (const shift of config.shifts) {
    const [openHour, openMin] = shift.open.split(':').map(Number);
    const [lastHour, lastMin] = shift.lastSlot.split(':').map(Number);

    let currentMin = openHour * 60 + openMin;
    const endMin = lastHour * 60 + lastMin;

    while (currentMin <= endMin) {
      const h = Math.floor(currentMin / 60);
      const m = currentMin % 60;
      const formatted = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      slots.push(formatted);
      currentMin += 30;
    }
  }
  return slots;
};

/**
 * Find the next open day starting from `startDate` (skipping closed days like Tuesday).
 */
export const getNextOpenDate = (startDate: Date = new Date()): string => {
  const d = new Date(startDate);
  for (let i = 0; i < 7; i++) {
    if (getOpeningHoursForDate(d)?.isOpen) {
      return formatYYYYMMDD(d);
    }
    d.setDate(d.getDate() + 1);
  }
  return formatYYYYMMDD(new Date());
};

/**
 * Format YYYY-MM-DD to German long display, e.g. "Freitag, 18.12.2026".
 */
export const formatGermanDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const weekdays = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const dayName = weekdays[d.getDay()];
  const formattedDay = d.getDate().toString().padStart(2, '0');
  const formattedMonth = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${dayName}, ${formattedDay}.${formattedMonth}.${d.getFullYear()}`;
};

/**
 * Format YYYY-MM-DD to compact German display, e.g. "Fr, 18.12.".
 */
export const formatShortGermanDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const dayName = weekdays[d.getDay()];
  const formattedDay = d.getDate().toString().padStart(2, '0');
  const formattedMonth = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${dayName}, ${formattedDay}.${formattedMonth}.`;
};

/**
 * Return '18:00' if available in `slots`, otherwise the first available slot or ''.
 */
export const getPreferredDefaultSlot = (slots: string[]): string => {
  if (slots.includes('18:00')) return '18:00';
  return slots[0] || '';
};
