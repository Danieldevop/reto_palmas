import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Flag, Globe, History, MapPin, MessageSquare, Trophy } from 'lucide-react';
import type {
  BlockedPlayer,
  CloudSavesState,
  Crew,
  Friend,
  LanguageCode,
  MainTab,
  Profile,
  ScreenshotItem,
  SettingsState,
  StanceSetup,
} from './types';
import { LANGUAGES, tr } from './data/i18n';
import { DEFAULT_SETTINGS } from './store/settingsIni';
import {
  generatePassphrase,
  loadBlocked,
  loadCloudState,
  loadCrews,
  loadFriends,
  loadProfiles,
  loadScreenshots,
  loadSettings,
  saveBlocked,
  saveCloudState,
  saveCrews,
  saveFriends,
  saveProfiles,
  saveScreenshots,
  saveSettings,
} from './store/appStore';
import { LAS_PALMAS_LANDMARKS, RACE_MODES, type RaceModeId } from './laspalmas/trackData';
import { KbdCap } from './components/ui/ControlsPrimitives';
import { ControlsCard } from './components/ControlsCard';
import { SavesPanel } from './components/SavesPanel';
import { OnlinePanel } from './components/OnlinePanel';
import { FriendsCrewsPanel } from './components/FriendsCrewsPanel';
import { GamePanel } from './components/GamePanel';
import { ModsPanel } from './components/ModsPanel';
import { ChangelogModal, GuideModal } from './components/Modals';
import { LasPalmasSession } from './components/LasPalmasSession';

const CAR_PAINTS = [
  { name: 'M3 GTR · Most Wanted 05', hex: 'mw_gtr', preview: 'linear-gradient(135deg, #cbd5e1 48%, #1d4ed8 52%)' },
  { name: 'Webster · Corvette C6', hex: 'mw_webster', preview: 'linear-gradient(135deg, #18181b 48%, #b45309 52%)' },
  { name: 'JV · Dodge Viper SRT10', hex: 'mw_jv', preview: 'linear-gradient(135deg, #15803d 55%, #18181b 45%)' },
  { name: 'Baron · Porsche Cayman S', hex: 'mw_baron', preview: 'linear-gradient(135deg, #18181b 50%, #ea580c 50%)' },
  { name: 'Earl · Lancer Evo VIII', hex: 'mw_earl', preview: 'linear-gradient(135deg, #e2e8f0 48%, #1e3a8a 52%)' },
  { name: 'Izzy · Mazda RX-8', hex: 'mw_izzy', preview: 'linear-gradient(135deg, #64748b 48%, #b91c1c 52%)' },
  { name: 'Ronnie · Aston Martin DB9', hex: 'mw_ronnie', preview: 'linear-gradient(135deg, #ca8a04 52%, #14532d 48%)' },
  { name: 'Razor · Mustang GT', hex: 'mw_razor', preview: 'linear-gradient(135deg, #d6d3cb 48%, #7f1d1d 52%)' },
];

