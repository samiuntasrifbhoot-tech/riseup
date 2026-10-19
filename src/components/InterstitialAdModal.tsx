/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, ChevronRight, ExternalLink, Flame, Sparkles, Volume2, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onDismiss: () => void;
  alarmLabel?: string;
  missionsCount?: number;
}

export const InterstitialAdModal: React.FC<Props> = ({
  isOpen,
  onDismiss,
  alarmLabel = 'Morning Alarm',
  missionsCount = 1,
}) => {
  const [countdown, setCountdown] = useState(5);
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(5);
      setCanSkip(false);
      return;
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm rounded-3xl bg-[#0c1429] border border-cyan-500/30 p-5 shadow-2xl text-slate-100 flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Top Header with Sponsor Tag & Skip Button */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
              Sponsor Message
            </span>
            <span className="text-[11px] text-slate-400">Play Store Ad</span>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
              canSkip
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-md shadow-cyan-500/30'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {canSkip ? (
              <>
                <span>Skip Ad</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <span>Skip in {countdown}s</span>
            )}
          </button>
        </div>

        {/* Morning Victory Badge */}
        <div className="pt-4 pb-3 text-center space-y-1.5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30 text-white animate-bounce">
            <Award className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-white">Good Morning! ঘুম ভেঙেছে!</h3>
          <p className="text-xs text-cyan-300 font-medium">
            {missionsCount > 1
              ? `অভিনন্দন! আপনি সফলভাবে ${missionsCount}টি চ্যালেঞ্জ সম্পূর্ণ করেছেন।`
              : 'অভিনন্দন! আপনি সকালের মিশন সফলভাবে সম্পন্ন করেছেন।'}
          </p>
        </div>

        {/* Ad Body Card (Compliant Interstitial Placement) */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#121c38] to-[#0a1226] border border-cyan-500/20 space-y-3 my-2">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Featured Sponsor
              </span>
              <h4 className="text-sm font-bold text-white">
                Start Your Morning Energized
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Discover high-protein morning breakfast recipes and 10-minute focus routines to conquer your workday with zero brain fog.
              </p>
            </div>
          </div>

          {/* Visual Showcase Card */}
          <div className="h-28 rounded-xl bg-gradient-to-r from-cyan-900/40 via-blue-900/40 to-purple-900/40 border border-white/10 flex flex-col items-center justify-center p-3 text-center">
            <Flame className="w-8 h-8 text-amber-400 mb-1" />
            <span className="text-xs font-black text-white">Daily Consistency Streak: 7 Days</span>
            <span className="text-[10px] text-cyan-200 mt-0.5">Top 5% Early Riser in your region</span>
          </div>

          <a
            href="https://play.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105 active:scale-95 transition text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20"
          >
            <span>Learn More & Explore Sponsor</span>
            <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
          </a>
        </div>

        {/* Bottom Continue Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full py-3.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 active:scale-98 text-slate-950 font-black text-sm shadow-xl shadow-cyan-400/25 transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[3]" />
            <span>Continue to App (ড্যাশবোর্ডে যান)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
