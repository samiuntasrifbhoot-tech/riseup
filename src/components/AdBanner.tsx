/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ExternalLink, Info, Sparkles, X } from 'lucide-react';

interface Props {
  adSlotId?: string;
  adSenseClientId?: string;
  isPremium?: boolean;
  onOpenAdSettings?: () => void;
  className?: string;
}

export const AdBanner: React.FC<Props> = ({
  adSlotId = 'default_bottom_banner',
  adSenseClientId,
  isPremium = false,
  onOpenAdSettings,
  className = '',
}) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  // If user paid for ad-free premium or dismissed this session
  if (isPremium || isDismissed) {
    return null;
  }

  return (
    <div
      className={`relative w-full max-w-md mx-auto px-4 py-1.5 transition-all duration-200 select-none ${className}`}
      data-ad-slot={adSlotId}
    >
      <div className="relative rounded-2xl bg-gradient-to-r from-[#0d162e] via-[#111f42] to-[#0c1630] border border-cyan-500/20 p-2.5 shadow-lg shadow-black/40 overflow-hidden flex items-center justify-between gap-3">
        {/* Subtle decorative glow */}
        <div className="absolute -left-6 -top-6 w-16 h-16 rounded-full bg-cyan-500/10 blur-xl pointer-events-none" />

        {/* Sponsor Content / Ad Unit */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500/20 to-orange-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30">
                Ad
              </span>
              <span className="text-xs font-bold text-white truncate">
                Morning Boost & Productivity
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate mt-0.5">
              Supercharge your morning focus with smarter wake routines.
            </p>
          </div>
        </div>

        {/* Action & Info Trigger */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowInfo(!showInfo)}
            title="Ad Transparency & Privacy"
            className="p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            title="Close this ad"
            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Info Popover for Google Play & AdSense Compliance */}
      {showInfo && (
        <div className="mt-1.5 p-3 rounded-xl bg-[#090f20] border border-cyan-500/30 text-[11px] text-slate-300 space-y-2 animate-in fade-in duration-150">
          <div className="flex items-center justify-between font-bold text-white">
            <span>Google AdSense / Play Partner Ad</span>
            <button
              onClick={() => setShowInfo(false)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          <p className="text-slate-400 leading-relaxed">
            This ad slot helps keep <strong>RiseUp</strong> 100% free with unlimited wake-up challenges. Ads comply with Google Play Developer Policy.
          </p>
          {onOpenAdSettings && (
            <button
              type="button"
              onClick={() => {
                setShowInfo(false);
                onOpenAdSettings();
              }}
              className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
            >
              <span>Manage Ad Preferences & Remove Ads</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
