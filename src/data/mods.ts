export interface ModEntry {
  id: string;
  group: 'screen' | 'others' | 'rules';
  title: string;
  authors: string;
  summary: string;
  details: string;
  whoSees: string;
  whereSet: string;
  settingKey?: 'hud_pack' | 'subtitles' | 'songs' | 'gps_distance' | 'show_hidden_races' | 'visual_rep_remover' | 'hq_vinyls' | 'gearbox_whine' | 'mods_on_others' | 'stance' | 'crash_damage' | 'rubberbanding';
  type: 'info' | 'toggle' | 'choice';
  options?: { value: string; label: string }[];
  url?: string;
}

export const MOD_ENTRIES: ModEntry[] = [
  {
    id: 'hud_pack',
    group: 'screen',
    title: 'Upscaled HUD and Detailed Map',
    authors: 'LunicAura106 & JeansBig',
    summary: '4x redrawn menus, fonts, logos, and 2048x2048 Bayview map with shortcuts.',
    details:
      'Draws the menus, race HUD, fonts, and car/brand logos at four times their original size, and replaces the minimap and world map with a 2048x2048 Detailed Map showing missing shortcuts and off-road alleys in distinct colours.',
    whoSees: 'Only on your screen',
    whereSet: 'Mods tab (here)',
    settingKey: 'hud_pack',
    type: 'choice',
    options: [
      { value: 'original', label: 'Original' },
      { value: 'map', label: 'Map only' },
      { value: 'upscaled', label: 'Upscaled' },
    ],
  },
  {
    id: 'subtitles',
    group: 'screen',
    title: 'English Subtitles Fixed',
    authors: 'VileStuff',
    summary: 'Complete movie and story subtitles with speaker names.',
    details:
      'Restores complete English subtitles for PSA, tutorial, and story cutscenes with speaker tags instead of truncating at apostrophes.',
    whoSees: 'Only on your screen',
    whereSet: 'Mods tab',
    settingKey: 'subtitles',
    type: 'toggle',
  },
  {
    id: 'songs',
    group: 'screen',
    title: 'Uncensored & Restored Soundtrack',
    authors: 'xGMVx',
    summary: 'Unedited EA Trax songs including restored longer cuts.',
    details:
      'Plays the unedited EA Trax soundtrack in place of the censored radio edits shipped with the 2004 PC release.',
    whoSees: 'Only on your screen',
    whereSet: 'Mods tab',
    settingKey: 'songs',
    type: 'choice',
    options: [
      { value: 'uncensored', label: 'Uncensored' },
      { value: 'original', label: 'Original' },
    ],
  },
  {
    id: 'hq_vinyls',
    group: 'screen',
    title: 'HQ Vinyls & Doorlines',
    authors: 'AdrienShadow',
    summary: 'Redraws car paint at 1024x1024 with crisp vinyls and shut lines.',
    details:
      'Re-composites every car livery at 1024x1024 (twice the original 512x512 resolution) so vinyls and doorlines stay sharp in the garage, shops, and photo mode.',
    whoSees: 'Only on your screen (computers)',
    whereSet: 'Mods tab',
    settingKey: 'hq_vinyls',
    type: 'toggle',
  },
  {
    id: 'gps_distance',
    group: 'screen',
    title: 'GPS Distance',
    authors: 'Underground 2 Revived',
    summary: 'Displays remaining distance below the GPS arrow in km/h or mph units.',
    details:
      'Shows the live distance to your GPS target directly under the overhead navigation arrow, automatically matching your Speedometer Units.',
    whoSees: 'Only on your screen',
    whereSet: 'Mods tab',
    settingKey: 'gps_distance',
    type: 'toggle',
  },
  {
    id: 'show_hidden_races',
    group: 'screen',
    title: 'Show Hidden Races',
    authors: 'MaxHwoy',
    summary: 'Reveals all 33 hidden career races on the world map and radar.',
    details:
      'Makes the 33 hidden career events (1 in prologue, then 4, 8, 10, 10 across stages 1-4) visible on the map and radar with GPS support.',
    whoSees: 'Your career only',
    whereSet: 'Mods tab',
    settingKey: 'show_hidden_races',
    type: 'toggle',
  },
  {
    id: 'visual_rep_remover',
    group: 'screen',
    title: 'Visual Reputation Remover',
    authors: 'thelink2012',
    summary: 'Unlocks DVD cover shoots by career stage instead of visual star rating.',
    details:
      'Uses your current career stage rating (1, 3, 5.5, 8, 10 stars) so you can complete every DVD shoot without fitting unwanted visual parts.',
    whoSees: 'Your career only',
    whereSet: 'Mods tab',
    settingKey: 'visual_rep_remover',
    type: 'toggle',
  },
  {
    id: 'gearbox_whine',
    group: 'screen',
    title: 'Transmission Whine',
    authors: 'ropi',
    summary: 'Adds speed- and gear-linked straight-cut gearbox whine over engine audio.',
    details:
      'Synthesizes a dual-layer straight-cut transmission whine that pitches with wheel speed and pauses momentarily during upshifts.',
    whoSees: 'Only on your speakers',
    whereSet: 'Mods tab',
    settingKey: 'gearbox_whine',
    type: 'toggle',
  },
  {
    id: 'mods_on_others',
    group: 'others',
    title: 'Mods on other cars',
    authors: 'Underground 2 Revived',
    summary: 'Render other players’ Stance and Crash Damage in free roam.',
    details:
      'Controls whether other free-roam players appear with their custom wheel camber/offset and crash dents or as stock PC game meshes.',
    whoSees: 'Your screen in free roam',
    whereSet: 'Mods tab',
    settingKey: 'mods_on_others',
    type: 'choice',
    options: [
      { value: 'shown', label: 'Shown' },
      { value: 'original', label: 'Original' },
    ],
  },
  {
    id: 'stance',
    group: 'others',
    title: 'Stance',
    authors: 'Archie (AR4I)',
    summary: 'Front/rear camber (0-15°), wheel offset (-40 to +80 mm), and tire width.',
    details:
      'Adds a Stance page to the Body Shop after Rims. Saved per car in MODPARTS.DAT so stock PC saves remain compatible. Visual only; handling stays original.',
    whoSees: 'Everyone in free roam',
    whereSet: 'Mods tab & Body Shop -> Stance',
    settingKey: 'stance',
    type: 'toggle',
  },
  {
    id: 'crash_damage',
    group: 'others',
    title: 'Crash Damage',
    authors: 'Chrystian Farias (Crashing Foreign Cars)',
    summary: 'Real-time mesh denting, scratches, broken lights, and detachable parts.',
    details:
      'Dents bumpers, fenders, and doors on impact, cracks headlights, and scatters loose parts on the road. Resets at garages or race starts. Visual only.',
    whoSees: 'Players with Crash Damage on',
    whereSet: 'Mods tab',
    settingKey: 'crash_damage',
    type: 'toggle',
  },
  {
    id: 'rubberbanding',
    group: 'rules',
    title: 'Rubberbanding',
    authors: '007hacky007',
    summary: 'Controls AI catch-up power boost and leader pacing in career races.',
    details:
      'Original gives trailing AI up to +37% power and slows leaders by 15%. No boost keeps leaders waiting without impossible trailing speed. Off removes both.',
    whoSees: 'Your career races only',
    whereSet: 'Mods tab',
    settingKey: 'rubberbanding',
    type: 'choice',
    options: [
      { value: 'original', label: 'Original' },
      { value: 'no_boost', label: 'No boost' },
      { value: 'off', label: 'Off' },
    ],
  },
];

