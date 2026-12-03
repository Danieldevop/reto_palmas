export interface ChangelogEntry {
  date: string;
  commit: string;
  highlights: { area: string; text: string }[];
  fixes: { area: string; text: string }[];
}

export const CHANGELOG_RELEASES: ChangelogEntry[] = [
  {
    date: '2026-11-08',
    commit: '314555b',
    highlights: [
      { area: 'Free roam', text: 'Your own license plate (up to 8 letters and digits, Settings -> Online), seen by everyone in free roam.' },
      { area: 'Mods', text: "Stance, Archie (AR4I)'s mod: each car's camber, wheel offset and tire width in the Body Shop (off by default)." },
      { area: 'Mods', text: "Crash Damage, Chrystian Farias's Crashing Foreign Cars: dents, scratches and lost parts, looks only (off by default)." },
      { area: 'Mods', text: "HQ Vinyls & Doorlines, AdrienShadow's mod: sharper vinyls on a computer." },
      { area: 'Mods', text: "Rubberbanding, by 007hacky007: the career races' catch-up as original, No boost or Off." },
      { area: 'Mods', text: "Transmission Whine, ropi's mod: NFS Carbon's gearbox whine (off by default)." },
      { area: 'Free roam', text: "Join in Friends takes you right behind your friend's car; Tracks in F9 lets you drive race tracks with others." },
      { area: 'Graphics', text: 'Anti-aliasing for smoother edges and sharper roads/buildings at an angle on a computer.' },
    ],
    fixes: [
      { area: 'Free roam', text: "Fixed error 134 at a race's results or in a busy free roam." },
      { area: 'Dyno', text: 'Setups are kept even with autosave off.' },
      { area: 'Cameras', text: 'Your view comes back cleanly after a drift race.' },
      { area: 'Saves', text: 'Art Factory 28 to 34 vinyls are kept beside your profile.' },
    ],
  },
  {
    date: '2026-11-07',
    commit: 'b58448b',
    highlights: [
      { area: 'Free roam', text: 'Pick a world in F9 or on the start page with live player counts: Main world, World 1 to 4, or a custom room.' },
      { area: 'Page menu', text: 'Controls open directly inside the F9 menu alongside Crews and Friends.' },
      { area: 'Free roam', text: 'Clear diagnostics when other players cannot be reached.' },
    ],
    fixes: [
      { area: 'Free roam', text: 'Fixed memory access out of bounds crash when cars with Art Factory vinyls stream in.' },
      { area: 'Car Specialties', text: 'Stock gauges can be picked again, and Trunk Audio keeps your place in the list.' },
    ],
  },
  {
    date: '2026-11-06',
    commit: 'b3be4d1',
    highlights: [
      { area: 'Mods', text: 'GPS Distance: shows distance to your destination under the GPS arrow in your Speedometer Units.' },
      { area: 'Friends', text: 'Up to 250 friends with in-game requests inside F9 and Crew invitations.' },
      { area: 'Start page', text: 'Lime indicator dot on Friends & crews when requests or messages wait.' },
    ],
    fixes: [
      { area: 'Garage', text: 'Split Screen no longer locks career slots 6 to 10.' },
      { area: 'Keyboard', text: 'Alt, Shift and Ctrl work in Firefox with privacy protection on; AltGr no longer shifts down.' },
    ],
  },
];
