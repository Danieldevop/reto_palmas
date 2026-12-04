import type { LanguageCode, SettingsState } from '../types';

export const DEFAULT_SETTINGS: SettingsState = {
  roam: true,
  roam_name: 'PALMAS1',
  roam_flag: 'CO',
  license_plate: 'PALMAS2',
  horn: 'stock',
  roam_world: 'Main world',
  ghost_mode: 'off',
  roam_cars: 'auto',
  quick_chat: true,
  quick_chat_phrases: [
    '¡Subamos a la Bomba!',
    'Nos vemos en Chuscalito',
    '¿Pique desde San Diego?',
    '¡Falta nitro!',
  ],
  online_mode: true,

  language: 'es',
  movies: true,
  race_music: false,
  autosave: true,
  startup_movies: 'skippable',
  sound: true,
  background_run: false,
  sound_latency: 'auto',
  highest_graphics: true,

  fullscreen: false,
  resolution_scale: 100,
  fps_limit: 'auto',
  pixelated_textures: false,
  hud_layout: 'wide',
  movie_framing: 'fit',
  cutscene_bars: true,
  proportions: 'corrected',
  other_headlights: 'players',
  fps_counter: 'off',
  fsaa: true,
  exposure: 100,
  white_level: 100,

  hud_pack: 'upscaled',
  subtitles: true,
  songs: 'uncensored',
  gps_distance: false,
  show_hidden_races: false,
  visual_rep_remover: false,
  mods_on_others: 'shown',
  stance: false,
  crash_damage: false,
  rubberbanding: 'original',
  gearbox_whine: false,
  hq_vinyls: true,

  rumble: true,
  controller_mode: 'hotplug',
  button_labels: 'xbox',
  deadzone: 12,
  trigger_full: 95,

  siteKeys: {
    drift_mode: 'X',
    showoff: 'O',
    horn: 'N',
    headlights: 'G',
    messages: 'Tab',
    friends: 'I',
    photo_mode: 'F12',
    hud_hide: 'F10',
    page_menu: 'F9',
    next_song: 'F7',
    fps_counter: 'F8',
    free_look: 'auto',
  },
};

export function serializeSettingsIni(s: SettingsState): string {
  const b = (v: boolean) => (v ? 'on' : 'off');
  return [
    '# Underground 2 Revived - settings.ini',
    '# Compatible with both the browser start page and the native Mac runtime.',
    '',
    '[online]',
    `roam = ${b(s.roam)}`,
    `roam_name = ${s.roam_name}`,
    `roam_flag = ${s.roam_flag}`,
    `license_plate = ${s.license_plate}`,
    `horn = ${s.horn}`,
    `roam_world = ${s.roam_world}`,
    `ghost_mode = ${s.ghost_mode}`,
    `roam_cars = ${s.roam_cars}`,
    `quick_chat = ${b(s.quick_chat)}`,
    `online_mode = ${b(s.online_mode)}`,
    '',
    '[game]',
    `language = ${s.language}`,
    `movies = ${b(s.movies)}`,
    `race_music = ${b(s.race_music)}`,
    `autosave = ${b(s.autosave)}`,
    `startup_movies = ${s.startup_movies}`,
    `sound = ${b(s.sound)}`,
    `background_run = ${b(s.background_run)}`,
    `sound_latency = ${s.sound_latency}`,
    `highest_graphics = ${b(s.highest_graphics)}`,
    '',
    '[display]',
    `fullscreen = ${b(s.fullscreen)}`,
    `resolution_scale = ${s.resolution_scale}`,
    `fps_limit = ${s.fps_limit}`,
    `pixelated_textures = ${b(s.pixelated_textures)}`,
    `hud_layout = ${s.hud_layout}`,
    `movie_framing = ${s.movie_framing}`,
    `cutscene_bars = ${b(s.cutscene_bars)}`,
    `proportions = ${s.proportions}`,
    `other_headlights = ${s.other_headlights}`,
    `fps_counter = ${s.fps_counter}`,
    `fsaa = ${b(s.fsaa)}`,
    `exposure = ${s.exposure}`,
    `white_level = ${s.white_level}`,
    '',
    '[mods]',
    `hud_pack = ${s.hud_pack}`,
    `subtitles = ${b(s.subtitles)}`,
    `songs = ${s.songs}`,
    `gps_distance = ${b(s.gps_distance)}`,
    `show_hidden_races = ${b(s.show_hidden_races)}`,
    `visual_rep_remover = ${b(s.visual_rep_remover)}`,
    `mods_on_others = ${s.mods_on_others}`,
    `stance = ${b(s.stance)}`,
    `crash_damage = ${b(s.crash_damage)}`,
    `rubberbanding = ${s.rubberbanding}`,
    `gearbox_whine = ${b(s.gearbox_whine)}`,
    `hq_vinyls = ${b(s.hq_vinyls)}`,
    '',
    '[controller]',
    `rumble = ${b(s.rumble)}`,
    `controller = ${s.controller_mode}`,
    `button_labels = ${s.button_labels}`,
    `deadzone = ${s.deadzone}`,
    `trigger_full = ${s.trigger_full}`,
    '',
  ].join('\n');
}

