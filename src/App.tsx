import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  CarFront,
  Check,
  Compass,
  FolderHeart,
  Gamepad2,
  Globe,
  HardDrive,
  Heart,
  History,
  MapPin,
  RotateCw,
  SlidersHorizontal,
  Star,
  Trash2,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import type {
  BlockedPlayer,
  CloudSavesState,
  Crew,
  Friend,
  LanguageCode,
  Profile,
  ScreenshotItem,
  SettingsState,
  StanceSetup,
} from './types';
import { LANGUAGES } from './data/i18n';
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
import { CATALOG_CARS, PAINT_FINISHES, type CatalogCar } from './laspalmas/carCatalog';
import {
  deleteGlbModel,
  listGlbModelsMeta,
  loadGlbModel,
  renderCatalogThumbnails,
  renderGlbThumbnail,
  saveGlbModel,
  updateGlbYawOffset,
  type GlbModelMeta,
} from './laspalmas/glbLoader';
import type { CarBodyStyle } from './laspalmas/buildCarMesh';
import { CarStudioViewport } from './components/CarStudioViewport';
import { ControlsCard } from './components/ControlsCard';
import { SavesPanel } from './components/SavesPanel';
import { OnlinePanel } from './components/OnlinePanel';
import { FriendsCrewsPanel } from './components/FriendsCrewsPanel';
import { GamePanel } from './components/GamePanel';
import { ModsPanel } from './components/ModsPanel';
import { ChangelogModal, GuideModal } from './components/Modals';
import { LasPalmasSession } from './components/LasPalmasSession';

type NavSection = 'showroom' | 'favorites' | 'routes' | 'saves' | 'online' | 'controls' | 'settings';
type BodyFilter = 'Coupé' | 'Supercar' | 'Sedán' | 'GLB';
type DrivetrainFilter = 'ALL' | 'RWD' | 'AWD';
type SortOption = 'power' | 'rating' | 'weight';

const KEY_FAVORITES = 'nfsu2_showroom_favs_v1';

function resolveBodyStyle(profile: Profile | undefined): CarBodyStyle {
  if (!profile) return 'm3_gtr';
  const matched = CATALOG_CARS.find((c) => c.name === profile.car);
  if (matched) return matched.bodyStyle;
  if (profile.carColor === 'mw_gtr' || profile.car.includes('M3 GTR')) return 'm3_gtr';
  if (profile.car.includes('Evo') || profile.car.includes('Impreza') || profile.car.includes('Corolla')) {
    return 'sedan';
  }
  if (
    profile.carColor === 'mw_webster' ||
    profile.carColor === 'mw_jv' ||
    profile.carColor === 'mw_baron' ||
    profile.carColor === 'mw_ronnie'
  ) {
    return 'supercar';
  }
  return 'coupe';
}

