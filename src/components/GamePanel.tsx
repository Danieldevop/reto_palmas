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
    <div className="space-y-5">
      <section className="showroom-card p-6 space-y-1">
        <h2 className="text-xl font-bold tracking-tight text-[#111317] mb-3">{tr(language, 'game')}</h2>

        <SettingRow
          title="Idioma"
          description="Menús, showroom y textos dentro del juego."
        >
          <select
            value={settings.language}
            onChange={(e) => onChange({ language: e.target.value as LanguageCode })}
            className="showroom-input px-3 text-[13px]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </SettingRow>

        <SettingRow
          title="Música en eventos drag y drift"
          description="Reproduce música durante carreras técnicas."
        >
          <ToggleSwitch checked={settings.race_music} onChange={(v) => onChange({ race_music: v })} />
        </SettingRow>

        <SettingRow
          title="Autoguardado"
          description="Guarda automáticamente tu progreso tras cada sesión."
        >
          <ToggleSwitch checked={settings.autosave} onChange={(v) => onChange({ autosave: v })} />
        </SettingRow>

        <SettingRow
          title="Audio del motor y efectos"
          description="Sonido principal, transmisión y bocinas."
        >
          <ToggleSwitch checked={settings.sound} onChange={(v) => onChange({ sound: v })} />
        </SettingRow>

        <SettingRow
          title="Secuencias de inicio"
          description="Permite omitir intros pulsando Enter o Espacio."
        >
          <SegmentedControl
            value={settings.startup_movies}
            options={[
              { value: 'skippable', label: 'Saltables' },
              { value: 'original', label: 'Original' },
              { value: 'off', label: 'Off' },
            ]}
            onChange={(v) => onChange({ startup_movies: v as SettingsState['startup_movies'] })}
          />
        </SettingRow>
      </section>

      <section className="showroom-card p-6 space-y-1">
        <h3 className="text-lg font-bold tracking-tight text-[#111317] mb-3">Pantalla y Gráficos</h3>

        <SettingRow
          title="Pantalla completa al correr"
          description="Abre la pista en pantalla completa automáticamente."
        >
          <ToggleSwitch checked={settings.fullscreen} onChange={(v) => onChange({ fullscreen: v })} />
        </SettingRow>

        <SettingRow
          title="Límite de fotogramas"
          description="Auto se sincroniza con la tasa de refresco de tu monitor."
        >
          <select
            value={settings.fps_limit}
            onChange={(e) => onChange({ fps_limit: e.target.value as SettingsState['fps_limit'] })}
            className="showroom-input px-3 text-[13px]"
          >
            <option value="auto">Auto</option>
            <option value="30">30 fps</option>
            <option value="60">60 fps</option>
            <option value="120">120 fps</option>
            <option value="240">240 fps</option>
          </select>
        </SettingRow>

        <SettingRow
          title="Disposición del HUD"
          description="4:3 centra el minimapa y el tacómetro en pantallas estrechas."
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
          title="Proporciones 3D"
          description="Corregido mantiene las ruedas y llantas perfectamente redondas."
        >
          <SegmentedControl
            value={settings.proportions}
            options={[
              { value: 'corrected', label: 'Corregido' },
              { value: 'original', label: 'Original' },
            ]}
            onChange={(v) => onChange({ proportions: v as 'original' | 'corrected' })}
          />
        </SettingRow>

        <SettingRow
          title="Suavizado de bordes (4x FSAA)"
          description="Suaviza siluetas del auto, postes y señalización en pista."
        >
          <ToggleSwitch checked={settings.fsaa} onChange={(v) => onChange({ fsaa: v })} />
        </SettingRow>

        <SettingRow
          title="Exposición y nivel de blancos"
          description={`Exposición ${settings.exposure}% · Blancos ${settings.white_level}%`}
        >
          <div className="flex items-center gap-3 w-56">
            <input
              type="range"
              min={50}
              max={200}
              value={settings.exposure}
              onChange={(e) => onChange({ exposure: Number(e.target.value) })}
              className="w-full accent-[#111317]"
              title="Exposición"
            />
            <input
              type="range"
              min={40}
              max={100}
              value={settings.white_level}
              onChange={(e) => onChange({ white_level: Number(e.target.value) })}
              className="w-full accent-[#111317]"
              title="Nivel de blancos"
            />
          </div>
        </SettingRow>
      </section>

      {/* settings.ini editor & Reset */}
      <section className="showroom-card p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={handleOpenIni} className="showroom-btn !h-9 !px-3.5 !text-[13px]">
            <FileCode className="w-4 h-4 text-[#111317]" />
            {showIniEditor ? 'Ocultar editor settings.ini' : 'Editar settings.ini como texto'}
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="showroom-btn !h-9 !px-3.5 !text-[13px] !text-red-600 hover:!border-red-600"
          >
            <RotateCcw className="w-4 h-4" />
            Restablecer todo
          </button>
        </div>

        {showIniEditor && (
          <div className="space-y-3 pt-2">
            <textarea
              value={iniDraft}
              onChange={(e) => setIniDraft(e.target.value)}
              rows={14}
              spellCheck={false}
              className="w-full rounded-xl border border-[#cfd4dc] bg-[#f8f9fb] p-3.5 text-[13px] font-mono text-[#111317] outline-none focus:border-[#111317]"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] text-[#5c6370]">
                Claves compatibles con el formato original de configuración.
              </span>
              <button
                type="button"
                onClick={handleApplyIni}
                className="showroom-btn-primary !h-9 !px-4 !text-[13px]"
              >
                Aplicar settings.ini
              </button>
            </div>

            {iniWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-1 text-[13px]">
                <div className="font-semibold text-amber-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Líneas ignoradas
                </div>
                {iniWarnings.map((w) => (
                  <div key={w.line} className="text-amber-700 font-mono text-xs">
                    Línea {w.line} ({w.text}): {w.reason}
                  </div>
                ))}
              </div>
            )}

            {extraKeys.length > 0 && (
              <div className="showroom-subcard p-3.5 text-[13px]">
                <div className="font-semibold text-[#111317] mb-1">Otros parámetros detectados</div>
                <div className="font-mono text-xs text-[#5c6370] space-y-0.5">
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
