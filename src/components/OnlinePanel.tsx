import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { BlockedPlayer, LanguageCode, SettingsState } from '../types';
import { tr } from '../data/i18n';
import { synthAudio } from '../audio/synthAudio';
import { SegmentedControl, SettingRow, ToggleSwitch } from './ui/ControlsPrimitives';

interface OnlinePanelProps {
  language: LanguageCode;
  settings: SettingsState;
  blocked: BlockedPlayer[];
  onChange: (patch: Partial<SettingsState>) => void;
  onUnblock: (id: string) => void;
}

const FLAGS = [
  { code: 'NONE', label: 'Ninguna' },
  { code: 'CO', label: 'CO · Colombia' },
  { code: 'US', label: 'US · United States' },
  { code: 'GB', label: 'GB · United Kingdom' },
  { code: 'DE', label: 'DE · Germany' },
  { code: 'FR', label: 'FR · France' },
  { code: 'ES', label: 'ES · España' },
  { code: 'BR', label: 'BR · Brasil' },
  { code: 'PL', label: 'PL · Poland' },
  { code: 'TR', label: 'TR · Turkey' },
  { code: 'JP', label: 'JP · Japan' },
];

const WORLDS = [
  { name: 'Main world', count: 12 },
  { name: 'World 1', count: 3 },
  { name: 'World 2', count: 2 },
  { name: 'World 3', count: 1 },
  { name: 'World 4', count: 0, note: 'Sin colisiones fantasma' },
];

