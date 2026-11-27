'use client';

import React from 'react';
import { TimeOfDay } from '@/types/project';
import { Sun, Sunset, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimeSelectorProps {
  selectedTime: TimeOfDay;
  onSelectTime: (time: TimeOfDay) => void;
  bare?: boolean;
}

export const TimeSelector: React.FC<TimeSelectorProps> = ({
  selectedTime,
  onSelectTime,
  bare = false,
}) => {
  const options: { id: TimeOfDay; label: string; icon: React.ReactNode }[] = [
    {
      id: 'day',
      label: 'Day',
      icon: <Sun className="w-3.5 h-3.5" />,
    },
    {
      id: 'sunset',
      label: 'Sunset',
      icon: <Sunset className="w-3.5 h-3.5" />,
    },
    {
      id: 'night',
      label: 'Night',
      icon: <Moon className="w-3.5 h-3.5" />,
    },
  ];

  const buttons = options.map((option) => {
    const isSelected = selectedTime === option.id;
    return (
      <button
        key={option.id}
        onClick={() => onSelectTime(option.id)}
        className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all duration-200 cursor-pointer font-medium',
          isSelected
            ? 'bg-[#18191B] text-white font-medium shadow-sm scale-100'
            : 'text-stone-600 hover:text-stone-900 hover:bg-black/5'
        )}
      >
        <span className={cn(isSelected ? 'text-white' : 'text-[#9E7E52]')}>
          {option.icon}
        </span>
        <span>{option.label}</span>
      </button>
    );
  });

  if (bare) {
    return <div className="flex items-center gap-1">{buttons}</div>;
  }

  return (
    <div className="glass-panel rounded-full p-1.5 shadow-xl flex items-center gap-1 border border-black/10 select-none">
      {buttons}
    </div>
  );
};
