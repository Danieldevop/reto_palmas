import React, { useState } from 'react';
import { AlertTriangle, FileCode, RotateCcw } from 'lucide-react';
import type { LanguageCode, SettingsState } from '../types';
import { LANGUAGES, tr } from '../data/i18n';
import { parseSettingsIni, serializeSettingsIni } from '../store/settingsIni';
import { SegmentedControl, SettingRow, ToggleSwitch } from './ui/ControlsPrimitives';

interface GamePanelProps {
  language: LanguageCode;
  settings: SettingsState;
  onChange: (patch: Partial<SettingsState>) => void;
  onReplaceAll: (next: SettingsState) => void;
  onResetAll: () => void;
}

export const GamePanel: React.FC<GamePanelProps> = ({
  language,
  settings,
  onChange,
  onReplaceAll,
  onResetAll,
}) => {
  const [showIniEditor, setShowIniEditor] = useState(false);
  const [iniDraft, setIniDraft] = useState(() => serializeSettingsIni(settings));
  const [iniWarnings, setIniWarnings] = useState<{ line: number; text: string; reason: string }[]>([]);
  const [extraKeys, setExtraKeys] = useState<{ key: string; value: string }[]>([]);

  const handleOpenIni = () => {
    setIniDraft(serializeSettingsIni(settings));
    setIniWarnings([]);
    setShowIniEditor((v) => !v);
  };

  const handleApplyIni = () => {
    const parsed = parseSettingsIni(iniDraft, settings);
    onReplaceAll(parsed.state);
    setIniWarnings(parsed.warnings);
    setExtraKeys(parsed.extraKeys);
  };

  return (
    <div className="space-y-4">
      <section className="nfsu2-panel p-5 space-y-1">
        <h2 className="text-lg font-bold italic text-[#a6e22e] mb-2">{tr(language, 'game')}</h2>

        <SettingRow
          title="Language"
          description="Menus, start page, and game text."
        >
          <select
            value={settings.language}
            onChange={(e) => onChange({ language: e.target.value as LanguageCode })}
            className="nfsu2-control rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </SettingRow>

        <SettingRow
          title="Music in drag and drift races"
          description="Play EA Trax during drag and drift events instead of engine-only audio."
        >
          <ToggleSwitch checked={settings.race_music} onChange={(v) => onChange({ race_music: v })} />
        </SettingRow>

        <SettingRow
          title="Autosave"
          description="Automatically saves progress after races, purchases, and options."
        >
          <ToggleSwitch checked={settings.autosave} onChange={(v) => onChange({ autosave: v })} />
        </SettingRow>

        <SettingRow
          title="Sound"
          description="Master game audio and synthesized horns/whine."
        >
          <ToggleSwitch checked={settings.sound} onChange={(v) => onChange({ sound: v })} />
        </SettingRow>

        <SettingRow
          title="Startup movies"
          description="Skippable lets Enter/Space skip intros immediately."
        >
          <SegmentedControl
            value={settings.startup_movies}
            options={[
              { value: 'skippable', label: 'Skippable' },
              { value: 'original', label: 'Original' },
              { value: 'off', label: 'Off' },
            ]}
            onChange={(v) => onChange({ startup_movies: v as SettingsState['startup_movies'] })}
          />
        </SettingRow>
      </section>

      <section className="nfsu2-panel p-5 space-y-1">
        <h3 className="text-base font-bold italic text-[#a6e22e] mb-2">Display</h3>

        <SettingRow
          title="Full screen on Play"
          description="Opens the game view full screen when you press Play."
        >
          <ToggleSwitch checked={settings.fullscreen} onChange={(v) => onChange({ fullscreen: v })} />
        </SettingRow>

        <SettingRow
          title="Frame rate"
          description="Auto matches your display refresh rate (60 / 120 / 240 Hz)."
        >
          <select
            value={settings.fps_limit}
            onChange={(e) => onChange({ fps_limit: e.target.value as SettingsState['fps_limit'] })}
            className="nfsu2-control rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none"
          >
            <option value="auto">Auto</option>
            <option value="30">30 fps</option>
            <option value="60">60 fps</option>
            <option value="120">120 fps</option>
            <option value="240">240 fps</option>
          </select>
        </SettingRow>

        <SettingRow
          title="HUD layout"
          description="4:3 keeps the minimap and tach inside the center zone on phones."
        >
          <SegmentedControl
            value={settings.hud_layout}
            options={[
              { value: 'wide', label: 'Wide' },
              { value: '4:3', label: '4:3' },
            ]}
            onChange={(v) => onChange({ hud_layout: v as 'wide' | '4:3' })}
          />
        </SettingRow>

        <SettingRow
          title="3D proportions"
          description="Corrected makes wheels perfectly round instead of 10% stretched."
        >
          <SegmentedControl
            value={settings.proportions}
            options={[
              { value: 'corrected', label: 'Corrected' },
              { value: 'original', label: 'Original' },
            ]}
            onChange={(v) => onChange({ proportions: v as 'original' | 'corrected' })}
          />
        </SettingRow>

        <SettingRow
          title="Anti-aliasing (4x FSAA)"
          description="Smoother edges on cars, streetlights, and road markings."
        >
          <ToggleSwitch checked={settings.fsaa} onChange={(v) => onChange({ fsaa: v })} />
        </SettingRow>

        <SettingRow
          title="Exposure & White Level"
          description={`Exposure ${settings.exposure}% · White level ${settings.white_level}%`}
        >
          <div className="flex items-center gap-3 w-56">
            <input
              type="range"
              min={50}
              max={200}
              value={settings.exposure}
              onChange={(e) => onChange({ exposure: Number(e.target.value) })}
              className="w-full accent-[#a6e22e]"
              title="Exposure"
            />
            <input
              type="range"
              min={40}
              max={100}
              value={settings.white_level}
              onChange={(e) => onChange({ white_level: Number(e.target.value) })}
              className="w-full accent-[#a6e22e]"
              title="White level"
            />
          </div>
        </SettingRow>
      </section>

      {/* settings.ini editor & Reset */}
      <section className="nfsu2-panel p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={handleOpenIni} className="nfsu2-btn !h-9 !px-3.5 !text-xs">
            <FileCode className="w-3.5 h-3.5 text-[#a6e22e]" />
            {showIniEditor ? 'Hide settings.ini editor' : 'Edit settings.ini as text'}
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="nfsu2-btn !h-9 !px-3.5 !text-xs text-[#f05d5e]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset all settings
          </button>
        </div>

        {showIniEditor && (
          <div className="space-y-3 pt-2">
            <textarea
              value={iniDraft}
              onChange={(e) => setIniDraft(e.target.value)}
              rows={14}
              spellCheck={false}
              className="w-full rounded-lg border border-[#3d443b] bg-[#101210] p-3 text-xs font-mono text-[#d6dad3] outline-none focus:border-[#a6e22e]"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#9a9f97]">
                Same keys and sections as the native Mac &amp; WASM runtime.
              </span>
              <button
                type="button"
                onClick={handleApplyIni}
                className="nfsu2-btn !h-9 !px-4 !text-xs !border-[#a6e22e] text-[#a6e22e]"
              >
                Apply settings.ini
              </button>
            </div>

            {iniWarnings.length > 0 && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-1 text-xs">
                <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Ignored lines
                </div>
                {iniWarnings.map((w) => (
                  <div key={w.line} className="text-amber-200/90 font-mono text-[11px]">
                    Line {w.line} ({w.text}): {w.reason}
                  </div>
                ))}
              </div>
            )}

            {extraKeys.length > 0 && (
              <div className="rounded-lg border border-[#2c312b] bg-[#141714] p-3 text-xs">
                <div className="font-semibold text-[#ededeb] mb-1">Other settings in this file</div>
                <div className="font-mono text-[11px] text-[#9a9f97] space-y-0.5">
                  {extraKeys.map((k) => (
                    <div key={k.key}>{k.key} = {k.value}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
