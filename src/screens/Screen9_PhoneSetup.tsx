/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlarmClock,
  BatteryCharging,
  Bell,
  CheckCircle2,
  ChevronLeft,
  CircleAlert,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  checkPhoneSetup,
  isNativeAndroid,
  openAppDetailsSettings,
  openBatteryOptimizationSettings,
  openExactAlarmSettings,
  openNotificationSettings,
  PhoneSetupStatus,
} from '../utils/nativeAlarmBridge';

interface Props {
  onBack: () => void;
  onDone: () => void;
}

/**
 * "ফোন সেটআপ" — the checklist that makes alarms actually ring.
 *
 * On Tasrif's Symphony Z60 (Android 12) NO third-party alarm app rings —
 * not Alarmy, not RiseUp — only the pre-installed system Google Clock.
 * The reason is device-level: the phone's battery saver kills background
 * apps, and the system Clock is exempt by the phone maker. RiseUp already
 * schedules with setAlarmClock() (exempt from Doze), but that is not
 * enough if the app itself is battery-optimized away. This screen detects
 * each readiness state where Android allows it and guides the fix in
 * simple Bengali; background activity cannot be detected, so it shows
 * short manual steps instead.
 */
export const Screen9_PhoneSetup: React.FC<Props> = ({ onBack, onDone }) => {
  const [isNative] = useState(() => isNativeAndroid());
  const [status, setStatus] = useState<PhoneSetupStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [fixing, setFixing] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const s = await checkPhoneSetup();
    setStatus(s);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Re-check when the user comes back from system Settings.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const readyCount = status
    ? [status.batteryExempt, status.exactAlarm, status.notificationsEnabled].filter(Boolean).length
    : 0;
  const allReady = status?.allReady === true;

  const runFix = async (key: string, fn: () => Promise<void>) => {
    setFixing(key);
    try {
      await fn();
    } finally {
      setFixing(null);
      // The system settings page opens on top; re-check when we return.
      setTimeout(() => refresh(), 1200);
    }
  };

  return (
    <div className="flex flex-col pb-24 text-slate-100">
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-800/80">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/60 transition"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h2 className="text-base font-bold text-white">ফোন সেটআপ</h2>
        <button
          onClick={refresh}
          title="আবার যাচাই করুন"
          className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/60 transition"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="px-5 space-y-4 mt-3">
        {/* Why other alarm apps don't ring on this phone */}
        <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/40 space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-300 text-sm">
            <CircleAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <span>কেন অন্য অ্যালার্ম অ্যাপ এই ফোনে বাজে না?</span>
          </div>
          <p className="text-xs leading-relaxed text-amber-100/90">
            তোমার ফোন (Symphony Z60) ব্যাটারি বাঁচাতে ব্যাকগ্রাউন্ডে চলা অ্যাপ বন্ধ করে দেয়। ফোনের
            নিজের Google Clock অ্যাপটা ফোন কোম্পানি আগে থেকেই ছাড় দিয়ে রেখেছে, তাই শুধু ওটাই
            বাজে — Alarmy বা RiseUp-এর মতো অন্য কোনো অ্যাপ বাজে না। নিচের ৪টা ধাপ ঠিক করলে
            RiseUp-কেও ফোন ছাড় দেবে, তখন লক থাকলেও অ্যালার্ম ঠিক সময়ে বাজবে।
          </p>
        </div>

        {/* Progress */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-cyan-500/25 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-white">
              {loading
                ? 'যাচাই করা হচ্ছে…'
                : allReady
                ? 'সব ঠিক আছে! 🎉'
                : isNative
                ? `${readyCount} / ৩টি ঠিক আছে`
                : 'হাতে করে ৪টি ধাপ করুন'}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {allReady
                ? 'তোমার অ্যালার্ম এখন লক থাকলেও বাজবে।'
                : 'লাল ধাপগুলো ঠিক করলেই অ্যালার্ম মিস হবে না।'}
            </p>
          </div>
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              allReady ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/15 text-amber-400'
            }`}
          >
            {allReady ? <ShieldCheck className="w-6 h-6" /> : <Smartphone className="w-6 h-6" />}
          </div>
        </div>

        {/* 1. Battery optimization — the big one */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                <BatteryCharging className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">১. ব্যাটারি অপটিমাইজেশন বন্ধ করুন</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                  RiseUp-কে ব্যাটারি সেভারের হাত থেকে ছাড় দিতে হবে — এটাই আসল সমস্যা। Settings
                  → Apps → RiseUp → Battery → <strong className="text-slate-200">Unrestricted</strong>{' '}
                  সিলেক্ট করুন।
                </p>
              </div>
            </div>
            {status?.batteryExempt ? (
              <span className="shrink-0 flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" /> ঠিক আছে
              </span>
            ) : (
              <button
                onClick={() => runFix('battery', openBatteryOptimizationSettings)}
                className="shrink-0 px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold shadow-md shadow-rose-500/20 active:scale-95 transition"
              >
                {fixing === 'battery' ? 'খুলছি…' : 'ঠিক করুন'}
              </button>
            )}
          </div>
          {!status?.batteryExempt && (
            <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
              ⚠️ এই ধাপটা না করলে ফোন রাতে RiseUp বন্ধ করে দেবে, অ্যালার্ম বাজবে না।
            </p>
          )}
        </div>

        {/* 2. Exact alarm permission */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
                <AlarmClock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">২. সঠিক সময়ের অ্যালার্ম চালু করুন</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                  Android 12-এ "Alarms &amp; reminders" পারমিশন লাগে, নাহলে অ্যালার্ম ঠিক সময়ে না
                  বেজে কয়েক মিনিট দেরিতে বাজতে পারে।
                </p>
              </div>
            </div>
            {status?.exactAlarm ? (
              <span className="shrink-0 flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" /> ঠিক আছে
              </span>
            ) : (
              <button
                onClick={() => runFix('exact', openExactAlarmSettings)}
                className="shrink-0 px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold shadow-md shadow-rose-500/20 active:scale-95 transition"
              >
                {fixing === 'exact' ? 'খুলছি…' : 'ঠিক করুন'}
              </button>
            )}
          </div>
        </div>

        {/* 3. Notifications */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">৩. নোটিফিকেশন চালু করুন</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                  অ্যালার্ম বাজার সময় লক স্ক্রিনে RiseUp-এর নোটিফিকেশন দেখাতে নোটিফিকেশন চালু
                  থাকতে হবে।
                </p>
              </div>
            </div>
            {status?.notificationsEnabled ? (
              <span className="shrink-0 flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" /> ঠিক আছে
              </span>
            ) : (
              <button
                onClick={() => runFix('notif', openNotificationSettings)}
                className="shrink-0 px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold shadow-md shadow-rose-500/20 active:scale-95 transition"
              >
                {fixing === 'notif' ? 'খুলছি…' : 'ঠিক করুন'}
              </button>
            )}
          </div>
        </div>

        {/* 4. Background activity — manual steps (cannot be detected) */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">৪. ব্যাকগ্রাউন্ডে চলতে দিন</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                ফোন এটা নিজে থেকে জানাতে পারে না, তাই হাতে করে করুন:
              </p>
              <ol className="text-[11px] text-slate-300 leading-relaxed mt-2 space-y-1 list-decimal list-inside">
                <li>নিচের বোতামে চেপে RiseUp-এর App info খুলুন</li>
                <li>
                  <strong className="text-white">Battery → Unrestricted</strong> সিলেক্ট করুন
                </li>
                <li>
                  <strong className="text-white">"Allow background activity"</strong> চালু আছে কি
                  না দেখুন
                </li>
                <li>ফোনে "Auto-start" নামে কিছু থাকলে সেটাও চালু করুন</li>
              </ol>
            </div>
          </div>
          <button
            onClick={() => runFix('appinfo', openAppDetailsSettings)}
            className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold border border-slate-700 active:scale-[0.98] transition"
          >
            {fixing === 'appinfo' ? 'খুলছি…' : 'App info খুলুন'}
          </button>
        </div>

        {/* Done */}
        <div className="pt-1">
          <button
            onClick={onDone}
            className={`w-full py-4 rounded-2xl font-black text-base shadow-xl active:scale-[0.98] transition flex items-center justify-center gap-2 ${
              allReady
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/25'
                : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-cyan-400/20'
            }`}
          >
            {allReady ? '✅ সব ঠিক আছে — ড্যাশবোর্ডে যান' : 'পরে করব — ড্যাশবোর্ডে যান'}
          </button>
          {!allReady && (
            <p className="text-[11px] text-slate-400 text-center mt-2 leading-relaxed">
              লাল ধাপগুলো বাকি থাকলে অ্যালার্ম মিস হতে পারে। যেকোনো সময় Settings → ফোন সেটআপ
              থেকে আবার আসতে পারবেন।
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
