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
  const [crewColor, setCrewColor] = useState('#111317');

  const pending = friends.filter((f) => f.pending);
  const active = friends
    .filter((f) => !f.pending)
    .filter((f) => f.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="space-y-5">
      {/* Crews */}
      <section className="showroom-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#111317]">Clubes (Crews)</h2>
            <p className="text-[13px] text-[#5c6370] mt-0.5">
              Los miembros de tu club mantienen su distintivo visible y aparecen siempre en el minimapa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreatingCrew((v) => !v)}
            className="showroom-btn !h-9 !px-3.5 !text-[13px]"
          >
            <Plus className="w-4 h-4" /> Nuevo club
          </button>
        </div>

        {creatingCrew && (
          <form
            className="showroom-subcard p-4 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!crewName.trim() || !crewTag.trim()) return;
              onCreateCrew(crewName.trim(), crewTag.trim().toUpperCase().slice(0, 4), crewColor);
              setCrewName('');
              setCrewTag('');
              setCreatingCrew(false);
            }}
          >
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-semibold text-[#5c6370] mb-1">Nombre del club</label>
              <input
                value={crewName}
                onChange={(e) => setCrewName(e.target.value)}
                placeholder="Las Palmas Midnight"
                className="showroom-input !h-9 w-full px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5c6370] mb-1">Sigla (máx 4)</label>
              <input
                value={crewTag}
                maxLength={4}
                onChange={(e) => setCrewTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="LPM"
                className="showroom-input !h-9 w-24 px-2.5 text-[13px] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5c6370] mb-1">Color</label>
              <input
                type="color"
                value={crewColor}
                onChange={(e) => setCrewColor(e.target.value)}
                className="h-9 w-12 rounded-lg border border-[#cfd4dc] bg-white p-1 cursor-pointer"
              />
            </div>
            <button type="submit" className="showroom-btn-primary !h-9 !text-[13px]">
              Crear club
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {crews.map((crew) => (
            <div
              key={crew.id}
              className="showroom-subcard p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded text-xs font-mono font-bold text-white"
                    style={{ backgroundColor: crew.color }}
                  >
                    [{crew.tag}]
                  </span>
                  <span className="text-[15px] font-bold text-[#111317] truncate">{crew.name}</span>
                </div>
                <div className="text-[13px] text-[#5c6370] mt-1 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> {crew.members} pilotos
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleCrew(crew.id)}
                className={crew.joined ? 'showroom-btn-primary !h-8 !px-3.5 !text-[13px]' : 'showroom-btn !h-8 !px-3.5 !text-[13px]'}
              >
                {crew.joined ? 'Miembro' : 'Unirse'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Friends */}
      <section className="showroom-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#111317]">{tr(language, 'friendsCrews')}</h2>
            <p className="text-[13px] text-[#5c6370] mt-0.5">
              Hasta 250 amigos · Unirte te ubica justo detrás de su auto en ruta.
            </p>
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
              placeholder="Agregar piloto..."
              onChange={(e) => setFriendName(e.target.value)}
              className="showroom-input !h-9 w-44 px-3 text-[13px]"
            />
            <button type="submit" className="showroom-btn !h-9 !px-3.5 !text-[13px]">
              <UserPlus className="w-4 h-4" /> Agregar
            </button>
          </form>
        </div>

        {pending.length > 0 && (
          <div className="showroom-subcard p-3.5 space-y-2 border-[#111317]/20">
            <div className="text-[13px] font-bold text-[#111317]">Solicitudes pendientes ({pending.length})</div>
            {pending.map((req) => (
              <div key={req.id} className="flex items-center justify-between gap-2 text-[13px]">
                <div>
                  <span className="font-semibold text-[#111317]">{req.name}</span>
                  <span className="text-[#5c6370] ml-2">[{req.flag}] · {req.car}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAcceptFriend(req.id)}
                    className="showroom-btn-primary !h-8 !px-3 !text-xs"
                  >
                    <Check className="w-3.5 h-3.5" /> Aceptar
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveFriend(req.id)}
                    className="p-1.5 text-[#5c6370] hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-[#8b929e] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar amigos..."
            className="showroom-input !h-10 w-full pl-9 pr-3 text-[13px]"
          />
        </div>

        <div className="divide-y divide-[#eceef2]">
          {active.map((f) => (
            <div key={f.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      f.status === 'online'
                        ? 'bg-emerald-500'
                        : f.status === 'in_race'
                          ? 'bg-amber-500'
                          : 'bg-[#9ca3af]'
                    }`}
                  />
                  <span className="font-bold text-[#111317] text-[15px]">{f.name}</span>
                  <span className="px-2 py-0.5 rounded bg-[#f4f5f8] border border-[#e4e6eb] text-xs font-mono text-[#5c6370]">
                    {f.flag}
                  </span>
                  {f.discord && <span className="text-[#5c6370]">Discord: {f.discord}</span>}
                </div>
                <div className="text-[#5c6370] mt-0.5">
                  {f.car} · {f.world}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {f.status !== 'offline' && (
                  <button
                    type="button"
                    onClick={() => onJoinFriend(f.world)}
                    className="showroom-btn-primary !h-8 !px-3.5 !text-[13px]"
                  >
                    <Play className="w-3.5 h-3.5" /> Unirse
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveFriend(f.id)}
                  className="p-1.5 text-[#5c6370] hover:text-red-600 cursor-pointer"
                  title="Eliminar amigo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
