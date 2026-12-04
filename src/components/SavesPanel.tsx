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
  'Chevrolet Corvette C6',
  'Dodge Viper SRT10',
  'Porsche Cayman S',
  'Mitsubishi Lancer Evo VIII',
  'Mazda RX-8',
  'Aston Martin DB9',
  'Ford Mustang GT',
  'Nissan 350Z (Z33)',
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
    <div className="space-y-5">
      <section className="showroom-card p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#111317]">{tr(language, 'saves')}</h2>
            <p className="text-[13px] text-[#5c6370] mt-0.5">
              Perfiles de piloto, capturas en pista y respaldo en la nube.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onDownloadBackup} className="showroom-btn !h-9 !px-3.5 !text-[13px]">
              <Download className="w-4 h-4" />
              {tr(language, 'downloadBackup')}
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="showroom-btn !h-9 !px-3.5 !text-[13px]"
            >
              <Upload className="w-4 h-4" />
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
          <div className="showroom-subcard px-4 py-4 text-sm text-[#5c6370]">
            Aún no hay perfiles. Crea uno abajo para guardar tu garaje y autos importados en este navegador.
          </div>
        ) : (
          <div className="space-y-3">
            {profiles.map((p) => {
              const isActive = p.id === activeProfileId;
              const isRenaming = renamingId === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    isActive
                      ? 'border-2 border-[#111317] bg-[#f8f9fb]'
                      : 'border-[#e4e6eb] bg-white hover:border-[#cfd4dc]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-black/20"
                        style={{ background: LIVERY_SWATCH_PREVIEW[p.carColor] ?? p.carColor }}
                      />
                      {isRenaming ? (
                        <form
                          className="flex items-center gap-2"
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
                            className="showroom-input !h-8 w-32 px-2.5 text-sm font-mono"
                          />
                          <button type="submit" className="text-[13px] text-[#111317] font-semibold cursor-pointer">
                            Guardar
                          </button>
                        </form>
                      ) : (
                        <span className="font-bold text-base tracking-tight text-[#111317]">{p.name}</span>
                      )}
                      <span className="text-[13px] text-[#5c6370]">Etapa {p.stage}</span>
                      <span className="text-[13px] font-mono font-semibold text-[#111317]">
                        ${p.cash.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[13px]">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectProfile(p.id)}
                          className="showroom-btn !h-8 !px-3 !text-[13px]"
                        >
                          Seleccionar
                        </button>
                      )}
                      {isActive && (
                        <span className="px-2.5 py-1 rounded-full bg-[#111317] text-white text-xs font-semibold">
                          Activo
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(p.id);
                          setRenameText(p.name);
                        }}
                        className="px-2.5 py-1 text-[#5c6370] hover:text-[#111317] font-medium cursor-pointer"
                      >
                        Renombrar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(p.id)}
                        className="p-1.5 text-[#5c6370] hover:text-red-600 cursor-pointer"
                        title="Eliminar perfil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[#5c6370]">
                    <span className="font-medium text-[#111317]">{p.car}</span>
                    <span>Garaje: {p.garageCars.length} / 10</span>
                    <span>Jugado: {formatPlayTime(p.playSeconds)}</span>
                    <span>Último guardado: {p.lastSaved}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {creating ? (
          <form
            className="showroom-subcard p-4 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const clean = newName.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7) || 'RACER';
              onCreateProfile(clean, newCar);
              setNewName('');
              setCreating(false);
            }}
          >
            <div>
              <label className="block text-xs font-semibold text-[#5c6370] mb-1">Nombre (máx. 7)</label>
              <input
                value={newName}
                maxLength={7}
                placeholder="NOMBRE"
                onChange={(e) => setNewName(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                className="showroom-input !h-9 w-36 px-3 text-sm font-mono"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-semibold text-[#5c6370] mb-1">Vehículo inicial</label>
              <select
                value={newCar}
                onChange={(e) => setNewCar(e.target.value)}
                className="showroom-input !h-9 w-full px-3 text-sm"
              >
                {STARTER_CARS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="showroom-btn-primary !h-9 !text-[13px]">
              Crear perfil
            </button>
            <button type="button" onClick={() => setCreating(false)} className="showroom-btn !h-9 !text-[13px]">
              Cancelar
            </button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#5c6370]">
            <span>
              Para pausar en pista: <KbdCap>Esc</KbdCap> o <KbdCap>F9</KbdCap>
            </span>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 text-[#111317] font-semibold hover:underline cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nuevo perfil
            </button>
          </div>
        )}

        {/* Screenshots */}
        <div className="pt-4 border-t border-[#e4e6eb] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111317]">{tr(language, 'screenshots')}</h3>
            <div className="flex items-center gap-3">
              <span className="text-[13px] text-[#5c6370]">
                Captura con <KbdCap>F12</KbdCap>
              </span>
              {screenshots.length > 0 && (
                <button
                  type="button"
                  onClick={onDeleteAllScreenshots}
                  className="text-[13px] font-medium text-red-600 hover:underline cursor-pointer"
                >
                  Borrar todas
                </button>
              )}
            </div>
          </div>

          {screenshots.length === 0 ? (
            <p className="text-[13px] text-[#5c6370]">
              Sin capturas aún. Presiona <KbdCap>F12</KbdCap> mientras conduces en Av. Las Palmas para guardar fotos PNG aquí.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {screenshots.map((shot) => (
                <button
                  key={shot.id}
                  type="button"
                  onClick={() => setPreviewShot(shot)}
                  className="group relative rounded-xl overflow-hidden border border-[#e4e6eb] bg-black aspect-video text-left cursor-pointer hover:border-[#111317]"
                >
                  <img src={shot.dataUrl} alt={shot.car} className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 py-2 text-xs">
                    <div className="font-semibold text-white truncate">{shot.car}</div>
                    <div className="text-[#d1d5db] text-[11px] truncate">{shot.location}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cloud Saves */}
        <div className="pt-4 border-t border-[#e4e6eb] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#111317]">{tr(language, 'cloudSaves')}</h3>
              {cloud.enabled && cloud.lastSynced && (
                <p className="text-xs text-[#5c6370]">Última sincronización: {cloud.lastSynced}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleCloud}
              className={cloud.enabled ? 'showroom-btn-primary !h-9 !px-4 !text-[13px]' : 'showroom-btn !h-9 !px-4 !text-[13px]'}
            >
              {cloud.enabled ? 'Sincronización activa' : tr(language, 'enableCloud')}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type={showPass ? 'text' : 'password'}
                value={cloud.enabled ? cloud.passphrase : passInput}
                onChange={(e) => setPassInput(e.target.value)}
                readOnly={cloud.enabled}
                placeholder="Ingresa tu frase clave (ej. nfsu2-xyz-...)"
                className="showroom-input w-full pl-3.5 pr-16 text-[13px] font-mono"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {(cloud.passphrase || passInput) && (
                  <button
                    type="button"
                    onClick={handleCopyPass}
                    className="p-1.5 text-[#5c6370] hover:text-[#111317] cursor-pointer"
                    title="Copiar frase clave"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#111317]" /> : <Copy className="w-4 h-4" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="p-1.5 text-[#5c6370] hover:text-[#111317] cursor-pointer"
                  title="Mostrar u ocultar"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (passInput.trim()) onLoadCloudPassphrase(passInput.trim());
              }}
              className="showroom-btn !px-4 !text-[13px]"
            >
              {tr(language, 'load')}
            </button>
          </div>
          <p className="text-[13px] text-[#5c6370]">
            Crea o ingresa una frase clave para sincronizar tus partidas entre navegadores sin cuentas ni correos.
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
