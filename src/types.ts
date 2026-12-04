export type LanguageCode = 'en' | 'es' | 'de' | 'fr' | 'pt' | 'pl' | 'tr';

export type MainTab = 'saves' | 'online' | 'friends' | 'game' | 'mods';
export type ControlsSubTab = 'keyboard' | 'controller' | 'site';

export interface SiteKeybindings {
  drift_mode: string;
  showoff: string;
  horn: string;
  headlights: string;
  messages: string;
  friends: string;
  photo_mode: string;
  hud_hide: string;
  page_menu: string;
  next_song: string;
  fps_counter: string;
  free_look: 'auto' | 'off';
}

export interface SettingsState {
  // Online
  roam: boolean;
  roam_name: string;
  roam_flag: string;
  license_plate: string;
  horn: 'stock' | 'dixie' | 'old_car' | 'broken' | 'the_car_1977' | 'sputtering';
  roam_world: string;
  ghost_mode: 'off' | 'players' | 'everything';
  roam_cars: 'auto' | '16' | '24' | '32' | '48' | '64';
  quick_chat: boolean;
  quick_chat_phrases: string[];
  online_mode: boolean;

  // Game
  language: LanguageCode;
  movies: boolean;
  race_music: boolean;
  autosave: boolean;
  startup_movies: 'skippable' | 'original' | 'off';
  sound: boolean;
  background_run: boolean;
  sound_latency: 'auto' | 'low' | 'normal' | 'high';
  highest_graphics: boolean;

  // Display
  fullscreen: boolean;
  resolution_scale: number;
  fps_limit: 'auto' | '30' | '60' | '120' | '240';
  pixelated_textures: boolean;
  hud_layout: 'wide' | '4:3';
  movie_framing: 'fit' | 'fill';
  cutscene_bars: boolean;
  proportions: 'original' | 'corrected';
  other_headlights: 'players' | 'all' | 'off';
  fps_counter: 'off' | 'on' | 'detailed';
  fsaa: boolean;
  exposure: number;
  white_level: number;

  // Mods
  hud_pack: 'original' | 'map' | 'upscaled';
  subtitles: boolean;
  songs: 'uncensored' | 'original';
  gps_distance: boolean;
  show_hidden_races: boolean;
  visual_rep_remover: boolean;
  mods_on_others: 'shown' | 'original';
  stance: boolean;
  crash_damage: boolean;
  rubberbanding: 'original' | 'no_boost' | 'off';
  gearbox_whine: boolean;
  hq_vinyls: boolean;

  // Controller
  rumble: boolean;
  controller_mode: 'on' | 'hotplug' | 'off';
  button_labels: 'xbox' | 'playstation';
  deadzone: number;
  trigger_full: number;

  // Site keybindings
  siteKeys: SiteKeybindings;
}

export interface StanceSetup {
  frontCamber: number;
  rearCamber: number;
  frontOffset: number;
  rearOffset: number;
  tireWidth: number;
}

export interface Profile {
  id: string;
  name: string;
  car: string;
  carColor: string;
  customGlbId?: string;
  customGlbYawDeg?: number;
  stage: number;
  cash: number;
  repStars: number;
  playSeconds: number;
  lastSaved: string;
  garageCars: string[];
  stance: StanceSetup;
}

export interface ScreenshotItem {
  id: string;
  dataUrl: string;
  createdAt: string;
  location: string;
  car: string;
}

export interface Crew {
  id: string;
  name: string;
  tag: string;
  color: string;
  members: number;
  joined: boolean;
}

export interface Friend {
  id: string;
  name: string;
  flag: string;
  status: 'online' | 'in_race' | 'offline';
  world: string;
  car: string;
  discord?: string;
  pending?: boolean;
}

export interface CloudSavesState {
  enabled: boolean;
  passphrase: string;
  lastSynced: string | null;
  claimedName: string | null;
}

export interface BlockedPlayer {
  id: string;
  name: string;
  reason: string;
}
