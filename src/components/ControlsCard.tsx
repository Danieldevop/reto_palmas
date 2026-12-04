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
  { label: 'Acelerar, frenar y reversa', keys: ['↑', '↓'] },
  { label: 'Girar dirección (o W A S D)', keys: ['←', '→'] },
  { label: 'Nitro (NOS)', keys: ['Alt'] },
  { label: 'Freno de mano / Derrape', keys: ['Space'] },
  { label: 'Cambiar cámara / Mirar atrás', keys: ['C', 'B'] },
  { label: 'Speedbreaker (cámara lenta)', keys: ['Q'] },
  { label: 'Reubicar vehículo en vía', keys: ['R'] },
  { label: 'Luces / Altas', keys: ['G'] },
  { label: 'Modo Drift libre', keys: ['X'] },
  { label: 'Abrir capó y puertas (detenido)', keys: ['O'] },
  { label: 'Bocina / Chat rápido', keys: ['N', '1–4'] },
  { label: 'Modo foto / Captura PNG', keys: ['F12'] },
  { label: 'Pausa / FPS / Ocultar HUD', keys: ['F9', 'F8', 'F10'] },
];

const SITE_BIND_LABELS: { key: keyof Omit<SiteKeybindings, 'free_look'>; label: string }[] = [
  { key: 'drift_mode', label: 'Modo Drift' },
  { key: 'showoff', label: 'Capó y puertas' },
  { key: 'horn', label: 'Bocina' },
  { key: 'headlights', label: 'Luces' },
  { key: 'messages', label: 'Mensajes' },
  { key: 'friends', label: 'Amigos' },
  { key: 'photo_mode', label: 'Modo foto' },
  { key: 'hud_hide', label: 'Ocultar HUD' },
  { key: 'page_menu', label: 'Menú de pausa' },
  { key: 'next_song', label: 'Siguiente canción' },
  { key: 'fps_counter', label: 'Contador FPS' },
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
    <section className="showroom-card p-6">
      <h2 className="text-xl font-bold tracking-tight text-[#111317] mb-3">
        {tr(language, 'controls')}
      </h2>

      <div className="flex items-center gap-6 border-b border-[#e4e6eb] mb-4">
        {(['keyboard', 'controller', 'site'] as ControlsSubTab[]).map((tab) => {
          const active = subTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setSubTab(tab)}
              className={`pb-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                active
                  ? 'text-[#111317] border-[#111317]'
                  : 'text-[#646b77] border-transparent hover:text-[#111317]'
              }`}
            >
              {tr(language, tab)}
            </button>
          );
        })}
      </div>

      {subTab === 'keyboard' && (
        <div className="divide-y divide-[#eceef2]">
          {KEYBOARD_ROWS.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="font-medium text-[#111317]">{row.label}</span>
              <span className="flex items-center gap-1.5 shrink-0">
                {row.keys.map((k) => (
                  <KbdCap key={k}>{k}</KbdCap>
                ))}
              </span>
            </div>
          ))}
        </div>
      )}

      {subTab === 'controller' && (
        <div className="space-y-4 text-sm">
          <div className="showroom-subcard p-3.5 flex items-start gap-3">
            <Gamepad2 className="w-5 h-5 text-[#111317] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#111317]">
                {padNames.length > 0 ? `${padNames.length} control conectado` : 'Sin mando detectado aún'}
              </div>
              <div className="text-[13px] text-[#5c6370] mt-0.5">
                {padNames.length > 0
                  ? padNames[0]
                  : 'Pulsa cualquier botón en un mando Xbox, PlayStation o volante para activarlo.'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-[#111317] font-medium">Vibración (Rumble)</span>
            <ToggleSwitch checked={settings.rumble} onChange={(v) => onChange({ rumble: v })} />
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-[#111317] font-medium">Iconos de botones</span>
            <SegmentedControl
              value={settings.button_labels}
              options={[
                { value: 'xbox', label: 'Xbox' },
                { value: 'playstation', label: 'PS' },
              ]}
              onChange={(v) => onChange({ button_labels: v as 'xbox' | 'playstation' })}
            />
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-[#111317] font-medium">Modo de mando</span>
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

          <div className="space-y-1.5">
            <div className="flex justify-between text-[13px] text-[#5c6370]">
              <span>Zona muerta del stick</span>
              <span className="text-[#111317] font-mono font-semibold">{settings.deadzone}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              value={settings.deadzone}
              onChange={(e) => onChange({ deadzone: Number(e.target.value) })}
              className="w-full accent-[#111317]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[13px] text-[#5c6370]">
              <span>Sensibilidad de gatillos</span>
              <span className="text-[#111317] font-mono font-semibold">{settings.trigger_full}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={100}
              value={settings.trigger_full}
              onChange={(e) => onChange({ trigger_full: Number(e.target.value) })}
              className="w-full accent-[#111317]"
            />
          </div>
        </div>
      )}

      {subTab === 'site' && (
        <div className="space-y-3 text-sm">
          <p className="text-[13px] text-[#5c6370]">
            Haz clic en una tecla para reasignarla. Pulsa <KbdCap>Esc</KbdCap> para cancelar.
          </p>
          <div className="divide-y divide-[#eceef2]">
            {SITE_BIND_LABELS.map((item) => {
              const isWaiting = capturingKey === item.key;
              return (
                <div key={item.key} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-[#111317]">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => setCapturingKey(item.key)}
                    className={`px-3 py-1 rounded-md border text-[13px] font-mono cursor-pointer transition-colors ${
                      isWaiting
                        ? 'border-[#111317] bg-[#111317] text-white'
                        : 'border-[#cfd4dc] bg-[#f8f9fb] text-[#111317] hover:border-[#111317]'
                    }`}
                  >
                    {isWaiting ? 'Pulsa tecla...' : settings.siteKeys[item.key]}
                  </button>
                </div>
              );
            })}
            <div className="flex items-center justify-between py-2.5">
              <span className="font-medium text-[#111317]">Cámara libre con stick derecho</span>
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
                className="showroom-btn !h-8 !px-3 !text-[13px]"
              >
                {settings.siteKeys.free_look === 'auto' ? 'Auto' : 'Off'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChange({ siteKeys: { ...DEFAULT_SETTINGS.siteKeys } })}
            className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5c6370] hover:text-[#111317] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restablecer teclas
          </button>
        </div>
      )}
    </section>
  );
};
