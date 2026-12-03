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
      <section className="nfsu2-panel p-5 space-y-1">
        <h3 className="text-base font-bold italic text-[#a6e22e] mb-2">{heading}</h3>
        {items.map((mod) => {
          const isOpen = Boolean(openInfo[mod.id]);
          const key = mod.settingKey;
          return (
            <div key={mod.id} className="border-b border-[#242823] last:border-b-0">
              <SettingRow
                title={
                  <>
                    <span>{mod.title}</span>
                    <button
                      type="button"
                      onClick={() => setOpenInfo((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))}
                      className={`p-1 rounded-full transition-colors cursor-pointer ${
                        isOpen ? 'text-[#a6e22e] bg-[#a6e22e]/15' : 'text-[#9a9f97] hover:text-[#ededeb]'
                      }`}
                      title="What this mod does"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </>
                }
                description={
                  <span>
                    <span className="text-[#c5c9c2]">{mod.authors}</span> · {mod.summary}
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
                <div className="mb-3 rounded-lg border border-[#2c312b] bg-[#141714] p-3 text-xs text-[#d6dad3] space-y-1.5">
                  <p className="leading-relaxed">{mod.details}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#9a9f97]">
                    <span><strong className="text-[#ededeb]">Who sees it:</strong> {mod.whoSees}</span>
                    <span><strong className="text-[#ededeb]">Where set:</strong> {mod.whereSet}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Interactive Stance preview when Stance mod is turned on */}
        {group === 'others' && settings.stance && activeProfile && (
          <div className="mt-3 rounded-lg border border-[#a6e22e]/40 bg-[#141714] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#a6e22e]">
                  Body Shop -&gt; Stance Preview ({activeProfile.name} · {activeProfile.car})
                </div>
                <div className="text-[11px] text-[#9a9f97]">Saved per car in MODPARTS.DAT</div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-end gap-2">
                  <div
                    className="w-3 h-7 rounded-sm bg-[#2d332c] border border-[#a6e22e]"
                    style={{ transform: `skewX(${activeProfile.stance.frontCamber}deg)` }}
                    title="Front wheel camber"
                  />
                  <div className="w-10 h-4 rounded-sm bg-[#222621] border border-[#3d443b]" />
                  <div
                    className="w-3 h-7 rounded-sm bg-[#2d332c] border border-[#a6e22e]"
                    style={{ transform: `skewX(-${activeProfile.stance.rearCamber}deg)` }}
                    title="Rear wheel camber"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <div className="flex justify-between text-[#9a9f97]">
                  <span>Front Camber</span>
                  <span className="font-mono text-[#ededeb]">{activeProfile.stance.frontCamber.toFixed(1)}°</span>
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
                  className="w-full accent-[#a6e22e]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[#9a9f97]">
                  <span>Rear Camber</span>
                  <span className="font-mono text-[#ededeb]">{activeProfile.stance.rearCamber.toFixed(1)}°</span>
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
                  className="w-full accent-[#a6e22e]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[#9a9f97]">
                  <span>Rear Offset</span>
                  <span className="font-mono text-[#ededeb]">{activeProfile.stance.rearOffset} mm</span>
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
                  className="w-full accent-[#a6e22e]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[#9a9f97]">
                  <span>Tire Width</span>
                  <span className="font-mono text-[#ededeb]">{activeProfile.stance.tireWidth}%</span>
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
                  className="w-full accent-[#a6e22e]"
                />
              </label>
            </div>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-4">
      {renderGroup('screen', 'On your screen')}
      {renderGroup('others', 'Seen by others')}
      {renderGroup('rules', 'Game rules')}

      <section className="nfsu2-panel p-5 space-y-2">
        <h3 className="text-base font-bold italic text-[#a6e22e] mb-1">Our changes</h3>
        <p className="text-xs text-[#9a9f97] mb-3">
          Built-in quality-of-life improvements over the 2004 PC release.
        </p>

        <div className="divide-y divide-[#242823]">
          {OUR_CHANGES_GROUPS.map((grp) => {
            const open = Boolean(openChanges[grp.title]);
            return (
              <div key={grp.title} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenChanges((p) => ({ ...p, [grp.title]: !p[grp.title] }))}
                  className="w-full flex items-center justify-between text-left text-sm font-semibold text-[#ededeb] hover:text-[#a6e22e] cursor-pointer"
                >
                  <span>{grp.title}</span>
                  <span className="flex items-center gap-1.5 text-xs text-[#9a9f97]">
                    {grp.items.length} changes
                    {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </span>
                </button>
                {open && (
                  <ul className="mt-2.5 space-y-1.5 pl-3 border-l border-[#2c312b] text-xs text-[#d6dad3]">
                    {grp.items.map((it) => (
                      <li key={it.key} className="leading-relaxed">
                        <span className="font-mono text-[11px] text-[#a6e22e] mr-2">{it.key}</span>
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
