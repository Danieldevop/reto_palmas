import React, { useState } from 'react';
import { Check, Play, Plus, Search, UserPlus, Users, X } from 'lucide-react';
import type { Crew, Friend, LanguageCode } from '../types';
import { tr } from '../data/i18n';

interface FriendsCrewsPanelProps {
  language: LanguageCode;
  crews: Crew[];
  friends: Friend[];
  onToggleCrew: (id: string) => void;
  onCreateCrew: (name: string, tag: string, color: string) => void;
  onAddFriend: (name: string) => void;
  onAcceptFriend: (id: string) => void;
  onRemoveFriend: (id: string) => void;
  onJoinFriend: (world: string) => void;
}

export const FriendsCrewsPanel: React.FC<FriendsCrewsPanelProps> = ({
  language,
  crews,
  friends,
  onToggleCrew,
  onCreateCrew,
  onAddFriend,
  onAcceptFriend,
  onRemoveFriend,
  onJoinFriend,
}) => {
  const [filter, setFilter] = useState('');
  const [friendName, setFriendName] = useState('');
  const [creatingCrew, setCreatingCrew] = useState(false);
  const [crewName, setCrewName] = useState('');
  const [crewTag, setCrewTag] = useState('');
  const [crewColor, setCrewColor] = useState('#a6e22e');

  const pending = friends.filter((f) => f.pending);
  const active = friends
    .filter((f) => !f.pending)
    .filter((f) => f.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="space-y-4">
      {/* Crews */}
      <section className="nfsu2-panel p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold italic text-[#a6e22e]">Crews</h2>
            <p className="text-xs text-[#9a9f97]">
              Crew mates keep their tag colour over their car and always show on your world map.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreatingCrew((v) => !v)}
            className="nfsu2-btn !h-9 !px-3.5 !text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> New crew
          </button>
        </div>

        {creatingCrew && (
          <form
            className="rounded-lg border border-[#2c312b] bg-[#141714] p-3.5 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!crewName.trim() || !crewTag.trim()) return;
              onCreateCrew(crewName.trim(), crewTag.trim().toUpperCase().slice(0, 4), crewColor);
              setCrewName('');
              setCrewTag('');
              setCreatingCrew(false);
            }}
          >
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] text-[#9a9f97] mb-1">Crew name</label>
              <input
                value={crewName}
                onChange={(e) => setCrewName(e.target.value)}
                placeholder="Bayview Runners"
                className="h-9 w-full rounded-lg border border-[#3d443b] bg-[#0e100e] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#9a9f97] mb-1">Tag (4 max)</label>
              <input
                value={crewTag}
                maxLength={4}
                onChange={(e) => setCrewTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="BVR"
                className="h-9 w-20 rounded-lg border border-[#3d443b] bg-[#0e100e] px-2.5 text-xs font-mono text-[#ededeb] outline-none focus:border-[#a6e22e]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#9a9f97] mb-1">Colour</label>
              <input
                type="color"
                value={crewColor}
                onChange={(e) => setCrewColor(e.target.value)}
                className="h-9 w-12 rounded-lg border border-[#3d443b] bg-[#0e100e] p-1 cursor-pointer"
              />
            </div>
            <button type="submit" className="nfsu2-btn !h-9 !text-xs border-[#a6e22e] text-[#a6e22e]">
              Create
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {crews.map((crew) => (
            <div
              key={crew.id}
              className="rounded-lg border border-[#2c312b] bg-[#141714] p-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="px-1.5 py-0.5 rounded text-[11px] font-mono font-bold text-[#0e100e]"
                    style={{ backgroundColor: crew.color }}
                  >
                    [{crew.tag}]
                  </span>
                  <span className="text-sm font-semibold text-[#ededeb] truncate">{crew.name}</span>
                </div>
                <div className="text-xs text-[#9a9f97] mt-1 flex items-center gap-1">
                  <Users className="w-3 h-3" /> {crew.members} drivers
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleCrew(crew.id)}
                className={`nfsu2-btn !h-8 !px-3 !text-xs ${
                  crew.joined ? '!border-[#a6e22e] text-[#a6e22e]' : ''
                }`}
              >
                {crew.joined ? 'Joined' : 'Join'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Friends */}
      <section className="nfsu2-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold italic text-[#a6e22e]">{tr(language, 'friendsCrews')}</h2>
            <p className="text-xs text-[#9a9f97]">Up to 250 friends · Join drops you right behind their car.</p>
          </div>

          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!friendName.trim()) return;
              onAddFriend(friendName.trim().toUpperCase());
              setFriendName('');
            }}
          >
            <input
              value={friendName}
              maxLength={15}
              placeholder="Add player by name"
              onChange={(e) => setFriendName(e.target.value)}
              className="nfsu2-control !h-9 w-40 rounded-lg border border-[#3d443b] bg-[#141714] px-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
            />
            <button type="submit" className="nfsu2-btn !h-9 !px-3 !text-xs">
              <UserPlus className="w-3.5 h-3.5" /> Add
            </button>
          </form>
        </div>

        {pending.length > 0 && (
          <div className="rounded-lg border border-[#a6e22e]/50 bg-[#a6e22e]/[0.06] p-3 space-y-2">
            <div className="text-xs font-bold text-[#a6e22e]">Friend requests ({pending.length})</div>
            {pending.map((req) => (
              <div key={req.id} className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[#ededeb]">{req.name}</span>
                  <span className="text-[#9a9f97] ml-2">[{req.flag}] · {req.car}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAcceptFriend(req.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#a6e22e] text-[#0e100e] font-semibold cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveFriend(req.id)}
                    className="p-1 text-[#9a9f97] hover:text-[#f05d5e] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#9a9f97] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter friends..."
            className="nfsu2-control !h-9 w-full rounded-lg border border-[#3d443b] bg-[#141714] pl-8 pr-3 text-xs text-[#ededeb] outline-none focus:border-[#a6e22e]"
          />
        </div>

        <div className="divide-y divide-[#232722]">
          {active.map((f) => (
            <div key={f.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      f.status === 'online'
                        ? 'bg-[#a6e22e]'
                        : f.status === 'in_race'
                          ? 'bg-amber-400'
                          : 'bg-[#5c625a]'
                    }`}
                  />
                  <span className="font-semibold text-[#ededeb] text-sm">{f.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#141714] border border-[#2c312b] text-[10px] font-mono text-[#9a9f97]">
                    {f.flag}
                  </span>
                  {f.discord && <span className="text-[#9a9f97]">Discord: {f.discord}</span>}
                </div>
                <div className="text-[#9a9f97] mt-0.5">
                  {f.car} · {f.world}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {f.status !== 'offline' && (
                  <button
                    type="button"
                    onClick={() => onJoinFriend(f.world)}
                    className="nfsu2-btn !h-8 !px-3 !text-xs !border-[#a6e22e]/60 text-[#a6e22e]"
                  >
                    <Play className="w-3 h-3" /> Join
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveFriend(f.id)}
                  className="p-1.5 text-[#9a9f97] hover:text-[#f05d5e] cursor-pointer"
                  title="Remove friend"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
