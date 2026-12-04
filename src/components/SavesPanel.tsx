import React, { useRef, useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff, Plus, Trash2, Upload } from 'lucide-react';
import type { CloudSavesState, LanguageCode, Profile, ScreenshotItem } from '../types';
import { tr } from '../data/i18n';
import { KbdCap } from './ui/ControlsPrimitives';
import { ScreenshotModal } from './Modals';

interface SavesPanelProps {
  language: LanguageCode;
  profiles: Profile[];
  activeProfileId: string;
  screenshots: ScreenshotItem[];
  cloud: CloudSavesState;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string, car: string) => void;
  onRenameProfile: (id: string, name: string) => void;
  onDeleteProfile: (id: string) => void;
  onDownloadBackup: () => void;
  onRestoreBackup: (file: File) => void;
  onDeleteScreenshot: (id: string) => void;
  onDeleteAllScreenshots: () => void;
  onToggleCloud: () => void;
  onLoadCloudPassphrase: (passphrase: string) => void;
}

const STARTER_CARS = [
  'BMW M3 GTR (E46)',
  'Nissan 350Z (Z33)',
  'Mazda RX-7 (FD3S)',
  'Peugeot 206 S16',
  'Peugeot 106',
  'Vauxhall Corsa 1.8',
  'Toyota Corolla GT-S',
  'Subaru Impreza WRX STi',
  'Mitsubishi Lancer Evo VIII',
];

const LIVERY_SWATCH_PREVIEW: Record<string, string> = {
  mw_gtr: 'linear-gradient(135deg, #cbd5e1 48%, #1d4ed8 52%)',
  mw_webster: 'linear-gradient(135deg, #18181b 48%, #b45309 52%)',
  mw_jv: 'linear-gradient(135deg, #15803d 55%, #18181b 45%)',
  mw_baron: 'linear-gradient(135deg, #18181b 50%, #ea580c 50%)',
  mw_earl: 'linear-gradient(135deg, #e2e8f0 48%, #1e3a8a 52%)',
  mw_izzy: 'linear-gradient(135deg, #64748b 48%, #b91c1c 52%)',
  mw_ronnie: 'linear-gradient(135deg, #ca8a04 52%, #14532d 48%)',
  mw_razor: 'linear-gradient(135deg, #d6d3cb 48%, #7f1d1d 52%)',
};

function formatPlayTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export const SavesPanel: React.FC<SavesPanelProps> = ({
  language,
  profiles,
  activeProfileId,
  screenshots,
  cloud,
  onSelectProfile,
  onCreateProfile,
  onRenameProfile,
  onDeleteProfile,
  onDownloadBackup,
  onRestoreBackup,
  onDeleteScreenshot,
  onDeleteAllScreenshots,
  onToggleCloud,
  onLoadCloudPassphrase,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCar, setNewCar] = useState(STARTER_CARS[0]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [passInput, setPassInput] = useState(cloud.passphrase);
  const [showPass, setShowPass] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewShot, setPreviewShot] = useState<ScreenshotItem | null>(null);

  const handleCopyPass = () => {
    const val = cloud.passphrase || passInput;
    if (!val) return;
    void navigator.clipboard?.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <section className="nfsu2-panel p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold italic text-[#a6e22e]">{tr(language, 'saves')}</h2>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onDownloadBackup} className="nfsu2-btn !h-9 !px-3.5 !text-xs">
              <Download className="w-3.5 h-3.5" />
              {tr(language, 'downloadBackup')}
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="nfsu2-btn !h-9 !px-3.5 !text-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              {tr(language, 'restore')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onRestoreBackup(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Profiles List */}
        {profiles.length === 0 ? (
          <div className="rounded-lg border border-[#2c312b] bg-[#141714] px-4 py-3 text-xs text-[#9a9f97]">
            No profiles yet. Create one below or in the game: it is saved in this browser.
          </div>
        ) : (
          <div className="space-y-2.5">
            {profiles.map((p) => {
              const isActive = p.id === activeProfileId;
              const isRenaming = renamingId === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-lg border p-3.5 transition-colors ${
                    isActive
                      ? 'border-[#a6e22e]/60 bg-[#a6e22e]/[0.06]'
                      : 'border-[#2c312b] bg-[#141714]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                        style={{ background: LIVERY_SWATCH_PREVIEW[p.carColor] ?? p.carColor }}
                      />
                      {isRenaming ? (
                        <form
                          className="flex items-center gap-1.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (renameText.trim()) {
                              onRenameProfile(p.id, renameText.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7));
                            }
                            setRenamingId(null);
                          }}
                        >
                          <input
                            autoFocus
                            maxLength={7}
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                            className="h-7 w-28 rounded border border-[#a6e22e] bg-[#0e100e] px-2 text-xs font-mono text-[#ededeb] outline-none"
                          />
                          <button type="submit" className="text-xs text-[#a6e22e] font-semibold cursor-pointer">
                            Save
                          </button>
                        </form>
                      ) : (
                        <span className="font-bold text-sm tracking-wide text-[#ededeb]">{p.name}</span>
                      )}
                      <span className="text-xs text-[#9a9f97]">Stage {p.stage}</span>
                      <span className="text-xs font-mono text-[#a6e22e]">${p.cash.toLocaleString()}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectProfile(p.id)}
                          className="px-2.5 py-1 rounded border border-[#3d443b] text-[#ededeb] hover:border-[#a6e22e] cursor-pointer"
                        >
                          Select
                        </button>
                      )}
                      {isActive && (
                        <span className="px-2 py-0.5 rounded bg-[#a6e22e]/15 text-[#a6e22e] font-semibold">
                          Active
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(p.id);
                          setRenameText(p.name);
                        }}
                        className="px-2 py-1 text-[#9a9f97] hover:text-[#ededeb] cursor-pointer"
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(p.id)}
                        className="p-1 text-[#9a9f97] hover:text-[#f05d5e] cursor-pointer"
                        title="Delete profile"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9a9f97]">
                    <span>{p.car}</span>
                    <span>Garage: {p.garageCars.length} / 10 slots</span>
                    <span>Played: {formatPlayTime(p.playSeconds)}</span>
                    <span>Last saved: {p.lastSaved}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {creating ? (
          <form
            className="rounded-lg border border-[#2c312b] bg-[#141714] p-3.5 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const clean = newName.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7) || 'RACER';
              onCreateProfile(clean, newCar);
              setNewName('');
              setCreating(false);
            }}
          >
            <div>
              <label className="block text-[11px] text-[#9a9f97] mb-1">Profile name (max 7)</label>
              <input
                value={newName}
                maxLength={7}
                placeholder="NAME"
                onChange={(e) => setNewName(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                className="h-9 w-32 rounded-lg border border-[#3d443b] bg-[#0e100e] px-3 text-xs font-mono text-[#ededeb] outline-none focus:border-[#a6e22e]"
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] text-[#9a9f97] mb-1">Starter car</label>
              <select
                value={newCar}
                onChange={(e) => setNewCar(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#3d443b] bg-[#0e100e] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
              >
                {STARTER_CARS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="nfsu2-btn !h-9 !text-xs border-[#a6e22e] text-[#a6e22e]">
              Create
            </button>
            <button type="button" onClick={() => setCreating(false)} className="nfsu2-btn !h-9 !text-xs">
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9a9f97]">
            <span>
              To save while playing: <KbdCap>Esc</KbdCap> or <KbdCap>Start</KbdCap> &gt; Garage &gt; Save
            </span>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1 text-[#a6e22e] font-semibold hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New profile
            </button>
          </div>
        )}

        {/* Screenshots */}
        <div className="pt-2 border-t border-[#242823] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold italic text-[#a6e22e]">{tr(language, 'screenshots')}</h3>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#9a9f97]">
                Screenshot with <KbdCap>F12</KbdCap>
              </span>
              {screenshots.length > 0 && (
                <button
                  type="button"
                  onClick={onDeleteAllScreenshots}
                  className="text-xs text-[#f05d5e] hover:underline cursor-pointer"
                >
                  Delete all
                </button>
              )}
            </div>
          </div>

          {screenshots.length === 0 ? (
            <p className="text-xs text-[#9a9f97]">
              None yet. Press Play and hit <KbdCap>F12</KbdCap> during Bayview Free Roam to save PNG shots here.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {screenshots.map((shot) => (
                <button
                  key={shot.id}
                  type="button"
                  onClick={() => setPreviewShot(shot)}
                  className="group relative rounded-lg overflow-hidden border border-[#2c312b] bg-black aspect-video text-left cursor-pointer hover:border-[#a6e22e]"
                >
                  <img src={shot.dataUrl} alt={shot.car} className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 py-1.5 text-[11px]">
                    <div className="font-semibold text-[#ededeb] truncate">{shot.car}</div>
                    <div className="text-[#9a9f97] text-[10px] truncate">{shot.location}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cloud Saves */}
        <div className="pt-2 border-t border-[#242823] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold italic text-[#a6e22e]">{tr(language, 'cloudSaves')}</h3>
              {cloud.enabled && cloud.lastSynced && (
                <p className="text-[11px] text-[#9a9f97]">Last synced {cloud.lastSynced}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleCloud}
              className={`nfsu2-btn !h-9 !px-3.5 !text-xs ${
                cloud.enabled ? '!border-[#a6e22e] text-[#a6e22e]' : ''
              }`}
            >
              {cloud.enabled ? 'Cloud sync active' : tr(language, 'enableCloud')}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type={showPass ? 'text' : 'password'}
                value={cloud.enabled ? cloud.passphrase : passInput}
                onChange={(e) => setPassInput(e.target.value)}
                readOnly={cloud.enabled}
                placeholder="Enter your keyphrase (e.g. nfsu2-xyz-...)"
                className="nfsu2-control w-full rounded-lg border border-[#3d443b] bg-[#141714] pl-3.5 pr-16 text-xs font-mono text-[#ededeb] outline-none focus:border-[#a6e22e]"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {(cloud.passphrase || passInput) && (
                  <button
                    type="button"
                    onClick={handleCopyPass}
                    className="p-1.5 text-[#9a9f97] hover:text-[#ededeb] cursor-pointer"
                    title="Copy passphrase"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#a6e22e]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="p-1.5 text-[#9a9f97] hover:text-[#ededeb] cursor-pointer"
                  title="Show or hide passphrase"
                >
                  {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (passInput.trim()) onLoadCloudPassphrase(passInput.trim());
              }}
              className="nfsu2-btn !px-4 !text-xs"
            >
              {tr(language, 'load')}
            </button>
          </div>
          <p className="text-xs text-[#9a9f97]">
            Make a keyphrase, or enter yours to load your saves across browsers. There is no account and no email.
          </p>
        </div>
      </section>

      {previewShot && (
        <ScreenshotModal
          item={previewShot}
          onClose={() => setPreviewShot(null)}
          onDelete={onDeleteScreenshot}
        />
      )}
    </div>
  );
};
