/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, BatteryCharging, CheckCircle, ShieldAlert, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const AndroidLimitationModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#0f172a] border border-cyan-500/30 rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold text-base">
            <ShieldAlert className="w-5 h-5 text-cyan-400" />
            <span>অ্যালার্ম ১০০% নিশ্চিত করার উপায়</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs leading-relaxed text-slate-300">
          {/* Bengali Alert Box */}
          <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-300 text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              <span>মোবাইলে এলার্ম কেন বন্ধ থাকে বা মিস হয়?</span>
            </div>
            <p className="text-amber-100/90 text-xs">
              অ্যান্ড্রয়েড ফোন লক বা স্লিপ মোডে গেলে ব্যাটারি বাঁচানোর জন্য <strong>Android Doze Mode</strong> ব্রাউজারের জাভাস্ক্রিপ্ট এবং ব্যাকগ্রাউন্ড টাইমার সাময়িকভাবে পজ করে দেয়। অ্যালার্মি (Alarmy) অ্যাপটি গুগল প্লে স্টোরের নেটিভ অ্যান্ড্রয়েড অ্যাপ হওয়ায় সিস্টেমের <code>AlarmManager</code> হার্ডওয়্যার ক্লক ব্যবহার করে কাজ করে।
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wide">
              <CheckCircle className="w-4 h-4 text-cyan-400" /> এই অ্যাপে ১০০% নিশ্চিত অ্যালার্ম পাওয়ার ৩টি উপায়:
            </h4>
            <ul className="space-y-2.5 list-none">
              <li className="p-3 rounded-2xl bg-slate-800/80 border border-indigo-500/30 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-black flex items-center justify-center shrink-0 text-xs">১</span>
                <div>
                  <strong className="text-cyan-300 block text-xs">বেডসাইড নাইট মোড (Bedside Clock Mode) ব্যবহার করুন:</strong>
                  <p className="text-slate-300 mt-1 text-[11px] leading-relaxed">
                    রাতে ঘুমানোর সময় ফোনটি চার্জে লাগিয়ে ড্যাশবোর্ডের <strong>"Bedside Nightstand Mode"</strong> অন করে রাখুন। এতে ওলেড স্ক্রিন অতি মৃদু আলোতে অন থাকবে, ফোন স্লিপে যাবে না এবং সকালের অ্যালার্ম ১০০% সময়মতো ফুল সাউন্ডে বাজবে!
                  </p>
                </div>
              </li>

              <li className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-black flex items-center justify-center shrink-0 text-xs">২</span>
                <div>
                  <strong className="text-white block text-xs">অ্যান্ড্রয়েড ব্যাটারি অপটিমাইজেশন অফ করুন:</strong>
                  <p className="text-slate-300 mt-1 text-[11px] leading-relaxed">
                    ফোনের Settings &gt; Apps &gt; Chrome/RiseUp &gt; Battery &gt; <strong>&quot;Unrestricted&quot; (কোনো সীমাবদ্ধতা নেই)</strong> সিলেক্ট করুন, যাতে অ্যান্ড্রয়েড ব্যাকগ্রাউন্ডে প্রসেস বন্ধ না করে।
                  </p>
                </div>
              </li>

              <li className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-black flex items-center justify-center shrink-0 text-xs">৩</span>
                <div>
                  <strong className="text-white block text-xs flex items-center gap-1">
                    <BatteryCharging className="w-3.5 h-3.5 text-cyan-400" /> হোম স্ক্রিনে ইনস্টল ও সাউন্ড আনলক:
                  </strong>
                  <p className="text-slate-300 mt-1 text-[11px] leading-relaxed">
                    অ্যাপটি ইনস্টল করার পর একবার স্ক্রিনে টাচ করে অডিও অ্যাক্টিভ করুন এবং নিচে দেওয়া <strong>&quot;টেস্ট রিং&quot;</strong> বাটনে চাপ দিয়ে সাউন্ড ঠিকমতো বাজে কিনা পরীক্ষা করে নিন।
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="p-3 rounded-2xl bg-[#111a33] border border-cyan-500/30 text-cyan-200">
            <span className="text-white font-bold block text-xs">গুগল প্লে-স্টোর রিলিজ (Capacitor/TWA):</span>
            <p className="mt-1 text-[11px] text-slate-300 leading-relaxed">
              প্লে স্টোরে অ্যালার্মির মতো হুবহু ব্যাকগ্রাউন্ড রিংগিংয়ের জন্য অ্যাপটির Capacitor Android কনফিগারেশন তৈরি করা আছে। এটি দিয়ে একটি অ্যান্ড্রয়েড APK বিল্ড করলে ফোনের সিস্টেম AlarmManager দিয়ে সম্পূর্ণ নিশ্চিন্তে বাজবে।
            </p>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/25 active:scale-[0.98] transition"
          >
            বুঝেছি, ধন্যবাদ
          </button>
        </div>
      </div>
    </div>
  );
};