export const App: React.FC = () => {
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => loadProfiles()[0]?.id ?? '');
  const [screenshots, setScreenshots] = useState<ScreenshotItem[]>(() => loadScreenshots());
  const [cloud, setCloud] = useState<CloudSavesState>(() => loadCloudState());
  const [crews, setCrews] = useState<Crew[]>(() => loadCrews());
  const [friends, setFriends] = useState<Friend[]>(() => loadFriends());
  const [blocked, setBlocked] = useState<BlockedPlayer[]>(() => loadBlocked());

  const [navSection, setNavSection] = useState<NavSection>('showroom');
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

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(KEY_FAVORITES);
      return raw ? (JSON.parse(raw) as string[]) : ['bmw_m3_gtr', 'cayman_s'];
    } catch {
      return ['bmw_m3_gtr'];
    }
  });

  // Catalog filters
  const [bodyFilters, setBodyFilters] = useState<BodyFilter[]>(['Coupé', 'Supercar', 'Sedán', 'GLB']);
  const [drivetrainFilter, setDrivetrainFilter] = useState<DrivetrainFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('power');

  // Thumbnails & custom GLB models
  const [catalogThumbs, setCatalogThumbs] = useState<Record<string, string>>({});
  const [glbModels, setGlbModels] = useState<GlbModelMeta[]>([]);
  const [glbThumbs, setGlbThumbs] = useState<Record<string, string>>({});
  const [uploadingGlb, setUploadingGlb] = useState(false);
  const glbInputRef = useRef<HTMLInputElement>(null);

  const [showChangelog, setShowChangelog] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveProfiles(profiles), [profiles]);
  useEffect(() => saveScreenshots(screenshots), [screenshots]);
  useEffect(() => saveCloudState(cloud), [cloud]);
  useEffect(() => saveCrews(crews), [crews]);
  useEffect(() => saveFriends(friends), [friends]);
  useEffect(() => saveBlocked(blocked), [blocked]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY_FAVORITES, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  // Render studio thumbnails once on mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        setCatalogThumbs(renderCatalogThumbnails());
      } catch {
        // ignore if WebGL context unavailable
      }
    }, 60);
    return () => clearTimeout(id);
  }, []);

  // Load stored .glb models from IndexedDB & generate their studio thumbnails
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const metas = await listGlbModelsMeta();
      if (cancelled) return;
      setGlbModels(metas);
      for (const m of metas) {
        const full = await loadGlbModel(m.id);
        if (cancelled || !full) continue;
        const thumb = await renderGlbThumbnail(m.id, full.buffer, m.yawOffsetDeg);
        if (!cancelled && thumb) {
          setGlbThumbs((prev) => ({ ...prev, [m.id]: thumb }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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

  const activeGlb = useMemo(
    () => (activeProfile?.customGlbId ? glbModels.find((g) => g.id === activeProfile.customGlbId) : undefined),
    [activeProfile, glbModels],
  );

  const activeCatalogCar = useMemo(() => {
    if (!activeProfile) return CATALOG_CARS[0];
    return CATALOG_CARS.find((c) => c.name === activeProfile.car) ?? CATALOG_CARS[0];
  }, [activeProfile]);

  const activeBodyStyle = useMemo(() => resolveBodyStyle(activeProfile), [activeProfile]);
  const hasPendingRequests = useMemo(() => friends.some((f) => f.pending), [friends]);

  const updateSettings = (patch: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectCatalogCar = (car: CatalogCar) => {
    if (!activeProfile) return;
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfile.id
          ? {
              ...p,
              car: car.name,
              carColor: car.defaultPaint,
              customGlbId: undefined,
              customGlbYawDeg: undefined,
            }
          : p,
      ),
    );
  };

  const handleSelectGlbCar = (meta: GlbModelMeta) => {
    if (!activeProfile) return;
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfile.id
          ? {
              ...p,
              car: meta.name,
              customGlbId: meta.id,
              customGlbYawDeg: meta.yawOffsetDeg,
            }
          : p,
      ),
    );
  };

  const handleCarColor = (hex: string) => {
    if (!activeProfile) return;
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfile.id ? { ...p, carColor: hex, customGlbId: undefined } : p,
      ),
    );
  };

  const handleUploadGlb = async (file: File) => {
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setNotice('Selecciona un archivo .GLB o .GLTF válido');
      return;
    }
    setUploadingGlb(true);
    try {
      const meta = await saveGlbModel(file);
      setGlbModels((prev) => [meta, ...prev]);
      handleSelectGlbCar(meta);
      setNotice(`Modelo ${meta.name} importado y seleccionado`);
      const full = await loadGlbModel(meta.id);
      if (full) {
        const thumb = await renderGlbThumbnail(meta.id, full.buffer, meta.yawOffsetDeg);
        if (thumb) setGlbThumbs((prev) => ({ ...prev, [meta.id]: thumb }));
      }
    } catch {
      setNotice('No se pudo importar el archivo .GLB');
    } finally {
      setUploadingGlb(false);
    }
  };

  const handleRotateGlb = async (id: string) => {
    const target = glbModels.find((m) => m.id === id);
    if (!target) return;
    const nextYaw = (target.yawOffsetDeg + 90) % 360;
    await updateGlbYawOffset(id, nextYaw);
    setGlbModels((prev) => prev.map((m) => (m.id === id ? { ...m, yawOffsetDeg: nextYaw } : m)));
    if (activeProfile?.customGlbId === id) {
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfile.id ? { ...p, customGlbYawDeg: nextYaw } : p)),
      );
    }
    const full = await loadGlbModel(id);
    if (full) {
      const thumb = await renderGlbThumbnail(id, full.buffer, nextYaw);
      if (thumb) setGlbThumbs((prev) => ({ ...prev, [id]: thumb }));
    }
    setNotice(`Orientación ajustada a ${nextYaw}°`);
  };

  const handleDeleteGlb = async (id: string) => {
    await deleteGlbModel(id);
    setGlbModels((prev) => prev.filter((m) => m.id !== id));
    if (activeProfile?.customGlbId === id) {
      handleSelectCatalogCar(CATALOG_CARS[0]);
    }
    setNotice('Modelo .GLB eliminado');
  };

  const handleUpdateStance = (stance: StanceSetup) => {
    if (!activeProfile) return;
    setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? { ...p, stance } : p)));
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Underground 2 · Las Palmas Showroom',
      profiles,
      settings,
      crews,
      friends,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laspalmas-backup-${new Date().toISOString().slice(0, 10)}.json`;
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

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  };

  const toggleBodyFilter = (bf: BodyFilter) => {
    setBodyFilters((prev) => (prev.includes(bf) ? prev.filter((x) => x !== bf) : [...prev, bf]));
  };

  const resetFilters = () => {
    setBodyFilters(['Coupé', 'Supercar', 'Sedán', 'GLB']);
    setDrivetrainFilter('ALL');
    setSortBy('power');
  };

  const filteredCatalogCars = useMemo(() => {
    const onlyFavs = navSection === 'favorites';
    return CATALOG_CARS.filter((car) => {
      if (onlyFavs && !favorites.includes(car.id)) return false;
      if (!bodyFilters.includes(car.bodyType)) return false;
      if (drivetrainFilter !== 'ALL' && car.drivetrain !== drivetrainFilter) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === 'power') return b.powerHp - a.powerHp;
      if (sortBy === 'rating') return b.rating - a.rating;
      return a.weightKg - b.weightKg;
    });
  }, [navSection, favorites, bodyFilters, drivetrainFilter, sortBy]);

  const filteredGlbs = useMemo(() => {
    const onlyFavs = navSection === 'favorites';
    if (!bodyFilters.includes('GLB')) return [];
    return glbModels.filter((g) => (onlyFavs ? favorites.includes(g.id) : true));
  }, [navSection, favorites, bodyFilters, glbModels]);

  const activeLandmark = useMemo(
    () =>
      LAS_PALMAS_LANDMARKS.reduce((prev, cur) =>
        Math.abs(cur.t - spawnSectorT) < Math.abs(prev.t - spawnSectorT) ? cur : prev,
      ),
    [spawnSectorT],
  );

  const activeModeCfg = RACE_MODES.find((m) => m.id === selectedMode) ?? RACE_MODES[0];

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

  const navItems: { id: NavSection; label: string; icon: React.ReactNode; dot?: boolean }[] = [
    { id: 'showroom', label: 'Vehículos', icon: <CarFront className="w-4 h-4" /> },
    { id: 'favorites', label: 'Favoritos', icon: <Heart className="w-4 h-4" /> },
    { id: 'routes', label: 'Rutas Las Palmas', icon: <Compass className="w-4 h-4" /> },
    { id: 'saves', label: 'Partidas y Fotos', icon: <HardDrive className="w-4 h-4" /> },
    { id: 'online', label: 'Online y Crews', icon: <Users className="w-4 h-4" />, dot: hasPendingRequests },
    { id: 'controls', label: 'Controles', icon: <Gamepad2 className="w-4 h-4" /> },
    { id: 'settings', label: 'Ajustes y Mods', icon: <SlidersHorizontal className="w-4 h-4" /> },
  ];

  const totalShownVehicles = filteredCatalogCars.length + filteredGlbs.length;

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#111317] flex flex-col lg:flex-row">
      {/* Left Vertical Navigation Rail */}
      <aside className="lg:w-[228px] lg:min-h-screen shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#e4e6eb] flex flex-col justify-between">
        <div>
          {/* Brand Logo */}
          <div className="h-15 px-5 flex items-center gap-3 border-b border-[#e4e6eb]">
            <div className="w-8 h-8 rounded-lg bg-[#111317] text-white flex items-center justify-center font-extrabold text-sm tracking-tighter">
              LP
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-tight uppercase text-[#111317]">
                LAS PALMAS
              </div>
              <div className="text-xs font-medium text-[#5c6370]">Showroom 3D</div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const active = navSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setNavSection(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#f1f3f5] text-[#111317] font-semibold'
                      : 'text-[#5c6370] hover:text-[#111317] hover:bg-[#f8f9fa]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={active ? 'text-[#111317]' : 'text-[#8b929e]'}>{item.icon}</span>
                    {item.label}
                  </span>
                  {item.dot && <span className="w-2 h-2 rounded-full bg-[#111317]" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utilities */}
        <div className="hidden lg:flex flex-col gap-1 p-3 border-t border-[#e4e6eb]">
          <div className="px-3 py-1.5 flex items-center gap-2 text-[13px] text-[#5c6370]">
            <Globe className="w-4 h-4 shrink-0" />
            <select
              aria-label="Idioma"
              value={lang}
              onChange={(e) => updateSettings({ language: e.target.value as LanguageCode })}
              className="bg-transparent text-[13px] font-medium text-[#111317] outline-none cursor-pointer w-full"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#5c6370] hover:text-[#111317] hover:bg-[#f8f9fa] cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            Guía de conducción
          </button>

          <button
            type="button"
            onClick={() => setShowChangelog(true)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#5c6370] hover:text-[#111317] hover:bg-[#f8f9fa] cursor-pointer whitespace-nowrap"
          >
            <History className="w-4 h-4" />
            Historial de cambios
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Slim Bar */}
        <header className="h-15 bg-white border-b border-[#e4e6eb] px-5 sm:px-7 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 text-[13px] text-[#5c6370] min-w-0 truncate">
            <span className="inline-flex items-center gap-1.5 text-[#111317] font-semibold shrink-0">
              <MapPin className="w-4 h-4" />
              Av. Las Palmas, Medellín
            </span>
            <span className="hidden sm:inline text-[#cfd4dc]">|</span>
            <span className="hidden sm:inline truncate">
              13.2 km · {activeModeCfg.title}
              {selectedMode === 'free_roam' ? ` · Km ${activeLandmark.km.toFixed(1)} (${activeLandmark.name})` : ''}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeProfile && (
              <span className="hidden md:inline-block text-[13px] text-[#5c6370] font-medium">
                Piloto <strong className="text-[#111317]">{activeProfile.name}</strong> ·{' '}
                {activeGlb ? `${activeGlb.name} (GLB)` : activeProfile.car}
              </span>
            )}
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#111317] text-white px-5 h-10 text-[13px] font-semibold hover:bg-[#242832] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Correr ahora</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 space-y-6 max-w-[1440px] w-full mx-auto">
          {notice && (
            <div className="rounded-xl border border-[#111317]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#111317] flex items-center justify-between shadow-sm">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-[#646b77] hover:text-[#111317] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {lastPlayedText && navSection === 'showroom' && (
            <div className="rounded-xl border border-[#e4e6eb] bg-white px-4 py-2 text-xs text-[#646b77] flex items-center justify-between">
              <span>{lastPlayedText}</span>
              <span className="font-mono text-[#111317] font-semibold">
                {activeModeCfg.title}
              </span>
            </div>
          )}

          {/* SHOWROOM & FAVORITES */}
          {(navSection === 'showroom' || navSection === 'favorites') && (
            <>
              {/* Split Editorial Hero (inspired by Studio Showcase reference) */}
              {navSection === 'showroom' && (
                <section className="rounded-2xl overflow-hidden border border-[#e4e6eb] shadow-xs">
                  {/* Upper Light Studio Band */}
                  <div className="bg-[#eceeef] grid grid-cols-1 lg:grid-cols-[40%_60%] min-h-[340px] lg:h-[380px] relative">
                    <div className="p-7 sm:p-9 flex flex-col justify-between z-10">
                      <div>
                        <div className="text-xs font-semibold tracking-[0.14em] uppercase text-[#5c6370] mb-2">
                          {activeGlb ? 'Modelo 3D importado (.GLB)' : `${activeCatalogCar.brand} · ${activeCatalogCar.tier}`}
                        </div>
                        <h1 className="text-3xl sm:text-[44px] font-bold tracking-[-0.035em] leading-[1.03] text-[#111317]">
                          {activeGlb ? activeGlb.name : activeCatalogCar.name}
                        </h1>
                        <button
                          type="button"
                          onClick={() => setPlaying(true)}
                          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#111317] text-white px-6 py-2.5 text-xs font-semibold tracking-wider uppercase hover:bg-[#252a34] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Iniciar carrera
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Paint Swatches or GLB Controls */}
                      <div className="pt-6">
                        {activeGlb ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => void handleRotateGlb(activeGlb.id)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#d6dae0] px-4 py-1.5 text-xs font-semibold text-[#111317] hover:border-[#111317] cursor-pointer whitespace-nowrap"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                              Rotar 90° ({activeGlb.yawOffsetDeg}°)
                            </button>
                            <span className="text-xs text-[#5c6370]">
                              Arrastra el auto para girar 360°
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2">
                              {PAINT_FINISHES.slice(0, 7).map((finish) => {
                                const selected = activeProfile?.carColor === finish.hex;
                                return (
                                  <button
                                    key={finish.hex}
                                    type="button"
                                    title={finish.name}
                                    onClick={() => handleCarColor(finish.hex)}
                                    className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                                      selected
                                        ? 'border-[#111317] scale-120 ring-2 ring-[#111317]/20'
                                        : 'border-black/20 hover:scale-110'
                                    }`}
                                    style={{ background: finish.swatch }}
                                  />
                                );
                              })}
                            </div>
                            <span className="text-xs font-medium text-[#5c6370]">Colores y vinilos</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Interactive Live 3D Studio Canvas */}
                    <div className="relative h-[260px] lg:h-full">
                      <div className="pointer-events-none hidden sm:block absolute top-6 left-4 z-10 max-w-[180px] text-xs leading-snug text-[#5c6370]">
                        Potencia pura y agarre técnico en cada curva de Las Palmas.
                      </div>
                      <CarStudioViewport
                        carBodyStyle={activeBodyStyle}
                        carColor={activeProfile?.carColor ?? 'mw_gtr'}
                        plateText={settings.license_plate || 'PALMAS2'}
                        customGlbId={activeProfile?.customGlbId}
                        customGlbYawDeg={activeProfile?.customGlbYawDeg}
                        stance={activeProfile?.stance}
                        stanceEnabled={settings.stance}
                      />
                    </div>
                  </div>

                  {/* Lower Obsidian Contrast Band */}
                  <div className="bg-[#0d0e11] text-white px-7 sm:px-9 py-6">
                    <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.14em] uppercase text-[#8b929e] mb-3">
                      <span>Sobre el vehículo y el tramo</span>
                      <span>Precisión 3D</span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                      <div className="space-y-3 max-w-2xl">
                        <h2 className="text-2xl sm:text-[30px] font-semibold tracking-[-0.025em] leading-[1.14]">
                          {activeGlb
                            ? `${activeGlb.name} listo para rodar en Medellín.`
                            : `Rendimiento calibrado para los 13.2 km de Av. Las Palmas.`}
                        </h2>
                        <p className="text-sm text-[#b8bec9] leading-relaxed">
                          {activeGlb
                            ? `Archivo personalizado ${(activeGlb.sizeBytes / (1024 * 1024)).toFixed(2)} MB guardado en este navegador con ajuste automático de escala y suelo.`
                            : activeCatalogCar.description}
                        </p>

                        {/* Quick Mode Pills inside dark showcase */}
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          {RACE_MODES.map((rm) => {
                            const active = selectedMode === rm.id;
                            const rec = bestTimes[rm.id];
                            return (
                              <button
                                key={rm.id}
                                type="button"
                                onClick={() => setSelectedMode(rm.id)}
                                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                  active
                                    ? 'bg-white text-[#0d0e11] font-semibold'
                                    : 'bg-[#17191f] text-[#cbd5e1] border border-[#2b303c] hover:border-[#4b5163]'
                                }`}
                              >
                                {rm.title}
                                {rec !== undefined ? ` · ${rec.toFixed(1)}s` : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Mini Route Inset Card */}
                      <div className="rounded-xl bg-[#14171d] border border-[#242833] p-4 w-full md:w-60 shrink-0">
                        <div className="flex items-center justify-between text-xs text-[#9ca3af] mb-1.5">
                          <span>Sector de salida</span>
                          <span className="font-mono text-white">Km {activeLandmark.km.toFixed(1)}</span>
                        </div>
                        <div className="text-sm font-semibold text-white truncate">{activeLandmark.name}</div>
                        <div className="text-xs font-mono text-[#8b929e] mt-1">
                          {activeLandmark.altitudeM} m s.n.m. · +995 m desnivel
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#1e212a] grid grid-cols-3 gap-4 text-xs">
                      <div>
                        <div className="text-[#8b929e]">Modelo activo</div>
                        <div className="font-medium text-white truncate mt-0.5 text-[13px]">
                          {activeGlb ? activeGlb.name : activeCatalogCar.name}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#8b929e]">Especificación</div>
                        <div className="font-medium text-white truncate mt-0.5 text-[13px]">
                          {activeGlb
                            ? 'Modelo personalizado .GLB'
                            : `${activeCatalogCar.powerHp} HP · ${activeCatalogCar.drivetrain}`}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[#8b929e]">Carrocería</div>
                        <div className="font-medium text-white mt-0.5 text-[13px]">
                          {activeGlb ? 'Importado GLB' : `${activeCatalogCar.bodyType} · ${activeCatalogCar.weightKg} kg`}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Catalog Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-2xl font-bold tracking-tight text-[#111317]">
                    {navSection === 'favorites'
                      ? `${totalShownVehicles} vehículos favoritos`
                      : `${totalShownVehicles} vehículos disponibles`}
                  </h2>
                  <span className="text-[13px] text-[#5c6370]">
                    Haz clic en cualquier auto para verlo en el estudio y conducirlo
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <select
                    aria-label="Ordenar vehículos"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-10 rounded-lg border border-[#e4e6eb] bg-white px-3.5 text-[13px] font-medium text-[#111317] outline-none focus:border-[#111317] cursor-pointer"
                  >
                    <option value="power">Mayor potencia</option>
                    <option value="rating">Mejor valorados</option>
                    <option value="weight">Más livianos</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => glbInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-[#e4e6eb] bg-white text-[13px] font-semibold text-[#111317] hover:border-[#111317] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-4 h-4" />
                    {uploadingGlb ? 'Cargando...' : 'Subir .GLB'}
                  </button>
                  <input
                    ref={glbInputRef}
                    type="file"
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadGlb(f);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>

              {/* Filter Rail + 3-Column Studio Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-5 items-start">
                {/* Left Filter Sidebar */}
                <aside className="showroom-card p-5 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#e4e6eb]">
                    <span className="text-sm font-bold text-[#111317]">Filtrar por</span>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs font-medium text-[#5c6370] hover:text-[#111317] cursor-pointer"
                    >
                      Restablecer ×
                    </button>
                  </div>

                  {/* Mode Selector */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold tracking-wider uppercase text-[#646b77]">
                      Modo de evento
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {RACE_MODES.map((rm) => {
                        const active = selectedMode === rm.id;
                        return (
                          <button
                            key={rm.id}
                            type="button"
                            onClick={() => setSelectedMode(rm.id)}
                            className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer text-left truncate ${
                              active
                                ? 'border-[#111317] bg-[#111317] text-white'
                                : 'border-[#e4e6eb] bg-[#f8f9fb] text-[#4b5260] hover:border-[#cfd4dc]'
                            }`}
                          >
                            {rm.title.replace(' Las Palmas', '')}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Free Roam Sector */}
                  {selectedMode === 'free_roam' && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold tracking-wider uppercase text-[#646b77] block">
                        Sector de salida
                      </label>
                      <select
                        value={spawnSectorT}
                        onChange={(e) => setSpawnSectorT(Number(e.target.value))}
                        className="w-full h-10 rounded-lg border border-[#e4e6eb] bg-[#f8f9fb] px-2.5 text-[13px] font-medium text-[#111317] outline-none focus:border-[#111317]"
                      >
                        {LAS_PALMAS_LANDMARKS.map((lm) => (
                          <option key={lm.id} value={lm.t}>
                            Km {lm.km.toFixed(1)} · {lm.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Body Type Checkboxes */}
                  <div className="space-y-2 pt-2 border-t border-[#e4e6eb]">
                    <div className="text-[11px] font-bold tracking-wider uppercase text-[#646b77]">
                      Carrocería
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['Coupé', 'Supercar', 'Sedán', 'GLB'] as BodyFilter[]).map((bt) => {
                        const checked = bodyFilters.includes(bt);
                        return (
                          <button
                            key={bt}
                            type="button"
                            onClick={() => toggleBodyFilter(bt)}
                            className="flex items-center gap-2 text-[13px] text-[#111317] cursor-pointer text-left"
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                checked
                                  ? 'bg-[#111317] border-[#111317] text-white'
                                  : 'bg-white border-[#cfd4dc]'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            <span className="font-medium">{bt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Drivetrain Segmented */}
                  <div className="space-y-2 pt-2 border-t border-[#e4e6eb]">
                    <div className="text-[11px] font-bold tracking-wider uppercase text-[#646b77]">
                      Tracción
                    </div>
                    <div className="grid grid-cols-3 rounded-lg border border-[#e4e6eb] p-0.5 bg-[#f8f9fb]">
                      {(['ALL', 'RWD', 'AWD'] as DrivetrainFilter[]).map((dt) => {
                        const active = drivetrainFilter === dt;
                        return (
                          <button
                            key={dt}
                            type="button"
                            onClick={() => setDrivetrainFilter(dt)}
                            className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                              active ? 'bg-white text-[#111317] shadow-xs' : 'text-[#5c6370]'
                            }`}
                          >
                            {dt === 'ALL' ? 'Todos' : dt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom .GLB Uploader & Saved List */}
                  <div className="space-y-2.5 pt-2 border-t border-[#e4e6eb]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-wider uppercase text-[#646b77]">
                        Modelos 3D .GLB
                      </span>
                      <span className="text-xs font-mono text-[#5c6370]">{glbModels.length}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => glbInputRef.current?.click()}
                      className="w-full rounded-xl border border-dashed border-[#cfd4dc] bg-[#f8f9fb] hover:border-[#111317] px-3 py-3.5 text-center transition-colors cursor-pointer"
                    >
                      <Box className="w-5 h-5 mx-auto text-[#111317] mb-1" />
                      <div className="text-[13px] font-semibold text-[#111317]">
                        Importar carro .GLB / .GLTF
                      </div>
                      <div className="text-xs text-[#5c6370] mt-0.5">
                        Se guarda localmente en tu navegador
                      </div>
                    </button>

                    {glbModels.length > 0 && (
                      <div className="space-y-1.5">
                        {glbModels.map((g) => {
                          const isSelected = activeProfile?.customGlbId === g.id;
                          return (
                            <div
                              key={g.id}
                              className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-[13px] ${
                                isSelected
                                  ? 'border-[#111317] bg-[#f1f3f5]'
                                  : 'border-[#e4e6eb] bg-white'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectGlbCar(g)}
                                className="min-w-0 text-left flex-1 cursor-pointer"
                              >
                                <div className="font-semibold text-[#111317] truncate">{g.name}</div>
                                <div className="text-xs text-[#5c6370]">
                                  {(g.sizeBytes / (1024 * 1024)).toFixed(1)} MB · {g.yawOffsetDeg}°
                                </div>
                              </button>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  title="Rotar 90°"
                                  onClick={() => void handleRotateGlb(g.id)}
                                  className="p-1 text-[#5c6370] hover:text-[#111317] cursor-pointer"
                                >
                                  <RotateCw className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  title="Eliminar modelo"
                                  onClick={() => void handleDeleteGlb(g.id)}
                                  className="p-1 text-[#5c6370] hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </aside>

                {/* 3-Column Vehicle Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                  {/* Uploaded GLB Cards */}
                  {filteredGlbs.map((g) => {
                    const selected = activeProfile?.customGlbId === g.id;
                    const fav = favorites.includes(g.id);
                    const thumb = glbThumbs[g.id];
                    return (
                      <div
                        key={g.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectGlbCar(g)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectGlbCar(g);
                          }
                        }}
                        className={`rounded-xl bg-white p-4 flex flex-col justify-between transition-all cursor-pointer ${
                          selected
                            ? 'border-2 border-[#111317] shadow-sm'
                            : 'border border-[#e4e6eb] hover:border-[#9ca3af]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 text-[#5c6370]">
                            <span className="font-mono font-semibold text-[#111317]">GLB 3D</span>
                            <span>·</span>
                            <span>{(g.sizeBytes / (1024 * 1024)).toFixed(1)} MB</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(g.id);
                            }}
                            className="p-1 text-[#8b929e] hover:text-red-500 cursor-pointer"
                            title="Favorito"
                          >
                            <Heart className={`w-4 h-4 ${fav ? 'fill-red-500 text-red-500' : ''}`} />
                          </button>
                        </div>

                        <div className="my-3 aspect-[16/9] rounded-lg bg-[#f7f8fa] overflow-hidden flex items-center justify-center">
                          {thumb ? (
                            <img src={thumb} alt={g.name} className="w-full h-full object-contain" />
                          ) : (
                            <div className="text-center text-[13px] text-[#5c6370] space-y-1">
                              <Box className="w-6 h-6 mx-auto text-[#111317]" />
                              <div>{g.fileName}</div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-base font-bold text-[#111317] truncate">{g.name}</div>
                            <div className="text-[13px] text-[#5c6370] mt-0.5 truncate">
                              Modelo personalizado · Yaw {g.yawOffsetDeg}°
                            </div>
                          </div>
                          <div className="text-[13px] font-mono font-bold text-[#111317] shrink-0">
                            {selected ? 'Activo' : 'Elegir'}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Built-In Studio Vehicle Cards */}
                  {filteredCatalogCars.map((car) => {
                    const selected = !activeProfile?.customGlbId && activeProfile?.car === car.name;
                    const fav = favorites.includes(car.id);
                    const thumb = catalogThumbs[car.id];
                    return (
                      <div
                        key={car.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectCatalogCar(car)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectCatalogCar(car);
                          }
                        }}
                        className={`rounded-xl bg-white p-4 flex flex-col justify-between transition-all cursor-pointer ${
                          selected
                            ? 'border-2 border-[#111317] shadow-sm'
                            : 'border border-[#e4e6eb] hover:border-[#9ca3af]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 text-[#5c6370]">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span className="font-mono font-semibold text-[#111317]">
                              {car.rating.toFixed(1)}
                            </span>
                            <span>·</span>
                            <span>{car.tier}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(car.id);
                            }}
                            className="p-1 text-[#8b929e] hover:text-red-500 cursor-pointer"
                            title="Favorito"
                          >
                            <Heart className={`w-4 h-4 ${fav ? 'fill-red-500 text-red-500' : ''}`} />
                          </button>
                        </div>

                        <div className="my-3 aspect-[16/9] rounded-lg bg-[#f7f8fa] overflow-hidden flex items-center justify-center">
                          {thumb ? (
                            <img src={thumb} alt={car.name} className="w-full h-full object-contain" />
                          ) : (
                            <CarFront className="w-8 h-8 text-[#9ca3af]" />
                          )}
                        </div>

                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-base font-bold text-[#111317] truncate">{car.name}</div>
                            <div className="text-[13px] text-[#5c6370] mt-0.5 truncate">{car.specLine}</div>
                          </div>
                          <div className="text-[13px] font-mono font-bold text-[#111317] shrink-0">
                            {car.weightKg} kg
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {totalShownVehicles === 0 && (
                    <div className="col-span-full showroom-card p-10 text-center space-y-2">
                      <FolderHeart className="w-7 h-7 mx-auto text-[#8b929e]" />
                      <div className="text-base font-semibold text-[#111317]">
                        No hay vehículos que coincidan con este filtro
                      </div>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-sm font-semibold text-[#111317] underline cursor-pointer"
                      >
                        Restablecer filtros
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ROUTES & LAS PALMAS SECTORS */}
          {navSection === 'routes' && (
            <div className="space-y-5">
              <div className="showroom-card p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#111317]">
                    Tramo Av. Las Palmas · San Diego hasta Bomba de Ingenieros
                  </h2>
                  <p className="text-[13px] text-[#5c6370] mt-1">
                    13.2 km de recorrido continuo · +995 m de desnivel (1,525 m a 2,520 m s.n.m.)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#111317] text-white px-5 h-10 text-[13px] font-semibold hover:bg-[#242832] cursor-pointer whitespace-nowrap"
                >
                  Salir desde Km {activeLandmark.km.toFixed(1)}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {RACE_MODES.map((rm) => {
                  const active = selectedMode === rm.id;
                  const rec = bestTimes[rm.id];
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => setSelectedMode(rm.id)}
                      className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#111317] border-[#111317] text-white'
                          : 'bg-white border-[#e4e6eb] text-[#111317] hover:border-[#9ca3af]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-bold">
                        <span>{rm.title}</span>
                        {rec !== undefined && (
                          <span className="inline-flex items-center gap-1 font-mono text-[13px]">
                            <Trophy className="w-4 h-4 text-amber-400" /> {rec.toFixed(2)}s
                          </span>
                        )}
                      </div>
                      <p className={`text-[13px] mt-1.5 ${active ? 'text-[#cbd5e1]' : 'text-[#5c6370]'}`}>
                        {rm.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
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
                      className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                        selected
                          ? 'border-2 border-[#111317] bg-white shadow-xs'
                          : 'border border-[#e4e6eb] bg-white hover:border-[#9ca3af]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono text-[#5c6370]">
                        <span>KM {lm.km.toFixed(1)}</span>
                        <span>{lm.altitudeM} m</span>
                      </div>
                      <div className="text-[15px] font-bold text-[#111317] mt-1">{lm.name}</div>
                      <div className="text-xs text-[#5c6370] mt-0.5">
                        {selected ? 'Punto de salida activo' : 'Clic para iniciar aquí'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SAVES & PHOTOS */}
          {navSection === 'saves' && (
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

          {/* ONLINE & FRIENDS */}
          {navSection === 'online' && (
            <div className="space-y-4">
              <OnlinePanel
                language={lang}
                settings={settings}
                blocked={blocked}
                onChange={updateSettings}
                onUnblock={(id) => setBlocked((prev) => prev.filter((b) => b.id !== id))}
              />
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
            </div>
          )}

          {/* CONTROLS */}
          {navSection === 'controls' && (
            <ControlsCard settings={settings} language={lang} onChange={updateSettings} />
          )}

          {/* GAME SETTINGS & MODS */}
          {navSection === 'settings' && (
            <div className="space-y-4">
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
              <ModsPanel
                settings={settings}
                activeProfile={activeProfile}
                onChange={updateSettings}
                onUpdateStance={handleUpdateStance}
              />
            </div>
          )}
        </main>
      </div>

      {showChangelog && <ChangelogModal onClose={() => setShowChangelog(false)} />}
      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
    </div>
  );
};
