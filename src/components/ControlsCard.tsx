import React, { useEffect, useState } from 'react';
import { Gamepad2, RotateCcw } from 'lucide-react';
import type { ControlsSubTab, LanguageCode, SettingsState, SiteKeybindings } from '../types';
import { DEFAULT_SETTINGS } from '../store/settingsIni';
import { tr } from '../data/i18n';
import { KbdCap, SegmentedControl, ToggleSwitch } from './ui/ControlsPrimitives';

interface ControlsCardProps {
  settings: SettingsState;
  language: LanguageCode;
  onChange: (patch: Partial<SettingsState>) => void;
}

const KEYBOARD_ROWS: { label: string; keys: string[] }[] = [
  { label: 'Throttle, brake and reverse', keys: ['↑', '↓'] },
  { label: 'Steer (or W A S D)', keys: ['←', '→'] },
  { label: 'Nitrous', keys: ['Alt'] },
  { label: 'Handbrake', keys: ['Space'] },
  { label: 'Shift up, shift down (manual)', keys: ['Shift', 'Ctrl'] },
  { label: 'Change camera, look back', keys: ['C', 'B'] },
  { label: 'Respawn', keys: ['R'] },
  { label: 'Hydraulics (hold, then the arrows)', keys: ['H', 'J'] },
  { label: 'Headlights / High beam', keys: ['G'] },
  { label: 'Drift mode (free roam)', keys: ['X'] },
  { label: 'Hood, trunk and doors (parked)', keys: ['O'] },
  { label: 'Horn / Quick chat', keys: ['N', '1–4'] },
  { label: 'Photo mode / Screenshot', keys: ['F12'] },
  { label: 'Page menu / FPS / Hide HUD', keys: ['F9', 'F8', 'F10'] },
];

const SITE_BIND_LABELS: { key: keyof Omit<SiteKeybindings, 'free_look'>; label: string }[] = [
  { key: 'drift_mode', label: 'Drift mode' },
  { key: 'showoff', label: 'Hood, trunk and doors' },
  { key: 'horn', label: 'Horn' },
  { key: 'headlights', label: 'Headlights' },
  { key: 'messages', label: 'Messages' },
  { key: 'friends', label: 'Friends' },
  { key: 'photo_mode', label: 'Photo mode' },
  { key: 'hud_hide', label: 'Hide HUD' },
  { key: 'page_menu', label: 'Page menu' },
  { key: 'next_song', label: 'Next song' },
  { key: 'fps_counter', label: 'Frame-rate counter' },
];

