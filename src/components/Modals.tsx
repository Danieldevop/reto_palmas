import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download, Trash2, X } from 'lucide-react';
import { CHANGELOG_RELEASES } from '../data/changelog';
import type { ScreenshotItem } from '../types';

export const ChangelogModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [openFixes, setOpenFixes] = useState<Record<string, boolean>>({});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={onClose}>
      <div
        className="nfsu2-panel w-full max-w-2xl max-h-[84vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2c312b]">
          <div>
            <h3 className="text-lg font-bold italic text-[#a6e22e]">Changelog</h3>
            <p className="text-xs text-[#9a9f97]">Release notes from Underground 2 Revived</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#9a9f97] hover:text-[#ededeb] hover:bg-[#222621] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6 text-sm">
          {CHANGELOG_RELEASES.map((rel) => {
            const fixesOpen = Boolean(openFixes[rel.date]);
            return (
              <div key={rel.date} className="space-y-2.5 border-b border-[#242823] pb-5 last:border-b-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#ededeb]">{rel.date}</span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#141714] border border-[#2c312b] text-[#9a9f97]">
                    {rel.commit}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#d6dad3]">
                  {rel.highlights.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="font-semibold text-[#a6e22e]">{item.area}:</span> {item.text}
                    </li>
                  ))}
                </ul>

                {rel.fixes.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setOpenFixes((prev) => ({ ...prev, [rel.date]: !prev[rel.date] }))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a9f97] hover:text-[#ededeb] cursor-pointer"
                    >
                      {fixesOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      Fixes ({rel.fixes.length})
                    </button>
                    {fixesOpen && (
                      <ul className="mt-2 pl-4 space-y-1 text-xs text-[#9a9f97] border-l border-[#2c312b]">
                        {rel.fixes.map((fix, idx) => (
                          <li key={idx}>
                            <span className="font-semibold text-[#d6dad3]">{fix.area}:</span> {fix.text}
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
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={onClose}>
    <div
      className="nfsu2-panel w-full max-w-2xl max-h-[84vh] flex flex-col overflow-hidden shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#2c312b]">
        <div>
          <h3 className="text-lg font-bold italic text-[#a6e22e]">Player&apos;s Guide &amp; Architecture</h3>
          <p className="text-xs text-[#9a9f97]">Underground 2 Revived in AI Studio</p>
        </div>
        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#9a9f97] hover:text-[#ededeb] hover:bg-[#222621] cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4 text-xs text-[#d6dad3] leading-relaxed">
        <div className="rounded-lg border border-[#a6e22e]/40 bg-[#a6e22e]/10 p-3.5 text-[#ededeb]">
          <strong>About this web environment:</strong> The full x86-to-WebAssembly recompilation pipeline requires a user-supplied PC copy of <em>SPEED2.EXE</em> (v1.2 North America, 4,800,512 bytes), ~2 GB of original game assets, and the native <code>wasi-sdk</code> + Rust server build. This web app faithfully recreates the complete <strong>Underground 2 Revived</strong> start page, bidirectional <code>settings.ini</code> studio, built-in mod suite, save/backup manager, and an interactive <strong>Bayview Free Roam Preview</strong> when you press Play.
        </div>

        <div>
          <h4 className="font-bold text-sm text-[#ededeb] mb-1">Interactive Bayview Preview Shortcuts</h4>
          <ul className="list-disc pl-5 space-y-1 text-[#9a9f97]">
            <li><strong>Arrows / W A S D</strong>: Drive &amp; steer around Bayview streets</li>
            <li><strong>Alt / Space</strong>: Nitrous boost &amp; handbrake drift</li>
            <li><strong>X</strong>: Toggle Free-Roam Drift Mode with live multiplier score</li>
            <li><strong>G</strong>: Toggle Headlights &amp; High Beam</li>
            <li><strong>O</strong>: Open/close Hood, Trunk, and Doors while parked</li>
            <li><strong>N</strong>: Sound selected horn (with real Web Audio synthesis)</li>
            <li><strong>F8 / F9 / F10 / F12</strong>: Cycle Telemetry overlay, Page menu, Hide HUD, or Snap Photo to Saves</li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-sm text-[#ededeb] mb-1">Save &amp; Settings Compatibility</h4>
          <p className="text-[#9a9f97]">
            All settings export cleanly to <code>settings.ini</code> format compatible with the C/WASM runtime and native macOS port. Your profiles, stance setups, crews, and captured F12 screenshots persist in browser storage and can be exported/restored as JSON backups.
          </p>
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
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" onClick={onClose}>
    <div className="nfsu2-panel max-w-4xl w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2c312b]">
        <div className="text-xs">
          <span className="font-semibold text-[#ededeb]">{item.car}</span>
          <span className="text-[#9a9f97] ml-2">· {item.location} · {item.createdAt}</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={item.dataUrl}
            download={`nfsu2-${item.id}.png`}
            className="nfsu2-btn !h-8 !px-3 !text-xs"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </a>
          <button
            type="button"
            onClick={() => {
              onDelete(item.id);
              onClose();
            }}
            className="nfsu2-btn !h-8 !px-3 !text-xs text-[#f05d5e]"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
          <button type="button" onClick={onClose} className="p-1 text-[#9a9f97] hover:text-[#ededeb] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
      <img src={item.dataUrl} alt={item.car} className="w-full max-h-[75vh] object-contain bg-black" />
    </div>
  </div>
);
