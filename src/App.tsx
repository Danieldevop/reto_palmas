import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Globe, History, MessageSquare } from 'lucide-react';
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
import { KbdCap } from './components/ui/ControlsPrimitives';
import { ControlsCard } from './components/ControlsCard';
import { SavesPanel } from './components/SavesPanel';
import { OnlinePanel } from './components/OnlinePanel';
import { FriendsCrewsPanel } from './components/FriendsCrewsPanel';
import { GamePanel } from './components/GamePanel';
import { ModsPanel } from './components/ModsPanel';
import { ChangelogModal, GuideModal } from './components/Modals';
import { BayviewSession } from './components/BayviewSession';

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
  const [playing, setPlaying] = useState(false);
  const [lastPlayedText, setLastPlayedText] = useState<string | null>(null);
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

  // Enter on start page launches Play when not typing in an input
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
      app: 'Underground 2 Revived',
      profiles,
      settings,
      crews,
      friends,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nfsu2-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Backup downloaded');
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
      setNotice('Backup restored');
    } catch {
      setNotice('Could not read backup file');
    }
  };

  const handleUpdateStance = (stance: StanceSetup) => {
    if (!activeProfile) return;
    setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? { ...p, stance } : p)));
  };

  const lang = settings.language;

  if (playing) {
    return (
      <BayviewSession
        settings={settings}
        profile={activeProfile}
        onUpdateSettings={updateSettings}
        onCaptureScreenshot={(item) => setScreenshots((prev) => [item, ...prev])}
        onQuit={(playedSeconds) => {
          setPlaying(false);
          if (activeProfile) {
            setProfiles((prev) =>
              prev.map((p) =>
                p.id === activeProfile.id
                  ? {
                      ...p,
                      playSeconds: p.playSeconds + playedSeconds,
                      lastSaved: settings.autosave ? 'Just now' : p.lastSaved,
                    }
                  : p,
              ),
            );
          }
          setLastPlayedText(`Last game: ${playedSeconds}s · ${settings.autosave ? 'Progress saved' : 'Autosave off'}`);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0e100e] text-[#ededeb] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1160px] space-y-4">
        {/* Top Bar matching docs/web/start-page.png */}
        <header className="nfsu2-panel px-5 pt-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="text-2xl font-black italic tracking-tight text-[#ededeb]">
                Underground 2 Revived
              </h1>
              <span className="text-xs text-[#9a9f97]">{tr(lang, 'subtitle')}</span>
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
                className="nfsu2-btn !h-9 !px-3 !text-xs"
              >
                <History className="w-3.5 h-3.5 text-[#a6e22e]" />
                {tr(lang, 'changelog')}
              </button>

              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="nfsu2-btn !h-9 !px-3 !text-xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#a6e22e]" />
                {tr(lang, 'guide')}
              </button>

              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="nfsu2-btn !h-9 !px-3 !text-xs"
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
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 items-start">
          {/* Left column: Play + Controls */}
          <div className="space-y-4">
            <section className="nfsu2-panel p-5 space-y-3">
              <div>
                <h2 className="text-2xl font-black italic text-[#a6e22e] tracking-tight">
                  {tr(lang, 'ready')}
                </h2>
                <p className="text-xs text-[#9a9f97] mt-0.5">{tr(lang, 'readyHint')}</p>
              </div>

              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="nfsu2-btn nfsu2-btn-lime w-full !h-12 !text-base italic tracking-wide"
              >
                <span>{tr(lang, 'play')}</span>
                <KbdCap>Enter</KbdCap>
              </button>

              <div className="pt-1 space-y-1 text-xs text-[#9a9f97]">
                <div>
                  {tr(lang, 'playingNow')}: <span className="text-[#ededeb] font-semibold">18</span> (12 free roam · 6 Online)
                </div>
                {activeProfile && (
                  <div>
                    Active: <span className="text-[#ededeb] font-semibold">{activeProfile.name}</span> · {activeProfile.car}
                  </div>
                )}
                {lastPlayedText && <div className="text-[#a6e22e]">{lastPlayedText}</div>}
              </div>
            </section>

            <ControlsCard settings={settings} language={lang} onChange={updateSettings} />
          </div>

          {/* Right column: Tabbed Settings, Saves, Online, Friends & Mods */}
          <div className="space-y-4">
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
                    className={`relative py-2 px-1 text-sm font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'text-[#a6e22e] border-[#a6e22e]'
                        : 'text-[#9a9f97] border-transparent hover:text-[#ededeb]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.dot && <span className="w-2 h-2 rounded-full bg-[#a6e22e]" />}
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
                    carColor: '#a6e22e',
                    stage: 1,
                    cash: 5000,
                    repStars: 1.0,
                    playSeconds: 0,
                    lastSaved: 'Just created',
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
                  setNotice(`Profile ${name} created`);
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
                    setNotice('Cloud saving enabled');
                  }
                }}
                onLoadCloudPassphrase={(passphrase) => {
                  setCloud({
                    enabled: true,
                    passphrase,
                    lastSynced: 'Synced just now',
                    claimedName: settings.roam_name || activeProfile?.name || null,
                  });
                  setNotice('Cloud passphrase loaded');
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
                      flag: 'US',
                      status: 'online',
                      world: settings.roam_world,
                      car: 'Mazda RX-7',
                    },
                    ...prev,
                  ]);
                  setNotice(`Added ${name} to friends`);
                }}
                onAcceptFriend={(id) =>
                  setFriends((prev) => prev.map((f) => (f.id === id ? { ...f, pending: false } : f)))
                }
                onRemoveFriend={(id) => setFriends((prev) => prev.filter((f) => f.id !== id))}
                onJoinFriend={(world) => {
                  updateSettings({ roam: true, roam_world: world });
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
                  setNotice('Applied settings.ini');
                }}
                onResetAll={() => {
                  setSettings(DEFAULT_SETTINGS);
                  setNotice('All settings reset to defaults');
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