export const OnlinePanel: React.FC<OnlinePanelProps> = ({
  language,
  settings,
  blocked,
  onChange,
  onUnblock,
}) => {
  const [showMore, setShowMore] = useState(false);
  const [customWorld, setCustomWorld] = useState(
    WORLDS.some((w) => w.name === settings.roam_world) ? '' : settings.roam_world,
  );

  const isWorld4 = settings.roam_world === 'World 4';

  return (
    <section className="showroom-card p-6 space-y-2">
      <div className="mb-3">
        <h2 className="text-xl font-bold tracking-tight text-[#111317]">{tr(language, 'online')}</h2>
        <p className="text-[13px] text-[#5c6370] mt-0.5">
          En este servidor ahora: 18 conectados (12 en conducción libre, 6 en salas Online).
        </p>
      </div>

      <SettingRow
        title={tr(language, 'freeRoamTitle')}
        description={tr(language, 'freeRoamDesc')}
      >
        <ToggleSwitch checked={settings.roam} onChange={(v) => onChange({ roam: v })} />
      </SettingRow>

      <SettingRow
        title={tr(language, 'yourName')}
        description="Nombre que ven otros pilotos sobre tu vehículo en pista."
      >
        <input
          value={settings.roam_name}
          maxLength={15}
          placeholder="nombre"
          onChange={(e) => onChange({ roam_name: e.target.value })}
          className="showroom-input w-48 px-3 text-sm"
        />
      </SettingRow>

      <SettingRow
        title={tr(language, 'yourFlag')}
        description="Bandera mostrada junto a tu nombre en la sala."
      >
        <select
          value={settings.roam_flag}
          onChange={(e) => onChange({ roam_flag: e.target.value })}
          className="showroom-input w-48 px-3 text-[13px]"
        >
          {FLAGS.map((f) => (
            <option key={f.code} value={f.code}>{f.label}</option>
          ))}
        </select>
      </SettingRow>

      <SettingRow
        title={tr(language, 'licensePlate')}
        description="Hasta 8 caracteres visibles en la placa trasera de tu vehículo."
      >
        <div className="flex items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-md border border-[#cfd4dc] bg-[#eceeef] text-[#111317] font-mono font-bold text-[13px] tracking-widest select-none">
            {settings.license_plate || 'PALMAS2'}
          </div>
          <input
            value={settings.license_plate}
            maxLength={8}
            placeholder="PALMAS2"
            onChange={(e) =>
              onChange({
                license_plate: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8),
              })
            }
            className="showroom-input w-36 px-3 text-[13px] font-mono uppercase"
          />
        </div>
      </SettingRow>

      <SettingRow
        title="Bocina del vehículo"
        description="Suena al pulsar N en conducción libre y carreras."
      >
        <div className="flex items-center gap-2">
          <select
            value={settings.horn}
            onChange={(e) => onChange({ horn: e.target.value as SettingsState['horn'] })}
            className="showroom-input px-3 text-[13px]"
          >
            <option value="stock">Original</option>
            <option value="dixie">Dixie</option>
            <option value="old_car">Clásica</option>
            <option value="broken">Dañada</option>
            <option value="the_car_1977">The Car (1977)</option>
            <option value="sputtering">Intermitente</option>
          </select>
          <button
            type="button"
            onClick={() => synthAudio.playHorn(settings.horn, settings.sound)}
            className="showroom-btn !px-3.5 !text-[13px]"
            title="Probar bocina"
          >
            <Volume2 className="w-4 h-4 text-[#111317]" />
            Probar
          </button>
        </div>
      </SettingRow>

      <SettingRow
        title={tr(language, 'world')}
        description="Elige el mundo público o crea una sala privada."
      >
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={WORLDS.some((w) => w.name === settings.roam_world) ? settings.roam_world : 'custom'}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'custom') {
                onChange({ roam_world: customWorld || 'Meetup-1' });
              } else {
                onChange({ roam_world: v });
              }
            }}
            className="showroom-input px-3 text-[13px]"
          >
            {WORLDS.map((w) => (
              <option key={w.name} value={w.name}>
                {w.name} ({w.count}) {w.note ? `· ${w.note}` : ''}
              </option>
            ))}
            <option value="custom">Sala privada...</option>
          </select>
          {!WORLDS.some((w) => w.name === settings.roam_world) && (
            <input
              value={settings.roam_world}
              maxLength={20}
              onChange={(e) => {
                setCustomWorld(e.target.value);
                onChange({ roam_world: e.target.value });
              }}
              placeholder="Nombre de sala"
              className="showroom-input w-36 px-3 text-[13px]"
            />
          )}
        </div>
      </SettingRow>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="text-[13px] font-semibold text-[#111317] hover:underline cursor-pointer"
        >
          {showMore ? 'Ocultar ajustes avanzados Online' : 'Más opciones Online (modo fantasma, límite de autos, chat rápido)'}
        </button>
      </div>

      {showMore && (
        <div className="pt-2 space-y-1 border-t border-[#e4e6eb]">
          <SettingRow
            title={tr(language, 'ghostMode')}
            description={
              isWorld4
                ? 'World 4 mantiene las colisiones activas para todos.'
                : 'Desactivado colisiona con jugadores. Jugadores traspasa rivales. Todo traspasa también el tráfico.'
            }
          >
            <SegmentedControl
              value={isWorld4 ? 'off' : settings.ghost_mode}
              options={[
                { value: 'off', label: 'Off' },
                { value: 'players', label: 'Jugadores' },
                { value: 'everything', label: 'Todo' },
              ]}
              onChange={(v) => {
                if (!isWorld4) onChange({ ghost_mode: v as SettingsState['ghost_mode'] });
              }}
            />
          </SettingRow>

          <SettingRow
            title="Autos de jugadores visibles"
            description="Auto muestra hasta 32 vehículos y escala según rendimiento."
          >
            <select
              value={settings.roam_cars}
              onChange={(e) => onChange({ roam_cars: e.target.value as SettingsState['roam_cars'] })}
              className="showroom-input px-3 text-[13px]"
            >
              <option value="auto">Auto (32+)</option>
              <option value="16">16</option>
              <option value="24">24</option>
              <option value="32">32</option>
              <option value="48">48</option>
              <option value="64">64</option>
            </select>
          </SettingRow>

          <SettingRow
            title="Chat rápido"
            description="Pulsa 1-4 en pista para enviar mensajes rápidos."
          >
            <ToggleSwitch checked={settings.quick_chat} onChange={(v) => onChange({ quick_chat: v })} />
          </SettingRow>

          <SettingRow
            title="Modo Online clásico"
            description="Habilita carreras clasificatorias y lobbies."
          >
            <ToggleSwitch checked={settings.online_mode} onChange={(v) => onChange({ online_mode: v })} />
          </SettingRow>

          {blocked.length > 0 && (
            <div className="pt-3">
              <div className="text-[13px] font-semibold text-[#111317] mb-2">Jugadores bloqueados</div>
              <div className="flex flex-wrap gap-2">
                {blocked.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#f4f5f8] border border-[#e4e6eb] text-[13px]"
                  >
                    {b.name}
                    <button
                      type="button"
                      onClick={() => onUnblock(b.id)}
                      className="text-[#111317] font-semibold hover:underline cursor-pointer"
                    >
                      Desbloquear
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
