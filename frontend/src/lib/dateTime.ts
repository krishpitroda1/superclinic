/**
 * Shared Date, Day, and Time utilities for consistent chronological storage & display.
 */

export function formatDayDateTime(input?: Date | string): string {
  const d = input ? (typeof input === 'string' ? new Date(input) : input) : new Date();
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }
  return d.toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export function formatDayDate(input?: Date | string): string {
  const d = input ? (typeof input === 'string' ? new Date(input) : input) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatLiveClock(d: Date): { dayDate: string; timeStr: string } {
  return {
    dayDate: d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }),
    timeStr: d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    })
  };
}
