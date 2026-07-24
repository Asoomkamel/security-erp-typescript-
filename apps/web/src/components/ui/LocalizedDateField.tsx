import { CalendarDays, Clock3 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useUiStore } from '../../stores/ui-store';

function parseIsoDate(value?: string) {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? { year: match[1], month: match[2], day: match[3] } : { year: '', month: '', day: '' };
}

function pad(value: string | number) {
  return String(value).padStart(2, '0');
}

export function LocalizedDateField({
  label,
  value,
  onChange,
  required = false,
  disabled = false,
  minYear,
  maxYear,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  minYear?: number;
  maxYear?: number;
}) {
  const locale = useUiStore((state) => state.locale);
  const [parts, setParts] = useState(() => parseIsoDate(value));
  const currentYear = new Date().getFullYear();
  const startYear = minYear ?? currentYear - 10;
  const endYear = maxYear ?? currentYear + 10;
  const intlLocale = locale === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-US';

  useEffect(() => setParts(parseIsoDate(value)), [value]);

  const years = useMemo(
    () => Array.from({ length: endYear - startYear + 1 }, (_, index) => String(endYear - index)),
    [endYear, startYear],
  );

  const months = useMemo(
    () => Array.from({ length: 12 }, (_, index) => ({
      value: pad(index + 1),
      label: new Intl.DateTimeFormat(intlLocale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, index, 1))),
    })),
    [intlLocale],
  );

  const daysInMonth = parts.year && parts.month
    ? new Date(Number(parts.year), Number(parts.month), 0).getDate()
    : 31;
  const days = Array.from({ length: daysInMonth }, (_, index) => pad(index + 1));

  const update = (key: 'year' | 'month' | 'day', nextValue: string) => {
    const next = { ...parts, [key]: nextValue };
    if (key !== 'day' && next.day && Number(next.day) > new Date(Number(next.year || currentYear), Number(next.month || 1), 0).getDate()) {
      next.day = '';
    }
    setParts(next);
    onChange(next.year && next.month && next.day ? `${next.year}-${next.month}-${next.day}` : '');
  };

  const numberLabel = (raw: string) => Number(raw).toLocaleString(intlLocale, { useGrouping: false });

  return (
    <label className="field-block">
      {label ? <span className="field-label">{label}{required ? ' *' : ''}</span> : null}
      <div className="localized-date-field" aria-label={label}>
        <CalendarDays size={18} className="localized-field-icon" />
        <select aria-label="اليوم" value={parts.day} disabled={disabled} required={required} onChange={(event) => update('day', event.target.value)}>
          <option value="">اليوم</option>
          {days.map((day) => <option key={day} value={day}>{numberLabel(day)}</option>)}
        </select>
        <select aria-label="الشهر" value={parts.month} disabled={disabled} required={required} onChange={(event) => update('month', event.target.value)}>
          <option value="">الشهر</option>
          {months.map((month) => <option key={month.value} value={month.value}>{month.label}</option>)}
        </select>
        <select aria-label="السنة" value={parts.year} disabled={disabled} required={required} onChange={(event) => update('year', event.target.value)}>
          <option value="">السنة</option>
          {years.map((year) => <option key={year} value={year}>{numberLabel(year)}</option>)}
        </select>
      </div>
    </label>
  );
}

export function LocalizedDateTimeField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const [date, setDate] = useState(value.split('T')[0] ?? '');
  const [time, setTime] = useState(value.split('T')[1] ?? '');

  useEffect(() => {
    const [nextDate = '', nextTime = ''] = value.split('T');
    setDate(nextDate);
    setTime(nextTime);
  }, [value]);

  const update = (nextDate: string, nextTime: string) => {
    setDate(nextDate);
    setTime(nextTime);
    onChange(nextDate && nextTime ? `${nextDate}T${nextTime}` : '');
  };

  return (
    <div className="date-time-field">
      <LocalizedDateField label={label} value={date} onChange={(nextDate) => update(nextDate, time)} required={required} />
      <label className="field-block time-field-block">
        <span className="field-label">الوقت{required ? ' *' : ''}</span>
        <div className="time-field">
          <Clock3 size={18} />
          <input
            type="time"
            value={time}
            required={required}
            onChange={(event) => update(date, event.target.value)}
            aria-label={`${label} - الوقت`}
          />
        </div>
      </label>
    </div>
  );
}
