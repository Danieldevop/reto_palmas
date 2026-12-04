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
}> = ({ checked, onChange, disabled, labelOn = 'Activo', labelOff = 'Inactivo' }) => (
  <div className="flex items-center gap-2.5 shrink-0">
    <span className={`text-[13px] font-medium ${checked ? 'text-[#111317]' : 'text-[#646b77]'}`}>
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
          ? 'bg-[#111317] border-[#111317]'
          : 'bg-[#eceeef] border-[#cfd4dc]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full transition-transform ${
          checked ? 'translate-x-6 bg-white' : 'translate-x-1 bg-[#8b929e]'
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
  <div className="inline-flex rounded-lg border border-[#e4e6eb] bg-[#f4f5f8] p-0.5 shrink-0">
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            active
              ? 'bg-[#111317] text-white shadow-xs'
              : 'text-[#5c6370] hover:text-[#111317]'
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
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 border-b border-[#eceef2] last:border-b-0">
    <div className="min-w-0">
      <div className="text-[15px] font-semibold text-[#111317] flex items-center gap-2">{title}</div>
      {description && <div className="text-[13px] text-[#5c6370] mt-0.5 leading-relaxed">{description}</div>}
    </div>
    <div className="flex items-center gap-2 shrink-0">{children}</div>
  </div>
);
