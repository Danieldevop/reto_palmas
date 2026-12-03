import React from 'react';

export const KbdCap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="kbd-cap">{children}</kbd>
);

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  labelOn?: string;
  labelOff?: string;
}> = ({ checked, onChange, disabled, labelOn = 'On', labelOff = 'Off' }) => (
  <div className="flex items-center gap-2.5 shrink-0">
    <span className={`text-xs font-medium ${checked ? 'text-[#a6e22e]' : 'text-[#9a9f97]'}`}>
      {checked ? labelOn : labelOff}
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        checked
          ? 'bg-[#a6e22e]/20 border-[#a6e22e]'
          : 'bg-[#121412] border-[#3d443b]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full transition-transform ${
          checked ? 'translate-x-6 bg-[#a6e22e]' : 'translate-x-1 bg-[#6c736a]'
        }`}
      />
    </button>
  </div>
);

export const SegmentedControl: React.FC<{
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}> = ({ value, options, onChange }) => (
  <div className="inline-flex rounded-lg border border-[#2c312b] bg-[#121412] p-0.5 shrink-0">
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            active
              ? 'bg-[#a6e22e] text-[#0e100e]'
              : 'text-[#9a9f97] hover:text-[#ededeb]'
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const SettingRow: React.FC<{
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-b border-[#242823] last:border-b-0">
    <div className="min-w-0">
      <div className="text-sm font-semibold text-[#ededeb] flex items-center gap-2">{title}</div>
      {description && <div className="text-xs text-[#9a9f97] mt-0.5 leading-relaxed">{description}</div>}
    </div>
    <div className="flex items-center gap-2 shrink-0">{children}</div>
  </div>
);
