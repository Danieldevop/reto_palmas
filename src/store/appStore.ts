import type {
  BlockedPlayer,
  CloudSavesState,
  Crew,
  Friend,
  Profile,
  ScreenshotItem,
  SettingsState,
} from '../types';
import { DEFAULT_SETTINGS } from './settingsIni';

const KEY_SETTINGS = 'nfsu2_revived_settings_v1';
const KEY_PROFILES = 'nfsu2_revived_profiles_v1';
const KEY_SCREENSHOTS = 'nfsu2_revived_screenshots_v1';
const KEY_CLOUD = 'nfsu2_revived_cloud_v1';
const KEY_CREWS = 'nfsu2_revived_crews_v1';
const KEY_FRIENDS = 'nfsu2_revived_friends_v1';
const KEY_BLOCKED = 'nfsu2_revived_blocked_v1';

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSave<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota failures cleanly
  }
}

export const INITIAL_PROFILES: Profile[] = [
  {
    id: 'prof_rachel',
    name: 'BAYVIEW',
    car: 'BMW M3 GTR (E46)',
    carColor: 'mw_gtr',
    stage: 3,
    cash: 28450,
    repStars: 5.5,
    playSeconds: 5120,
    lastSaved: 'Today, 14:20',
    garageCars: ['BMW M3 GTR (E46)', 'Nissan 350Z (Z33)', 'Mazda RX-7 (FD3S)', 'Toyota Corolla GT-S'],
    stance: {
      frontCamber: 4.5,
      rearCamber: 6.0,
      frontOffset: 18,
      rearOffset: 26,
      tireWidth: 108,
    },
  },
];

export const INITIAL_CREWS: Crew[] = [
  { id: 'crew_1', name: 'Bayview Midnight', tag: 'BMN', color: '#a6e22e', members: 14, joined: true },
  { id: 'crew_2', name: 'Jackson Heights Drift', tag: 'JHD', color: '#38bdf8', members: 9, joined: false },
  { id: 'crew_3', name: 'Beacon Hill Touge', tag: 'BHT', color: '#f59e0b', members: 22, joined: false },
];

export const INITIAL_FRIENDS: Friend[] = [
  { id: 'fr_1', name: 'RACHEL', flag: 'US', status: 'online', world: 'Main world', car: 'Nissan 350Z', discord: 'rachel_z33' },
  { id: 'fr_2', name: 'TOMMY', flag: 'DE', status: 'in_race', world: 'Main world', car: 'Mazda RX-7', discord: 'tommy_rotary' },
  { id: 'fr_3', name: 'NIKKI', flag: 'BR', status: 'online', world: 'World 1', car: 'Subaru Impreza WRX', pending: true },
];

export function loadSettings(): SettingsState {
  const saved = safeLoad<Partial<SettingsState>>(KEY_SETTINGS, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    siteKeys: {
      ...DEFAULT_SETTINGS.siteKeys,
      ...(saved.siteKeys ?? {}),
    },
  };
}

export function saveSettings(s: SettingsState): void {
  safeSave(KEY_SETTINGS, s);
}

export function loadProfiles(): Profile[] {
  return safeLoad<Profile[]>(KEY_PROFILES, INITIAL_PROFILES);
}

export function saveProfiles(p: Profile[]): void {
  safeSave(KEY_PROFILES, p);
}

export function loadScreenshots(): ScreenshotItem[] {
  return safeLoad<ScreenshotItem[]>(KEY_SCREENSHOTS, []);
}

export function saveScreenshots(items: ScreenshotItem[]): void {
  safeSave(KEY_SCREENSHOTS, items);
}

export function loadCloudState(): CloudSavesState {
  return safeLoad<CloudSavesState>(KEY_CLOUD, {
    enabled: false,
    passphrase: '',
    lastSynced: null,
    claimedName: null,
  });
}

export function saveCloudState(c: CloudSavesState): void {
  safeSave(KEY_CLOUD, c);
}

export function loadCrews(): Crew[] {
  return safeLoad<Crew[]>(KEY_CREWS, INITIAL_CREWS);
}

export function saveCrews(c: Crew[]): void {
  safeSave(KEY_CREWS, c);
}

export function loadFriends(): Friend[] {
  return safeLoad<Friend[]>(KEY_FRIENDS, INITIAL_FRIENDS);
}

export function saveFriends(f: Friend[]): void {
  safeSave(KEY_FRIENDS, f);
}

export function loadBlocked(): BlockedPlayer[] {
  return safeLoad<BlockedPlayer[]>(KEY_BLOCKED, []);
}

export function saveBlocked(b: BlockedPlayer[]): void {
  safeSave(KEY_BLOCKED, b);
}

const WORDS = [
  'beacon', 'cobalt', 'drift', 'turbo', 'nitro', 'bayview', 'vinyl', 'apex',
  'spoil', 'dyno', 'rotor', 'carbon', 'clutch', 'spark', 'street', 'sprint',
  'revive', 'horizon', 'chrome', 'neon', 'torque', 'camber', 'gauge', 'stage',
];

export function generatePassphrase(): string {
  const pick: string[] = [];
  for (let i = 0; i < 8; i++) {
    pick.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
  }
  return `nfsu2-xyz-${pick.join('-')}`;
}