export const OUR_CHANGES_GROUPS = [
  {
    title: 'Driving',
    items: [
      { key: 'shadow_fix', text: 'Car shadow lowered to 1.5 cm above asphalt (TerminatorVasya Shadow Fix).' },
      { key: 'drift_mode', text: 'Free-roam Drift mode (X): drift physics, camera, and multiplier score anywhere in Bayview.' },
      { key: 'quickrace_limits', text: 'Quick Race supports up to 127 laps and 5 opponents (ExOpts).' },
      { key: 'eu_cars', text: 'Peugeot 106 and Vauxhall Corsa 1.8 unlocked in car lot, Quick Race, and AI pool.' },
    ],
  },
  {
    title: 'Free roam',
    items: [
      { key: 'roam_hub', text: 'Shared Bayview free roam with up to 64 visible player cars, Ghost mode, and World rooms.' },
      { key: 'plates', text: 'Custom 8-character license plates synced across free roam and photo mode.' },
      { key: 'showoff', text: 'Open hood, trunk, and doors individually while parked (O).' },
      { key: 'coop', text: 'Two-player local Split Screen & Co-op Free Roam (Add Player 2 in pause menu).' },
    ],
  },
  {
    title: 'Photos and screen',
    items: [
      { key: 'photo_mode', text: 'Free-fly & Orbit Photo Mode (F12) with 8-point clip path, shutter blur, and 4x capture.' },
      { key: 'widescreen', text: 'Native widescreen & corrected 3D proportions + 4x FSAA + Exposure/White Level sliders.' },
      { key: 'hud_hide', text: 'Hide HUD and overhead player names cleanly with F10.' },
    ],
  },
  {
    title: 'Career and garage',
    items: [
      { key: 'garage_10', text: 'Career garage expanded from 5 to 10 slots (saved alongside profile in GARAGE.DAT).' },
      { key: 'trade_car', text: 'Trade Car in crib menu refunds 80% of car + parts value.' },
      { key: 'art_factory', text: 'Japanese-exclusive Art Factory 28-34 vinyls and Special promo vinyls unlocked.' },
    ],
  },
  {
    title: 'Controls',
    items: [
      { key: 'wheels', text: 'Direct wheel & sequential shifter support (Logitech G29/G920/G923/G25/G27) plus EdgeTX RC radios.' },
      { key: 'steam_pad', text: 'WebHID Steam Controller & Steam Deck integration + browser rumble.' },
    ],
  },
  {
    title: 'Saves',
    items: [
      { key: 'cloud_saves', text: 'Zero-account passphrase-encrypted Cloud Saves (nfsu2-xyz-...) and ZIP backup/restore.' },
      { key: 'pc_compat', text: 'Stock PC savegame compatibility preserved — profiles load back into desktop NFSU2.' },
    ],
  },
];
