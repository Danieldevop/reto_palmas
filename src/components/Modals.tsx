import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download, Trash2, X } from 'lucide-react';
import { CHANGELOG_RELEASES } from '../data/changelog';
import type { ScreenshotItem } from '../types';

export const ChangelogModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [openFixes, setOpenFixes] = useState<Record<string, boolean>>({});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111317]/60 p-4" onClick={onClose}>
      <div
        className="showroom-card w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e4e6eb]">
          <div>
            <h3 className="text-xl font-bold tracking-tight text-[#111317]">Historial de cambios</h3>
            <p className="text-[13px] text-[#5c6370]">Notas de versión del Showroom y Av. Las Palmas</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5c6370] hover:text-[#111317] hover:bg-[#f4f5f8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {CHANGELOG_RELEASES.map((rel) => {
            const fixesOpen = Boolean(openFixes[rel.date]);
            return (
              <div key={rel.date} className="space-y-2.5 border-b border-[#eceef2] pb-5 last:border-b-0 last:pb-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-base text-[#111317]">{rel.date}</span>
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-[#f4f5f8] border border-[#e4e6eb] text-[#5c6370]">
                    {rel.commit}
                  </span>
                </div>
                <ul className="space-y-1.5 text-[13px] text-[#374151]">
                  {rel.highlights.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="font-semibold text-[#111317]">{item.area}:</span> {item.text}
                    </li>
                  ))}
                </ul>

                {rel.fixes.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setOpenFixes((prev) => ({ ...prev, [rel.date]: !prev[rel.date] }))}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#5c6370] hover:text-[#111317] cursor-pointer"
                    >
                      {fixesOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      Correcciones ({rel.fixes.length})
                    </button>
                    {fixesOpen && (
                      <ul className="mt-2 pl-4 space-y-1 text-[13px] text-[#5c6370] border-l-2 border-[#e4e6eb]">
                        {rel.fixes.map((fix, idx) => (
                          <li key={idx}>
                            <span className="font-semibold text-[#111317]">{fix.area}:</span> {fix.text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const GuideModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111317]/60 p-4" onClick={onClose}>
    <div
      className="showroom-card w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#e4e6eb]">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-[#111317]">Guía de conducción y modelos .GLB</h3>
          <p className="text-[13px] text-[#5c6370]">Showroom 3D y recorrido de 13.2 km por Av. Las Palmas</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-lg text-[#5c6370] hover:text-[#111317] hover:bg-[#f4f5f8] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-6 overflow-y-auto space-y-5 text-[14px] text-[#374151] leading-relaxed">
        <div className="showroom-subcard p-4 text-[#111317]">
          <strong>Modelos 3D personalizados (.GLB / .GLTF):</strong> Sube cualquier vehículo desde el panel lateral o el botón <strong>Subir .GLB</strong>. El cargador escala automáticamente el chasis al tamaño de pista y lo guarda en este navegador; si el modelo aparece mirando de lado, usa <strong>Rotar 90°</strong> para alinearlo.
        </div>

        <div>
          <h4 className="font-bold text-base text-[#111317] mb-2">Atajos en Av. Las Palmas</h4>
          <ul className="list-disc pl-5 space-y-1.5 text-[13px] text-[#4b5260]">
            <li><strong>Flechas / W A S D</strong>: Acelerar, frenar y girar</li>
            <li><strong>Alt / Shift</strong>: Inyección de Nitro (NOS)</li>
            <li><strong>Espacio / X</strong>: Freno de mano y Modo Drift con multiplicador</li>
            <li><strong>Q</strong>: Activar Speedbreaker (cámara lenta de precisión en curvas)</li>
            <li><strong>C / B</strong>: Cambiar cámara (Exterior, Capó, Parachoques) y mirar atrás</li>
            <li><strong>G / O / N</strong>: Luces altas, abrir capó/puertas en reposo y sonar bocina</li>
            <li><strong>F8 / F9 / F10 / F12</strong>: FPS, Menú de pausa, Ocultar HUD o Captura PNG</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
);

export const ScreenshotModal: React.FC<{
  item: ScreenshotItem;
  onClose: () => void;
  onDelete: (id: string) => void;
}> = ({ item, onClose, onDelete }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111317]/75 p-4" onClick={onClose}>
    <div className="showroom-card max-w-4xl w-full overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e4e6eb]">
        <div className="text-[13px]">
          <span className="font-bold text-[#111317]">{item.car}</span>
          <span className="text-[#5c6370] ml-2">· {item.location} · {item.createdAt}</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={item.dataUrl}
            download={`laspalmas-${item.id}.png`}
            className="showroom-btn !h-8 !px-3 !text-xs"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </a>
          <button
            type="button"
            onClick={() => {
              onDelete(item.id);
              onClose();
            }}
            className="showroom-btn !h-8 !px-3 !text-xs !text-red-600"
          >
            <Trash2 className="w-3.5 h-3.5" /> Eliminar
          </button>
          <button type="button" onClick={onClose} className="p-1.5 text-[#5c6370] hover:text-[#111317] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
      <img src={item.dataUrl} alt={item.car} className="w-full max-h-[75vh] object-contain bg-black" />
    </div>
  </div>
);