export const ControlsCard: React.FC<ControlsCardProps> = ({ settings, language, onChange }) => {
  const [subTab, setSubTab] = useState<ControlsSubTab>('keyboard');
  const [capturingKey, setCapturingKey] = useState<keyof Omit<SiteKeybindings, 'free_look'> | null>(null);
  const [padNames, setPadNames] = useState<string[]>([]);

  useEffect(() => {
    const pollPads = () => {
      if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
      const pads = Array.from(navigator.getGamepads()).filter((p): p is Gamepad => Boolean(p));
      setPadNames(pads.map((p) => p.id));
    };
    pollPads();
    window.addEventListener('gamepadconnected', pollPads);
    window.addEventListener('gamepaddisconnected', pollPads);
    return () => {
      window.removeEventListener('gamepadconnected', pollPads);
      window.removeEventListener('gamepaddisconnected', pollPads);
    };
  }, []);

  useEffect(() => {
    if (!capturingKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setCapturingKey(null);
        return;
      }
      const normalized = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
      onChange({
        siteKeys: {
          ...settings.siteKeys,
          [capturingKey]: normalized,
        },
      });
      setCapturingKey(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturingKey, onChange, settings.siteKeys]);

  return (
    <section className="nfsu2-panel p-5">
      <h2 className="text-lg font-bold italic text-[#a6e22e] tracking-tight mb-3">
        {tr(language, 'controls')}
      </h2>

      <div className="flex items-center gap-5 border-b border-[#2c312b] mb-4">
        {(['keyboard', 'controller', 'site'] as ControlsSubTab[]).map((tab) => {
          const active = subTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setSubTab(tab)}
              className={`pb-2 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                active
                  ? 'text-[#a6e22e] border-[#a6e22e]'
                  : 'text-[#9a9f97] border-transparent hover:text-[#ededeb]'
              }`}
            >
              {tr(language, tab)}
            </button>
          );
        })}
      </div>

      {subTab === 'keyboard' && (
        <div className="divide-y divide-[#232722]">
          {KEYBOARD_ROWS.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 py-2 text-xs">
              <span className="text-[#d6dad3]">{row.label}</span>
              <span className="flex items-center gap-1 shrink-0">
                {row.keys.map((k) => (
                  <KbdCap key={k}>{k}</KbdCap>
                ))}
              </span>
            </div>
          ))}
        </div>
      )}

      {subTab === 'controller' && (
        <div className="space-y-3.5 text-xs">
          <div className="rounded-lg bg-[#121412] border border-[#2c312b] p-3 flex items-start gap-2.5">
            <Gamepad2 className="w-4 h-4 text-[#a6e22e] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#ededeb]">
                {padNames.length > 0 ? `${padNames.length} controller connected` : 'No controller detected yet'}
              </div>
              <div className="text-[#9a9f97] mt-0.5">
                {padNames.length > 0
                  ? padNames[0]
                  : 'Press any button on an Xbox, PlayStation, Steam Deck, or wheel controller to wake browser input.'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#d6dad3] font-medium">Rumble</span>
            <ToggleSwitch checked={settings.rumble} onChange={(v) => onChange({ rumble: v })} />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#d6dad3] font-medium">Button labels</span>
            <SegmentedControl
              value={settings.button_labels}
              options={[
                { value: 'xbox', label: 'Xbox' },
                { value: 'playstation', label: 'PS' },
              ]}
              onChange={(v) => onChange({ button_labels: v as 'xbox' | 'playstation' })}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#d6dad3] font-medium">Controller mode</span>
            <SegmentedControl
              value={settings.controller_mode}
              options={[
                { value: 'on', label: 'On' },
                { value: 'hotplug', label: 'Hotplug' },
                { value: 'off', label: 'Off' },
              ]}
              onChange={(v) => onChange({ controller_mode: v as SettingsState['controller_mode'] })}
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[#9a9f97]">
              <span>Stick dead zone</span>
              <span className="text-[#ededeb] font-mono">{settings.deadzone}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              value={settings.deadzone}
              onChange={(e) => onChange({ deadzone: Number(e.target.value) })}
              className="w-full accent-[#a6e22e]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[#9a9f97]">
              <span>Trigger full press</span>
              <span className="text-[#ededeb] font-mono">{settings.trigger_full}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={100}
              value={settings.trigger_full}
              onChange={(e) => onChange({ trigger_full: Number(e.target.value) })}
              className="w-full accent-[#a6e22e]"
            />
          </div>
        </div>
      )}

      {subTab === 'site' && (
        <div className="space-y-2 text-xs">
          <p className="text-[#9a9f97] mb-2">
            Click a key to rebind. Press <KbdCap>Esc</KbdCap> to cancel.
          </p>
          <div className="divide-y divide-[#232722]">
            {SITE_BIND_LABELS.map((item) => {
              const isWaiting = capturingKey === item.key;
              return (
                <div key={item.key} className="flex items-center justify-between py-2">
                  <span className="text-[#d6dad3]">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => setCapturingKey(item.key)}
                    className={`px-2.5 py-1 rounded border text-xs font-mono cursor-pointer transition-colors ${
                      isWaiting
                        ? 'border-[#a6e22e] bg-[#a6e22e]/15 text-[#a6e22e]'
                        : 'border-[#3d443b] bg-[#141613] text-[#ededeb] hover:border-[#626c5f]'
                    }`}
                  >
                    {isWaiting ? 'Press key...' : settings.siteKeys[item.key]}
                  </button>
                </div>
              );
            })}
            <div className="flex items-center justify-between py-2">
              <span className="text-[#d6dad3]">Right-stick free look</span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    siteKeys: {
                      ...settings.siteKeys,
                      free_look: settings.siteKeys.free_look === 'auto' ? 'off' : 'auto',
                    },
                  })
                }
                className="px-2.5 py-1 rounded border border-[#3d443b] bg-[#141613] text-[#ededeb] hover:border-[#626c5f] cursor-pointer font-semibold"
              >
                {settings.siteKeys.free_look === 'auto' ? 'Auto' : 'Off'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChange({ siteKeys: { ...DEFAULT_SETTINGS.siteKeys } })}
            className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#9a9f97] hover:text-[#a6e22e] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset site keys
          </button>
        </div>
      )}
    </section>
  );
};
