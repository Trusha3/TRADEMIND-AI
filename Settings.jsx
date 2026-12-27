import React, { useState } from 'react';
import { Settings as SettingsIcon, RotateCcw, Save, KeyRound } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, setUser, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [status, setStatus] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    setStatus('');
    try {
      const updated = await api.put('/api/auth/profile', { full_name: fullName, username });
      setUser(updated);
      setStatus('Profile updated successfully.');
    } catch (err) {
      setStatus(err.message);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setStatus('');
    try {
      await api.put('/api/auth/password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setStatus('Password updated successfully.');
    } catch (err) {
      setStatus(err.message);
    }
  };

  const resetPaperBalance = async () => {
    setStatus('');
    await api.post('/api/trading/reset');
    await refreshUser();
    setStatus('Paper trading account reset to $100,000.00.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-sky-400" /> Account & Platform Settings
        </h2>
        <p className="text-sm text-slate-400">Manage your profile, security credentials, and paper balance</p>
      </div>

      {status && (
        <div className="glass-card rounded-xl px-4 py-3 text-sm text-sky-300 border-sky-500/40">
          {status}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={saveProfile} className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">Profile Details</h3>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              type="text"
              disabled
              value={user?.email || ''}
              className="w-full bg-navy-950/50 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> Save Profile
          </button>
        </form>

        <form onSubmit={changePassword} className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-sky-400" /> Change Password
          </h3>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-sky-500/30 text-sky-400 font-semibold text-sm"
          >
            Update Password
          </button>
        </form>
      </div>

      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 border-rose-500/20">
        <div>
          <h3 className="text-base font-semibold text-white">Reset Paper Trading Account</h3>
          <p className="text-xs text-slate-400 mt-1">
            Clears all simulated holdings & trade history and restores your $100,000.00 paper cash balance.
          </p>
        </div>
        <button
          onClick={resetPaperBalance}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-[#ff4d6d] border border-rose-500/30 text-sm font-semibold"
        >
          <RotateCcw className="w-4 h-4" /> Reset to $100,000
        </button>
      </div>
    </div>
  );
}