export const App: React.FC = () => {
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => loadProfiles()[0]?.id ?? '');
  const [screenshots, setScreenshots] = useState<ScreenshotItem[]>(() => loadScreenshots());
  const [cloud, setCloud] = useState<CloudSavesState>(() => loadCloudState());
  const [crews, setCrews] = useState<Crew[]>(() => loadCrews());
  const [friends, setFriends] = useState<Friend[]>(() => loadFriends());
  const [blocked, setBlocked] = useState<BlockedPlayer[]>(() => loadBlocked());

  const [activeTab, setActiveTab] = useState<MainTab>('saves');
  const [selectedMode, setSelectedMode] = useState<RaceModeId>('free_roam');
  const [spawnSectorT, setSpawnSectorT] = useState<number>(0.015);
  const [playing, setPlaying] = useState(false);
  const [lastPlayedText, setLastPlayedText] = useState<string | null>(null);
  const [bestTimes, setBestTimes] = useState<Partial<Record<RaceModeId, number>>>(() => {
    try {
      const raw = localStorage.getItem('nfsu2_laspalmas_records_v1');
      return raw ? (JSON.parse(raw) as Partial<Record<RaceModeId, number>>) : {};
    } catch {
      return {};
    }
  });

  const [showChangelog, setShowChangelog] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  useEffect(() => {
    saveScreenshots(screenshots);
  }, [screenshots]);

  useEffect(() => {
    saveCloudState(cloud);
  }, [cloud]);

  useEffect(() => {
    saveCrews(crews);
  }, [crews]);

  useEffect(() => {
    saveFriends(friends);
  }, [friends]);

  useEffect(() => {
    saveBlocked(blocked);
  }, [blocked]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (playing || showChangelog || showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      setPlaying(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playing, showChangelog, showGuide]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0],
    [profiles, activeProfileId],
  );

  const hasPendingRequests = useMemo(() => friends.some((f) => f.pending), [friends]);

  const updateSettings = (patch: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Underground 2 Revived · Las Palmas',
      profiles,
      settings,
      crews,
      friends,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nfsu2-laspalmas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Copia de seguridad descargada');
  };

  const handleRestoreBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        profiles?: Profile[];
        settings?: Partial<SettingsState>;
        crews?: Crew[];
        friends?: Friend[];
      };
      if (Array.isArray(parsed.profiles)) {
        setProfiles(parsed.profiles);
        if (parsed.profiles[0]) setActiveProfileId(parsed.profiles[0].id);
      }
      if (parsed.settings) {
        setSettings((prev) => ({ ...prev, ...parsed.settings }));
      }
      if (Array.isArray(parsed.crews)) setCrews(parsed.crews);
      if (Array.isArray(parsed.friends)) setFriends(parsed.friends);
      setNotice('Copia restaurada');
    } catch {
      setNotice('No se pudo leer el archivo');
    }
  };

  const handleUpdateStance = (stance: StanceSetup) => {
    if (!activeProfile) return;
    setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? { ...p, stance } : p)));
  };

  const handleCarColor = (hex: string) => {
    if (!activeProfile) return;
    setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? { ...p, carColor: hex } : p)));
  };

  const lang = settings.language;

  if (playing) {
    return (
      <LasPalmasSession
        settings={settings}
        profile={activeProfile}
        initialMode={selectedMode}
        initialT={selectedMode === 'free_roam' ? spawnSectorT : undefined}
        onUpdateSettings={updateSettings}
        onCaptureScreenshot={(item) => setScreenshots((prev) => [item, ...prev])}
        onQuit={(playedSeconds, raceResult) => {
          setPlaying(false);
          if (activeProfile) {
            setProfiles((prev) =>
              prev.map((p) =>
                p.id === activeProfile.id
                  ? {
                      ...p,
                      playSeconds: p.playSeconds + playedSeconds,
                      lastSaved: settings.autosave ? 'Ahora mismo' : p.lastSaved,
                    }
                  : p,
              ),
            );
          }
          if (raceResult) {
            const prevBest = bestTimes[raceResult.mode];
            if (!prevBest || raceResult.timeSec < prevBest) {
              const updated = { ...bestTimes, [raceResult.mode]: raceResult.timeSec };
              setBestTimes(updated);
              try {
                localStorage.setItem('nfsu2_laspalmas_records_v1', JSON.stringify(updated));
              } catch {
                // ignore storage errors
              }
            }
            setLastPlayedText(
              `Última carrera: ${raceResult.timeSec.toFixed(2)}s · Posición ${raceResult.rank}`,
            );
          } else {
            setLastPlayedText(`Última sesión en Las Palmas: ${playedSeconds}s`);
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0e100e] text-[#ededeb] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1160px] space-y-4">
        {/* Top Header */}
        <header className="nfsu2-panel px-5 pt-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="text-2xl font-black italic tracking-tight text-[#ededeb]">
                Underground 2 · Las Palmas
              </h1>
              <span className="text-xs text-[#9a9f97]">
                Av. Las Palmas, Medellín · San Diego hasta Bomba de Ingenieros (13.2 km)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="relative inline-flex items-center">
                <Globe className="w-3.5 h-3.5 text-[#ededeb] absolute left-3 pointer-events-none" />
                <select
                  aria-label="Language"
                  value={lang}
                  onChange={(e) => updateSettings({ language: e.target.value as LanguageCode })}
                  className="nfsu2-btn !pl-8 !pr-7 !h-9 !text-xs appearance-none bg-[#141714]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setShowChangelog(true)}
                className="nfsu2-btn !h-9 !px-3 !text-xs whitespace-nowrap"
              >
                <History className="w-3.5 h-3.5 text-[#a6e22e]" />
                {tr(lang, 'changelog')}
              </button>

              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="nfsu2-btn !h-9 !px-3 !text-xs whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#a6e22e]" />
                {tr(lang, 'guide')}
              </button>

              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="nfsu2-btn !h-9 !px-3 !text-xs whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#ededeb]" />
                Discord
              </button>
            </div>
          </div>
          <div className="mt-3 h-[3px] w-full rounded-full bg-[#a6e22e]" />
        </header>

        {notice && (
          <div className="rounded-lg border border-[#a6e22e]/60 bg-[#a6e22e]/10 px-4 py-2 text-xs font-semibold text-[#a6e22e]">
            {notice}
          </div>
        )}

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4 items-start">
          {/* Left column: Launch + Las Palmas Route & Car Picker + Controls */}
          <div className="space-y-4">
            <section className="nfsu2-panel p-5 space-y-4">
              <div>
                <h2 className="text-2xl font-black italic text-[#a6e22e] tracking-tight">
                  {tr(lang, 'ready')}
                </h2>
                <p className="text-xs text-[#9a9f97] mt-0.5">
                  Elige conducción libre o carrera en 3D por toda la Av. Las Palmas.
                </p>
              </div>

              {/* Mode Selector */}
              <div className="space-y-2">
                {RACE_MODES.map((rm) => {
                  const active = rm.id === selectedMode;
                  const record = bestTimes[rm.id];
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => setSelectedMode(rm.id)}
                      className={`w-full text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#a6e22e] bg-[#a6e22e]/10'
                          : 'border-[#2c312b] bg-[#141714] hover:border-[#4b5349]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#ededeb] flex items-center gap-1.5">
                          <Flag className={`w-3.5 h-3.5 ${active ? 'text-[#a6e22e]' : 'text-[#9a9f97]'}`} />
                          {rm.title}
                        </span>
                        {record !== undefined && (
                          <span className="text-[11px] font-mono tabular-nums text-[#a6e22e] flex items-center gap-1">
                            <Trophy className="w-3 h-3" /> {record.toFixed(2)}s
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#9a9f97] mt-0.5 leading-snug">{rm.subtitle}</div>
                    </button>
                  );
                })}
              </div>

              {/* Free Roam Sector Spawn Picker */}
              {selectedMode === 'free_roam' && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#9a9f97] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#a6e22e]" />
                    Punto de salida en Las Palmas
                  </label>
                  <select
                    value={spawnSectorT}
                    onChange={(e) => setSpawnSectorT(Number(e.target.value))}
                    className="nfsu2-control w-full rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
                  >
                    {LAS_PALMAS_LANDMARKS.map((lm) => (
                      <option key={lm.id} value={lm.t}>
                        Km {lm.km.toFixed(1)} · {lm.name} ({lm.altitudeM} m)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Quick Paint Color & Most Wanted Livery Swatches */}
              {activeProfile && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-[#9a9f97]">Pintura / Vinilo:</span>
                  <div className="flex items-center gap-2">
                    {CAR_PAINTS.map((c) => {
                      const active = activeProfile.carColor === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => handleCarColor(c.hex)}
                          title={c.name}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                            active ? 'border-white scale-110' : 'border-[#2c312b]'
                          }`}
                          style={{ background: c.preview }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="nfsu2-btn nfsu2-btn-lime w-full !h-12 !text-base italic tracking-wide"
              >
                <span>{tr(lang, 'play')}</span>
                <KbdCap>Enter</KbdCap>
              </button>

              <div className="space-y-1 text-xs text-[#9a9f97]">
                {activeProfile && (
                  <div>
                    Piloto: <span className="text-[#ededeb] font-semibold">{activeProfile.name}</span> · {activeProfile.car}
                  </div>
                )}
                {lastPlayedText && <div className="text-[#a6e22e]">{lastPlayedText}</div>}
              </div>
            </section>

            <ControlsCard settings={settings} language={lang} onChange={updateSettings} />
          </div>

          {/* Right column: Corridor Blueprint + Tabs */}
          <div className="space-y-4">
            {/* Corridor Overview Strip */}
            <section className="nfsu2-panel p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-sm font-bold italic text-[#a6e22e]">
                    Tramo Reconstruido · Av. Las Palmas hasta Bomba de Ingenieros
                  </h2>
                  <p className="text-xs text-[#9a9f97]">
                    13.2 km · Desnivel +995 m (1,525 m a 2,520 m s.n.m.) · Haz clic en un sector para salir ahí en Conducción Libre
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#d6dad3]">
                  6°11&apos;42&quot;N 75°32&apos;51&quot;W → 6°09&apos;35&quot;N 75°30&apos;56&quot;W
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {LAS_PALMAS_LANDMARKS.map((lm) => {
                  const selected = selectedMode === 'free_roam' && Math.abs(spawnSectorT - lm.t) < 0.01;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => {
                        setSelectedMode('free_roam');
                        setSpawnSectorT(lm.t);
                      }}
                      className={`text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#a6e22e] bg-[#a6e22e]/10'
                          : 'border-[#2c312b] bg-[#141714] hover:border-[#4b5349]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#9a9f97]">
                        <span>KM {lm.km.toFixed(1)}</span>
                        <span>{lm.altitudeM} m</span>
                      </div>
                      <div className="text-xs font-semibold text-[#ededeb] truncate mt-0.5">{lm.name}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            <nav className="nfsu2-panel px-4 py-2 flex flex-wrap items-center gap-2 sm:gap-5">
              {(
                [
                  { id: 'saves', label: tr(lang, 'saves') },
                  { id: 'online', label: tr(lang, 'online') },
                  { id: 'friends', label: tr(lang, 'friendsCrews'), dot: hasPendingRequests },
                  { id: 'game', label: tr(lang, 'game') },
                  { id: 'mods', label: tr(lang, 'mods') },
                ] as { id: MainTab; label: string; dot?: boolean }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-2 px-1 text-sm font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? 'text-[#a6e22e] border-[#a6e22e]'
                        : 'text-[#9a9f97] border-transparent hover:text-[#ededeb]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.dot && <span className="text-[10px] font-bold text-[#a6e22e]">●</span>}
                  </button>
                );
              })}
            </nav>

            {activeTab === 'saves' && (
              <SavesPanel
                language={lang}
                profiles={profiles}
                activeProfileId={activeProfile?.id ?? ''}
                screenshots={screenshots}
                cloud={cloud}
                onSelectProfile={setActiveProfileId}
                onCreateProfile={(name, car) => {
                  const created: Profile = {
                    id: `prof_${Date.now()}`,
                    name,
                    car,
                    carColor: car.includes('M3 GTR') ? 'mw_gtr' : '#a6e22e',
                    stage: 1,
                    cash: 5000,
                    repStars: 1.0,
                    playSeconds: 0,
                    lastSaved: 'Recién creado',
                    garageCars: [car],
                    stance: {
                      frontCamber: 2.0,
                      rearCamber: 3.0,
                      frontOffset: 10,
                      rearOffset: 14,
                      tireWidth: 100,
                    },
                  };
                  setProfiles((prev) => [...prev, created]);
                  setActiveProfileId(created.id);
                  setNotice(`Perfil ${name} creado`);
                }}
                onRenameProfile={(id, name) =>
                  setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)))
                }
                onDeleteProfile={(id) =>
                  setProfiles((prev) => prev.filter((p) => p.id !== id))
                }
                onDownloadBackup={handleDownloadBackup}
                onRestoreBackup={handleRestoreBackup}
                onDeleteScreenshot={(id) =>
                  setScreenshots((prev) => prev.filter((s) => s.id !== id))
                }
                onDeleteAllScreenshots={() => setScreenshots([])}
                onToggleCloud={() => {
                  if (cloud.enabled) {
                    setCloud((prev) => ({ ...prev, enabled: false }));
                  } else {
                    const phrase = cloud.passphrase || generatePassphrase();
                    setCloud({
                      enabled: true,
                      passphrase: phrase,
                      lastSynced: new Date().toLocaleTimeString(),
                      claimedName: settings.roam_name || activeProfile?.name || null,
                    });
                    setNotice('Guardado en la nube activado');
                  }
                }}
                onLoadCloudPassphrase={(passphrase) => {
                  setCloud({
                    enabled: true,
                    passphrase,
                    lastSynced: 'Sincronizado ahora',
                    claimedName: settings.roam_name || activeProfile?.name || null,
                  });
                  setNotice('Frase clave cargada');
                }}
              />
            )}

            {activeTab === 'online' && (
              <OnlinePanel
                language={lang}
                settings={settings}
                blocked={blocked}
                onChange={updateSettings}
                onUnblock={(id) => setBlocked((prev) => prev.filter((b) => b.id !== id))}
              />
            )}

            {activeTab === 'friends' && (
              <FriendsCrewsPanel
                language={lang}
                crews={crews}
                friends={friends}
                onToggleCrew={(id) =>
                  setCrews((prev) =>
                    prev.map((c) =>
                      c.id === id
                        ? { ...c, joined: !c.joined, members: c.joined ? c.members - 1 : c.members + 1 }
                        : c,
                    ),
                  )
                }
                onCreateCrew={(name, tag, color) =>
                  setCrews((prev) => [
                    { id: `crew_${Date.now()}`, name, tag, color, members: 1, joined: true },
                    ...prev,
                  ])
                }
                onAddFriend={(name) => {
                  setFriends((prev) => [
                    {
                      id: `fr_${Date.now()}`,
                      name,
                      flag: 'CO',
                      status: 'online',
                      world: settings.roam_world,
                      car: 'Nissan 350Z',
                    },
                    ...prev,
                  ]);
                  setNotice(`${name} añadido a amigos`);
                }}
                onAcceptFriend={(id) =>
                  setFriends((prev) => prev.map((f) => (f.id === id ? { ...f, pending: false } : f)))
                }
                onRemoveFriend={(id) => setFriends((prev) => prev.filter((f) => f.id !== id))}
                onJoinFriend={(world) => {
                  updateSettings({ roam: true, roam_world: world });
                  setSelectedMode('free_roam');
                  setPlaying(true);
                }}
              />
            )}

            {activeTab === 'game' && (
              <GamePanel
                language={lang}
                settings={settings}
                onChange={updateSettings}
                onReplaceAll={(next) => {
                  setSettings(next);
                  setNotice('settings.ini aplicado');
                }}
                onResetAll={() => {
                  setSettings(DEFAULT_SETTINGS);
                  setNotice('Ajustes restaurados');
                }}
              />
            )}

            {activeTab === 'mods' && (
              <ModsPanel
                settings={settings}
                activeProfile={activeProfile}
                onChange={updateSettings}
                onUpdateStance={handleUpdateStance}
              />
            )}
          </div>
        </div>
      </div>

      {showChangelog && <ChangelogModal onClose={() => setShowChangelog(false)} />}
      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
    </div>
  );
};