const RESTRICTED_ENV = new Set(['NFSU2_REGFILE', 'NFSU2_INPUT_SCRIPT', 'NFSU2_SAVEDIR']);
const VALID_LANGS = new Set<LanguageCode>(['en', 'es', 'de', 'fr', 'pt', 'pl', 'tr']);

export interface IniParseResult {
  state: SettingsState;
  warnings: { line: number; text: string; reason: string }[];
  extraKeys: { key: string; value: string }[];
}

export function parseSettingsIni(text: string, base: SettingsState): IniParseResult {
  const next: SettingsState = {
    ...base,
    quick_chat_phrases: [...base.quick_chat_phrases],
    siteKeys: { ...base.siteKeys },
  };
  const warnings: { line: number; text: string; reason: string }[] = [];
  const extraKeys: { key: string; value: string }[] = [];

  const toBool = (v: string) => v === '1' || v.toLowerCase() === 'on' || v.toLowerCase() === 'true';

  const lines = text.split(/\r?\n/);
  lines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith(';') || trimmed.startsWith('[')) {
      return;
    }
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      warnings.push({ line: idx + 1, text: trimmed, reason: 'Missing "=" separator — line ignored.' });
      return;
    }
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();

    if (RESTRICTED_ENV.has(key)) {
      warnings.push({
        line: idx + 1,
        text: trimmed,
        reason: 'Ignored for safety: only the page sets save and test-script paths.',
      });
      return;
    }

    switch (key) {
      case 'roam': next.roam = toBool(val); break;
      case 'roam_name': next.roam_name = val.slice(0, 15); break;
      case 'roam_flag': next.roam_flag = val; break;
      case 'license_plate': next.license_plate = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); break;
      case 'horn':
        if (['stock', 'dixie', 'old_car', 'broken', 'the_car_1977', 'sputtering'].includes(val)) {
          next.horn = val as SettingsState['horn'];
        }
        break;
      case 'roam_world': next.roam_world = val || 'Main world'; break;
      case 'ghost_mode':
        if (val === 'off' || val === 'players' || val === 'everything') next.ghost_mode = val;
        break;
      case 'roam_cars':
        if (['auto', '16', '24', '32', '48', '64'].includes(val)) next.roam_cars = val as SettingsState['roam_cars'];
        break;
      case 'quick_chat': next.quick_chat = toBool(val); break;
      case 'online_mode': next.online_mode = toBool(val); break;
      case 'language':
        if (VALID_LANGS.has(val as LanguageCode)) next.language = val as LanguageCode;
        break;
      case 'movies': next.movies = toBool(val); break;
      case 'race_music': next.race_music = toBool(val); break;
      case 'autosave': next.autosave = toBool(val); break;
      case 'startup_movies':
        if (val === 'skippable' || val === 'original' || val === 'off') next.startup_movies = val;
        break;
      case 'sound': next.sound = toBool(val); break;
      case 'background_run': next.background_run = toBool(val); break;
      case 'sound_latency':
        if (['auto', 'low', 'normal', 'high'].includes(val)) next.sound_latency = val as SettingsState['sound_latency'];
        break;
      case 'highest_graphics': next.highest_graphics = toBool(val); break;
      case 'fullscreen': next.fullscreen = toBool(val); break;
      case 'resolution_scale': {
        const n = Number(val);
        if (!Number.isNaN(n)) next.resolution_scale = Math.max(50, Math.min(150, Math.round(n)));
        break;
      }
      case 'fps_limit':
        if (['auto', '30', '60', '120', '240'].includes(val)) next.fps_limit = val as SettingsState['fps_limit'];
        break;
      case 'pixelated_textures': next.pixelated_textures = toBool(val); break;
      case 'hud_layout':
        if (val === 'wide' || val === '4:3') next.hud_layout = val;
        break;
      case 'movie_framing':
        if (val === 'fit' || val === 'fill') next.movie_framing = val;
        break;
      case 'cutscene_bars': next.cutscene_bars = toBool(val); break;
      case 'proportions':
        if (val === 'original' || val === 'corrected') next.proportions = val;
        break;
      case 'other_headlights':
        if (val === 'players' || val === 'all' || val === 'off') next.other_headlights = val;
        break;
      case 'fps_counter':
        if (val === 'off' || val === 'on' || val === 'detailed') next.fps_counter = val;
        break;
      case 'fsaa': next.fsaa = toBool(val); break;
      case 'exposure': {
        const n = Number(val);
        if (!Number.isNaN(n)) next.exposure = Math.max(50, Math.min(200, Math.round(n)));
        break;
      }
      case 'white_level': {
        const n = Number(val);
        if (!Number.isNaN(n)) next.white_level = Math.max(40, Math.min(100, Math.round(n)));
        break;
      }
      case 'hud_pack':
        if (val === 'original' || val === 'map' || val === 'upscaled') next.hud_pack = val;
        break;
      case 'subtitles': next.subtitles = toBool(val); break;
      case 'songs':
        if (val === 'uncensored' || val === 'original') next.songs = val;
        break;
      case 'gps_distance': next.gps_distance = toBool(val); break;
      case 'show_hidden_races': next.show_hidden_races = toBool(val); break;
      case 'visual_rep_remover': next.visual_rep_remover = toBool(val); break;
      case 'mods_on_others':
        if (val === 'shown' || val === 'original') next.mods_on_others = val;
        break;
      case 'stance': next.stance = toBool(val); break;
      case 'crash_damage': next.crash_damage = toBool(val); break;
      case 'rubberbanding':
        if (val === 'original' || val === 'no_boost' || val === 'off') next.rubberbanding = val;
        break;
      case 'gearbox_whine': next.gearbox_whine = toBool(val); break;
      case 'hq_vinyls': next.hq_vinyls = toBool(val); break;
      case 'rumble': next.rumble = toBool(val); break;
      case 'controller':
        if (val === 'on' || val === 'hotplug' || val === 'off') next.controller_mode = val;
        break;
      case 'button_labels':
        if (val === 'xbox' || val === 'playstation') next.button_labels = val;
        break;
      case 'deadzone': {
        const n = Number(val);
        if (!Number.isNaN(n)) next.deadzone = Math.max(0, Math.min(40, Math.round(n)));
        break;
      }
      case 'trigger_full': {
        const n = Number(val);
        if (!Number.isNaN(n)) next.trigger_full = Math.max(50, Math.min(100, Math.round(n)));
        break;
      }
      default:
        extraKeys.push({ key, value: val });
        break;
    }
  });

  return { state: next, warnings, extraKeys };
}
