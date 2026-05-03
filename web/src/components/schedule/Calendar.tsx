import { useState, useRef } from 'react';
import { Button } from '../ui/Button';

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  customerName?: string;
  status: string;
  technicianName?: string;
  technicianId?: string;
}

interface CalendarProps {
  events: CalendarEvent[];
  onDateChange?: (date: Date) => void;
  onViewChange?: (view: 'day' | 'week' | 'month') => void;
  onEventDrop?: (eventId: string, newStart: Date, newEnd: Date) => void;
}

const TECH_COLORS = [
  { bg: 'bg-indigo-100', border: 'border-indigo-500', text: 'text-indigo-800' },
  { bg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-800' },
  { bg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-800' },
  { bg: 'bg-rose-100', border: 'border-rose-500', text: 'text-rose-800' },
  { bg: 'bg-violet-100', border: 'border-violet-500', text: 'text-violet-800' },
  { bg: 'bg-cyan-100', border: 'border-cyan-500', text: 'text-cyan-800' },
];

function getTechColor(technicianId?: string) {
  if (!technicianId) return TECH_COLORS[0];
  let hash = 0;
  for (let i = 0; i < technicianId.length; i++) hash = technicianId.charCodeAt(i) + ((hash << 5) - hash);
  return TECH_COLORS[Math.abs(hash) % TECH_COLORS.length];
}

export function Calendar({ events, onDateChange, onViewChange, onEventDrop }: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const dragEventRef = useRef<CalendarEvent | null>(null);

  const handlePrev = () => {
    const newDate = new Date(currentDate);
    if (view === 'day') {
      newDate.setDate(newDate.getDate() - 1);
    } else if (view === 'week') {
      newDate.setDate(newDate.getDate() - 7);
    } else {
      newDate.setMonth(newDate.getMonth() - 1);
    }
    setCurrentDate(newDate);
    onDateChange?.(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(currentDate);
    if (view === 'day') {
      newDate.setDate(newDate.getDate() + 1);
    } else if (view === 'week') {
      newDate.setDate(newDate.getDate() + 7);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
    onDateChange?.(newDate);
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    onDateChange?.(today);
  };

  const getWeekDays = (date: Date) => {
    const days = [];
    const firstDay = new Date(date);
    firstDay.setDate(date.getDate() - date.getDay() + 1); // Monday
    for (let i = 0; i < 7; i++) {
      const day = new Date(firstDay);
      day.setDate(firstDay.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  const getEventStyle = (event: CalendarEvent) => {
    const startMinutes = event.start.getHours() * 60 + event.start.getMinutes();
    const endMinutes = event.end.getHours() * 60 + event.end.getMinutes();
    const durationMinutes = endMinutes - startMinutes;
    return {
      top: `${(startMinutes / 1440) * 100}%`,
      height: `${(durationMinutes / 1440) * 100}%`,
    };
  };

  const handleSlotDrop = (e: React.DragEvent, targetDate: Date, hour: number) => {
    e.preventDefault();
    const event = dragEventRef.current;
    if (!event || !onEventDrop) return;
    const duration = event.end.getTime() - event.start.getTime();
    const newStart = new Date(targetDate);
    newStart.setHours(hour, 0, 0, 0);
    const newEnd = new Date(newStart.getTime() + duration);
    onEventDrop(event.id, newStart, newEnd);
    dragEventRef.current = null;
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Calendar Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-slate-800">
            {currentDate.toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handlePrev}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleToday}>
              Today
            </Button>
            <Button variant="ghost" size="sm" onClick={handleNext}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(['day', 'week', 'month'] as const).map((v) => (
            <Button
              key={v}
              variant={view === v ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => {
                setView(v);
                onViewChange?.(v);
              }}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Calendar View */}
      <div className="p-6">
        {view === 'week' && (
          <div className="space-y-2">
            <div className="grid grid-cols-8 gap-2 text-sm font-semibold text-slate-500">
              <div className="w-16" />
              {getWeekDays(currentDate).map((day, i) => (
                <div key={i} className={`text-center py-2 ${isSameDay(day, new Date()) ? 'text-indigo-600' : ''}`}>
                  {formatDate(day)}
                </div>
              ))}
            </div>
            <div className="relative h-96 bg-slate-50 rounded-xl overflow-hidden">
              {/* Time slots */}
              {Array.from({ length: 24 }).map((_, hour) => (
                <div
                  key={hour}
                  className="absolute w-full border-b border-slate-200 flex items-start"
                  style={{ top: `${(hour / 24) * 100}%` }}
                >
                  <span className="absolute left-2 text-xs text-slate-400">{hour}:00</span>
                </div>
              ))}
              {/* Drop slots */}
              {getWeekDays(currentDate).map((day, dayIdx) =>
                Array.from({ length: 24 }).map((_, hour) => (
                  <div
                    key={`${dayIdx}-${hour}`}
                    className="absolute"
                    style={{
                      left: `${(dayIdx + 1) * (100 / 8)}%`,
                      width: `${100 / 8}%`,
                      top: `${(hour / 24) * 100}%`,
                      height: `${(1 / 24) * 100}%`,
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleSlotDrop(e, day, hour)}
                  />
                ))
              )}
              {/* Events */}
              {events.map((event) => {
                const eventDate = event.start;
                const weekDays = getWeekDays(currentDate);
                const eventDayIndex = weekDays.findIndex((d) => isSameDay(d, eventDate));
                if (eventDayIndex === -1) return null;
                const color = getTechColor(event.technicianId);
                return (
                  <div
                    key={event.id}
                    draggable
                    onDragStart={() => { dragEventRef.current = event; }}
                    className={`absolute rounded-lg px-3 py-2 text-sm shadow-sm border-l-4 overflow-hidden cursor-grab ${color.bg} ${color.border}`}
                    style={{
                      left: `${(eventDayIndex + 1) * (100 / 8)}%`,
                      width: `${100 / 8 - 2}%`,
                      ...getEventStyle(event),
                    }}
                  >
                    <div className={`font-semibold truncate ${color.text}`}>{event.title}</div>
                    <div className="text-xs text-slate-500">
                      {formatTime(event.start)} - {formatTime(event.end)}
                    </div>
                    {event.customerName && (
                      <div className="text-xs text-slate-600 truncate">{event.customerName}</div>
                    )}
                    {event.technicianName && (
                      <div className={`text-xs truncate ${color.text} opacity-75`}>{event.technicianName}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'day' && (
          <div className="relative h-96 bg-slate-50 rounded-xl overflow-hidden">
            {/* Time slots */}
            {Array.from({ length: 24 }).map((_, hour) => (
              <div
                key={hour}
                className="absolute w-full border-b border-slate-200 flex items-start"
                style={{ top: `${(hour / 24) * 100}%` }}
              >
                <span className="absolute left-4 text-xs text-slate-400">{hour}:00</span>
              </div>
            ))}
            {/* Events */}
            {/* Drop slots for day view */}
            {Array.from({ length: 24 }).map((_, hour) => (
              <div
                key={hour}
                className="absolute w-full"
                style={{ top: `${(hour / 24) * 100}%`, height: `${(1 / 24) * 100}%` }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleSlotDrop(e, currentDate, hour)}
              />
            ))}
            {events.map((event) => {
              if (!isSameDay(event.start, currentDate)) return null;
              const color = getTechColor(event.technicianId);
              return (
                <div
                  key={event.id}
                  draggable
                  onDragStart={() => { dragEventRef.current = event; }}
                  className={`absolute left-4 right-4 rounded-lg px-4 py-3 text-sm shadow-sm border-l-4 overflow-hidden cursor-grab ${color.bg} ${color.border}`}
                  style={getEventStyle(event)}
                >
                  <div className={`font-semibold ${color.text}`}>{event.title}</div>
                  <div className="text-xs text-slate-500">
                    {formatTime(event.start)} - {formatTime(event.end)}
                  </div>
                  {event.customerName && (
                    <div className="text-xs text-slate-600">{event.customerName}</div>
                  )}
                  {event.technicianName && (
                    <div className={`text-xs ${color.text} opacity-75`}>{event.technicianName}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {view === 'month' && (
          <div className="grid grid-cols-7 gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="text-center text-sm font-semibold text-slate-500 py-2">
                {day}
              </div>
            ))}
            {Array.from({ length: 35 }).map((_, i) => {
              const date = new Date(currentDate);
              const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
              const offset = firstDay.getDay();
              const day = i - offset + 1;
              const isCurrentMonth = day > 0 && day <= new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

              if (!isCurrentMonth) {
                return <div key={i} className="h-24" />;
              }

              const dayEvents = events.filter((e) => isSameDay(e.start, new Date(date.getFullYear(), date.getMonth(), day)));

              return (
                <div key={i} className="h-24 bg-slate-50 rounded-lg p-2">
                  <div className={`text-sm font-semibold ${isSameDay(date, new Date()) ? 'text-indigo-600' : 'text-slate-700'}`}>
                    {day}
                  </div>
                  <div className="mt-2 space-y-1">
                    {dayEvents.slice(0, 3).map((event) => {
                      const color = getTechColor(event.technicianId);
                      return (
                        <div key={event.id} className={`text-xs truncate px-2 py-1 rounded ${color.bg} ${color.text}`}>
                          {event.title}
                        </div>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-slate-500">+{dayEvents.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}