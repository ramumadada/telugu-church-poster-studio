export interface QuickTimingChip {
  id: string;
  chipLabelTe: string;
  chipLabelEn: string;
  value: string;
}

const SHORT_EN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const QUICK_HONORIFIC_CHIPS: readonly string[] = [
  'దైవజనులు',
  'పాస్టర్',
  'బ్రదర్',
  'సిస్టర్',
];

function computeNextWeekday(fromDate: Date, targetDayOfWeek: number): Date {
  const base = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate(),
  );
  const diff = (targetDayOfWeek - base.getDay() + 7) % 7;
  base.setDate(base.getDate() + diff);
  return base;
}

function formatCompactDateTag(date: Date): string {
  const month = SHORT_EN_MONTHS[date.getMonth()] ?? 'Sun';
  return `${date.getDate()} ${month}`;
}

/**
 * Generates 1-tap church timing chips anchored to upcoming Sunday/Friday
 * so volunteers can update poster date & time in a single tap without typing.
 */
export function buildQuickTimingChips(referenceDate: Date = new Date()): QuickTimingChip[] {
  const nextSunday = computeNextWeekday(referenceDate, 0);
  const nextFriday = computeNextWeekday(referenceDate, 5);
  const sundayTag = formatCompactDateTag(nextSunday);
  const fridayTag = formatCompactDateTag(nextFriday);

  return [
    {
      id: 'next-sunday-morning',
      chipLabelTe: `ఈ ఆదివారం (${sundayTag})`,
      chipLabelEn: 'Sun 9:30 AM',
      value: `ఈ ఆదివారం (${sundayTag}) • ఉ. 9:30 AM`,
    },
    {
      id: 'friday-fasting',
      chipLabelTe: `శుక్రవారం (${fridayTag})`,
      chipLabelEn: 'Fri 10:00 AM',
      value: `శుక్రవారం (${fridayTag}) • ఉ. 10:00 AM`,
    },
    {
      id: 'today-evening',
      chipLabelTe: 'ఈరోజు సా. 7:00 PM',
      chipLabelEn: 'Today 7 PM',
      value: 'ఈరోజు సాయంత్రం • 7:00 PM',
    },
    {
      id: 'night-prayer',
      chipLabelTe: 'రాత్రి 10:00 PM',
      chipLabelEn: 'Night 10 PM',
      value: 'రాత్రి 10:00 PM నుండి ఉదయం 4:00 AM వరకు',
    },
  ];
}
