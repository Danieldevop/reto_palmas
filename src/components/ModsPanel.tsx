import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Info } from 'lucide-react';
import type { Profile, SettingsState, StanceSetup } from '../types';
import { MOD_ENTRIES, OUR_CHANGES_GROUPS } from '../data/mods';
import { SegmentedControl, SettingRow, ToggleSwitch } from './ui/ControlsPrimitives';

interface ModsPanelProps {
  settings: SettingsState;
  activeProfile: Profile | undefined;
  onChange: (patch: Partial<SettingsState>) => void;
  onUpdateStance: (stance: StanceSetup) => void;
}

export const ModsPanel: React.FC<ModsPanelProps> = ({
  settings,
  activeProfile,
  onChange,
  onUpdateStance,
}) => {
  const [openInfo, setOpenInfo] = useState<Record<string, boolean>>({});
  const [openChanges, setOpenChanges] = useState<Record<string, boolean>>({});

  const renderGroup = (group: 'screen' | 'others' | 'rules', heading: string) => {
    const items = MOD_ENTRIES.filter((m) => m.group === group);
    return (
      <section className="showroom-card p-6 space-y-1">
        <h3 className="text-lg font-bold tracking-tight text-[#111317] mb-2">{heading}</h3>
        {items.map((mod) => {
          const isOpen = Boolean(openInfo[mod.id]);
          const key = mod.settingKey;
          return (
            <div key={mod.id} className="border-b border-[#eceef2] last:border-b-0">
              <SettingRow
                title={
                  <>
                    <span>{mod.title}</span>
                    <button
                      type="button"
                      onClick={() => setOpenInfo((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))}
                      className={`p-1 rounded-full transition-colors cursor-pointer ${
                        isOpen ? 'text-white bg-[#111317]' : 'text-[#646b77] hover:text-[#111317]'
                      }`}
                      title="Detalles del mod"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </>
                }
                description={
                  <span>
                    <span className="text-[#111317] font-medium">{mod.authors}</span> · {mod.summary}
                  </span>
                }
              >
                {key && mod.type === 'toggle' && (
                  <ToggleSwitch
                    checked={Boolean(settings[key])}
                    onChange={(v) => onChange({ [key]: v } as Partial<SettingsState>)}
                  />
                )}
                {key && mod.type === 'choice' && mod.options && (
                  <SegmentedControl
                    value={String(settings[key])}
                    options={mod.options}
                    onChange={(v) => onChange({ [key]: v } as Partial<SettingsState>)}
                  />
                )}
              </SettingRow>

              {isOpen && (
                <div className="mb-3 showroom-subcard p-3.5 text-[13px] text-[#374151] space-y-1.5">
                  <p className="leading-relaxed">{mod.details}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#5c6370]">
                    <span><strong className="text-[#111317]">Visible para:</strong> {mod.whoSees}</span>
                    <span><strong className="text-[#111317]">Ajuste:</strong> {mod.whereSet}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Interactive Stance preview when Stance mod is turned on */}
        {group === 'others' && settings.stance && activeProfile && (
          <div className="mt-4 showroom-subcard p-4 space-y-3.5 border-[#111317]/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#111317]">
                  Body Shop · Vista previa de Stance ({activeProfile.name} · {activeProfile.car})
                </div>
                <div className="text-xs text-[#5c6370]">Guardado por vehículo</div>
              </div>
              <div className="flex items-end gap-2">
                <div
                  className="w-3.5 h-8 rounded-sm bg-[#111317]"
                  style={{ transform: `skewX(${activeProfile.stance.frontCamber}deg)` }}
                  title="Camber delantero"
                />
                <div className="w-11 h-4 rounded-sm bg-[#d1d5db] border border-[#9ca3af]" />
                <div
                  className="w-3.5 h-8 rounded-sm bg-[#111317]"
                  style={{ transform: `skewX(-${activeProfile.stance.rearCamber}deg)` }}
                  title="Camber trasero"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
              <label className="space-y-1">
                <div className="flex justify-between text-[#5c6370]">
                  <span>Camber delantero</span>
                  <span className="font-mono font-semibold text-[#111317]">{activeProfile.stance.frontCamber.toFixed(1)}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={0.5}
                  value={activeProfile.stance.frontCamber}
                  onChange={(e) =>
                    onUpdateStance({ ...activeProfile.stance, frontCamber: Number(e.target.value) })
                  }
                  className="w-full accent-[#111317]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[#5c6370]">
                  <span>Camber trasero</span>
                  <span className="font-mono font-semibold text-[#111317]">{activeProfile.stance.rearCamber.toFixed(1)}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={0.5}
                  value={activeProfile.stance.rearCamber}
                  onChange={(e) =>
                    onUpdateStance({ ...activeProfile.stance, rearCamber: Number(e.target.value) })
                  }
                  className="w-full accent-[#111317]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[#5c6370]">
                  <span>Desplazamiento trasero</span>
                  <span className="font-mono font-semibold text-[#111317]">{activeProfile.stance.rearOffset} mm</span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={80}
                  step={2}
                  value={activeProfile.stance.rearOffset}
                  onChange={(e) =>
                    onUpdateStance({ ...activeProfile.stance, rearOffset: Number(e.target.value) })
                  }
                  className="w-full accent-[#111317]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[#5c6370]">
                  <span>Ancho de llanta</span>
                  <span className="font-mono font-semibold text-[#111317]">{activeProfile.stance.tireWidth}%</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={130}
                  step={2}
                  value={activeProfile.stance.tireWidth}
                  onChange={(e) =>
                    onUpdateStance({ ...activeProfile.stance, tireWidth: Number(e.target.value) })
                  }
                  className="w-full accent-[#111317]"
                />
              </label>
            </div>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-5">
      {renderGroup('screen', 'En pantalla')}
      {renderGroup('others', 'Visible por otros')}
      {renderGroup('rules', 'Reglas de carrera')}

      <section className="showroom-card p-6 space-y-2">
        <h3 className="text-lg font-bold tracking-tight text-[#111317]">Mejoras integradas</h3>
        <p className="text-[13px] text-[#5c6370] mb-3">
          Ajustes de calidad de vida y gráficos de estudio sobre la versión original.
        </p>

        <div className="divide-y divide-[#eceef2]">
          {OUR_CHANGES_GROUPS.map((grp) => {
            const open = Boolean(openChanges[grp.title]);
            return (
              <div key={grp.title} className="py-3">
                <button
                  type="button"
                  onClick={() => setOpenChanges((p) => ({ ...p, [grp.title]: !p[grp.title] }))}
                  className="w-full flex items-center justify-between text-left text-[15px] font-semibold text-[#111317] hover:text-[#4b5260] cursor-pointer"
                >
                  <span>{grp.title}</span>
                  <span className="flex items-center gap-1.5 text-[13px] text-[#5c6370]">
                    {grp.items.length} mejoras
                    {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </span>
                </button>
                {open && (
                  <ul className="mt-2.5 space-y-1.5 pl-3.5 border-l-2 border-[#e4e6eb] text-[13px] text-[#374151]">
                    {grp.items.map((it) => (
                      <li key={it.key} className="leading-relaxed">
                        <span className="font-mono text-xs font-semibold text-[#111317] mr-2">{it.key}</span>
                        {it.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
