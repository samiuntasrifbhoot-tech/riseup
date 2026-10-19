/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  DollarSign,
  Download,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Lock,
  Play,
  Shield,
  Smartphone,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  X,
} from 'lucide-react';
import { AppSettings } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
}

export const PlayStoreAdSettingsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'ads' | 'playstore' | 'privacy'>('ads');
  const [clientIdInput, setClientIdInput] = useState(settings.adSenseClientId || 'ca-pub-test');
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

  if (!isOpen) return null;

  const handleSaveAds = () => {
    onUpdateSettings({
      adSenseClientId: clientIdInput.trim() || 'ca-pub-test',
      enableAds: settings.enableAds,
    });
    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl bg-[#0c1428] border border-cyan-500/30 p-5 shadow-2xl text-slate-100 flex flex-col max-h-[90vh] overflow-y-auto">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 font-black">
              <Smartphone className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Play Store & Monetization</h3>
              <p className="text-[10px] text-slate-400">Google AdSense, AdMob & TWA Publish Guide</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tab Pills */}
        <div className="flex p-1 rounded-2xl bg-slate-900 border border-slate-800 mt-3 mb-4">
          {[
            { id: 'ads', label: 'AdSense / Ads', icon: <DollarSign className="w-3.5 h-3.5" /> },
            { id: 'playstore', label: 'Play Store APK', icon: <Globe className="w-3.5 h-3.5" /> },
            { id: 'privacy', label: 'Privacy & Policy', icon: <Shield className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as 'ads' | 'playstore' | 'privacy')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                activeSubTab === tab.id
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: AdSense & AdMob Configuration */}
        {activeSubTab === 'ads' && (
          <div className="space-y-4">
            {/* Enable/Disable Ads Toggle */}
            <div className="p-4 rounded-2xl bg-[#111a33] border border-cyan-500/20 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">Display Monetization Ads</span>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Show banner ads and post-mission interstitials to earn revenue.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ enableAds: !settings.enableAds })}
                className={`w-12 h-6.5 rounded-full p-1 transition-colors relative ${
                  settings.enableAds ? 'bg-cyan-400' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-4.5 h-4.5 rounded-full bg-slate-950 transition-transform ${
                    settings.enableAds ? 'translate-x-5.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* AdSense Publisher Client ID */}
            <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-200">
                  Google AdSense / AdMob Client ID
                </label>
                <span className="text-[10px] text-cyan-400 font-mono">
                  {clientIdInput === 'ca-pub-test' ? 'TEST MODE' : 'LIVE'}
                </span>
              </div>
              <input
                type="text"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                placeholder="ca-pub-1234567890123456"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
              <p className="text-[10px] text-slate-400">
                Enter your Google AdSense Publisher ID (e.g. <code>ca-pub-XXXXX</code>). Keep <code>ca-pub-test</code> during development to avoid policy strikes.
              </p>
            </div>

            {/* Ad Units Summary */}
            <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-2.5">
              <span className="text-xs font-bold text-white block">Active Revenue Placements</span>
              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Bottom Adaptive Banner
                  </span>
                  <span className="text-[10px] text-slate-400">Dashboard & Sleep</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    Post-Mission Interstitial (5s)
                  </span>
                  <span className="text-[10px] text-slate-400">Upon Wake-up Success</span>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <button
              type="button"
              onClick={handleSaveAds}
              className="w-full py-3 rounded-2xl bg-cyan-400 hover:bg-cyan-300 active:scale-98 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-400/20 transition flex items-center justify-center gap-2"
            >
              {showSavedFeedback ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Settings Saved!</span>
                </>
              ) : (
                <span>Save Ad Settings</span>
              )}
            </button>
          </div>
        )}

        {/* TAB 2: Play Store Publication Instructions */}
        {activeSubTab === 'playstore' && (
          <div className="space-y-3.5 text-xs text-slate-300">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-950/40 to-blue-950/40 border border-cyan-500/30 space-y-2">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                <Smartphone className="w-4 h-4" />
                <span>Google Play Store (TWA / Capacitor)</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                RiseUp is built as an installable, 100% offline-resilient Web Application with Web App Manifest, Service Worker, and Audio Context keep-alive. You can package it for Google Play using <strong>Bubblewrap (TWA)</strong> or <strong>Capacitor</strong> in 3 simple steps:
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-[10px]">1</span>
                  <span>Install Bubblewrap CLI</span>
                </div>
                <code className="block p-2 rounded-lg bg-slate-950 text-cyan-300 text-[10px] font-mono">
                  npm i -g @bubblewrap/cli
                </code>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-[10px]">2</span>
                  <span>Initialize Android Project</span>
                </div>
                <code className="block p-2 rounded-lg bg-slate-950 text-cyan-300 text-[10px] font-mono">
                  bubblewrap init --manifest=https://your-domain.app/manifest.webmanifest
                </code>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-[10px]">3</span>
                  <span>Build Android App Bundle (.aab)</span>
                </div>
                <code className="block p-2 rounded-lg bg-slate-950 text-cyan-300 text-[10px] font-mono">
                  bubblewrap build
                </code>
                <p className="text-[10px] text-slate-400 mt-1">
                  Upload the generated <code>app-release-bundle.aab</code> directly to Google Play Console!
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] leading-relaxed">
              <strong>Play Store Checklist:</strong> Ensure you link your Digital Asset Links (<code>.well-known/assetlinks.json</code>) to eliminate the browser address bar for a 100% native Android experience.
            </div>
          </div>
        )}

        {/* TAB 3: Privacy Policy & Developer Terms */}
        {activeSubTab === 'privacy' && (
          <div className="space-y-3.5 text-xs text-slate-300">
            <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-2">
              <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-cyan-400" />
                <span>Google Play Privacy Policy & Data Safety</span>
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Required for Google Play Store approval and AdSense compliance.
              </p>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-[11px] text-slate-400 leading-relaxed border border-slate-800 p-3 rounded-2xl bg-slate-900/60">
              <p className="text-white font-semibold">1. Camera & Photos</p>
              <p>
                Camera access is used strictly on-device for the Place Photo and AI Object Recognition wake-up missions. No photos or video frames are transmitted to external servers without user intent.
              </p>

              <p className="text-white font-semibold pt-1">2. Microphone & Voice</p>
              <p>
                Microphone access is used strictly for recording custom personal alarm tones and real-time wake-up alertness verification.
              </p>

              <p className="text-white font-semibold pt-1">3. Motion & Accelerometer</p>
              <p>
                Device motion sensors are monitored in real time during active ringing to count steps and squat repetitions.
              </p>

              <p className="text-white font-semibold pt-1">4. Advertising & AdSense</p>
              <p>
                Third-party vendors, including Google, use cookies and advertising identifiers to serve ads based on prior app visits. Users may opt out via Google Ads Settings.
              </p>

              <p className="text-white font-semibold pt-1">5. Developer Contact</p>
              <p>
                Developer email: <code className="text-cyan-300">tanjimtanha908@gmail.com</code>
              </p>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>Status: Play Store & AdSense Compliant</span>
              <span className="text-cyan-400 font-semibold">Version 1.2.0</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
