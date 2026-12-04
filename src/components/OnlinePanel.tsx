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
  { code: 'NONE', label: 'None' },
  { code: 'CO', label: 'CO · Colombia' },
  { code: 'US', label: 'US · United States' },
  { code: 'GB', label: 'GB · United Kingdom' },
  { code: 'DE', label: 'DE · Germany' },
  { code: 'FR', label: 'FR · France' },
  { code: 'ES', label: 'ES · Spain' },
  { code: 'BR', label: 'BR · Brazil' },
  { code: 'PL', label: 'PL · Poland' },
  { code: 'TR', label: 'TR · Turkey' },
  { code: 'JP', label: 'JP · Japan' },
  { code: 'RU', label: 'RU · Russia' },
  { code: 'UA', label: 'UA · Ukraine' },
  { code: 'CZ', label: 'CZ · Czechia' },
  { code: 'SK', label: 'SK · Slovakia' },
  { code: 'GR', label: 'GR · Greece' },
];

const WORLDS = [
  { name: 'Main world', count: 12 },
  { name: 'World 1', count: 3 },
  { name: 'World 2', count: 2 },
  { name: 'World 3', count: 1 },
  { name: 'World 4', count: 0, note: 'Ghost mode stays Off' },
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
    <section className="nfsu2-panel p-5 space-y-2">
      <div className="mb-2">
        <h2 className="text-lg font-bold italic text-[#a6e22e]">{tr(language, 'online')}</h2>
        <p className="text-xs text-[#9a9f97] mt-0.5">
          On this server now: 18 playing (12 in free roam, 6 in Online lobbies).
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
        description="What other players see over your car in free roam and in Online races."
      >
        <input
          value={settings.roam_name}
          maxLength={15}
          placeholder="profile name"
          onChange={(e) => onChange({ roam_name: e.target.value })}
          className="nfsu2-control w-44 rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-sm text-[#ededeb] outline-none focus:border-[#a6e22e]"
        />
      </SettingRow>

      <SettingRow
        title={tr(language, 'yourFlag')}
        description="Shown beside your name in free roam and the Online lobby."
      >
        <select
          value={settings.roam_flag}
          onChange={(e) => onChange({ roam_flag: e.target.value })}
          className="nfsu2-control w-48 rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
        >
          {FLAGS.map((f) => (
            <option key={f.code} value={f.code}>{f.label}</option>
          ))}
        </select>
      </SettingRow>

      <SettingRow
        title={tr(language, 'licensePlate')}
        description="Up to 8 letters and digits drawn on your rear bumper for everyone in free roam."
      >
        <div className="flex items-center gap-2.5">
          <div className="px-2.5 py-1 rounded border border-[#d4d4d0] bg-[#ecece6] text-[#111311] font-mono font-black text-xs tracking-widest shadow-inner select-none">
            {settings.license_plate || 'BAYVIEW'}
          </div>
          <input
            value={settings.license_plate}
            maxLength={8}
            placeholder="NFSRVD2"
            onChange={(e) =>
              onChange({
                license_plate: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8),
              })
            }
            className="nfsu2-control w-32 rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs font-mono uppercase text-[#ededeb] outline-none focus:border-[#a6e22e]"
          />
        </div>
      </SettingRow>

      <SettingRow
        title="Your horn"
        description="Sounded with N (or left-stick click in free roam and races)."
      >
        <div className="flex items-center gap-2">
          <select
            value={settings.horn}
            onChange={(e) => onChange({ horn: e.target.value as SettingsState['horn'] })}
            className="nfsu2-control rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
          >
            <option value="stock">Stock horn</option>
            <option value="dixie">Dixie</option>
            <option value="old_car">Old car</option>
            <option value="broken">Broken horn</option>
            <option value="the_car_1977">The Car (1977)</option>
            <option value="sputtering">Sputtering</option>
          </select>
          <button
            type="button"
            onClick={() => synthAudio.playHorn(settings.horn, settings.sound)}
            className="nfsu2-btn !px-3 !text-xs"
            title="Test horn sound"
          >
            <Volume2 className="w-4 h-4 text-[#a6e22e]" />
            Test
          </button>
        </div>
      </SettingRow>

      <SettingRow
        title={tr(language, 'world')}
        description="Pick Main world to meet everyone, World 1-4, or a private room name."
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
            className="nfsu2-control rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
          >
            {WORLDS.map((w) => (
              <option key={w.name} value={w.name}>
                {w.name} ({w.count}) {w.note ? `· ${w.note}` : ''}
              </option>
            ))}
            <option value="custom">Custom room...</option>
          </select>
          {!WORLDS.some((w) => w.name === settings.roam_world) && (
            <input
              value={settings.roam_world}
              maxLength={20}
              onChange={(e) => {
                setCustomWorld(e.target.value);
                onChange({ roam_world: e.target.value });
              }}
              placeholder="Room name"
              className="nfsu2-control w-32 rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
            />
          )}
        </div>
      </SettingRow>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="text-xs font-semibold text-[#a6e22e] hover:underline cursor-pointer"
        >
          {showMore ? 'Hide more Online settings' : 'More Online settings (Ghost mode, car limit, quick chat)'}
        </button>
      </div>

      {showMore && (
        <div className="pt-2 space-y-1 border-t border-[#242823]">
          <SettingRow
            title={tr(language, 'ghostMode')}
            description={
              isWorld4
                ? 'World 4 keeps Ghost mode Off for everyone.'
                : 'Off collides with players. Players passes through other racers. Everything passes through traffic too.'
            }
          >
            <SegmentedControl
              value={isWorld4 ? 'off' : settings.ghost_mode}
              options={[
                { value: 'off', label: 'Off' },
                { value: 'players', label: 'Players' },
                { value: 'everything', label: 'Everything' },
              ]}
              onChange={(v) => {
                if (!isWorld4) onChange({ ghost_mode: v as SettingsState['ghost_mode'] });
              }}
            />
          </SettingRow>

          <SettingRow
            title="Players' cars shown"
            description="Auto shows 32 on computers and scales up to 64 when GPU headroom allows."
          >
            <select
              value={settings.roam_cars}
              onChange={(e) => onChange({ roam_cars: e.target.value as SettingsState['roam_cars'] })}
              className="nfsu2-control rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none"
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
            title="Quick chat"
            description="Press 1-4 then 1-4 in free roam and races to send quick phrases."
          >
            <ToggleSwitch checked={settings.quick_chat} onChange={(v) => onChange({ quick_chat: v })} />
          </SettingRow>

          <SettingRow
            title="Game's Online mode"
            description="Enables EA Online lobby, ranked sprints, and circuits."
          >
            <ToggleSwitch checked={settings.online_mode} onChange={(v) => onChange({ online_mode: v })} />
          </SettingRow>

          {blocked.length > 0 && (
            <div className="pt-3">
              <div className="text-xs font-semibold text-[#ededeb] mb-2">Blocked players</div>
              <div className="flex flex-wrap gap-2">
                {blocked.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#141714] border border-[#2c312b] text-xs"
                  >
                    {b.name}
                    <button
                      type="button"
                      onClick={() => onUnblock(b.id)}
                      className="text-[#a6e22e] hover:underline cursor-pointer"
                    >
                      Unblock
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
