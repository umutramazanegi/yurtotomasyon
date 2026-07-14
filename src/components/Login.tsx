import React, { useState } from 'react';
import { 
  Lock, 
  User, 
  Shield, 
  Key, 
  ShieldCheck, 
  Building2, 
  AlertCircle, 
  KeyRound, 
  Check, 
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { LicenseInfo } from '../types';
import { getDaysRemaining } from '../licenseUtils';

interface LoginProps {
  onLogin: (username: string, password: string) => { success: boolean; error?: string };
  licenseInfo: LicenseInfo;
  onActivateLicense: (key: string) => { success: boolean; message: string };
}

export default function Login({ onLogin, licenseInfo, onActivateLicense }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // License sub-panel toggle
  const [showLicenseForm, setShowLicenseForm] = useState(false);
  const [activationKey, setActivationKey] = useState('');
  const [licenseFeedback, setLicenseFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const daysRemaining = getDaysRemaining(licenseInfo.expiresAt);
  const isLicenseExpired = daysRemaining <= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password.trim()) {
      setError('Lütfen tüm alanları doldurunuz.');
      return;
    }

    const res = onLogin(username, password);
    if (!res.success) {
      setError(res.error || 'Geçersiz kullanıcı adı veya şifre.');
    }
  };

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setLicenseFeedback(null);
    if (!activationKey.trim()) return;

    const res = onActivateLicense(activationKey);
    setLicenseFeedback(res);
    if (res.success) {
      setActivationKey('');
      setTimeout(() => {
        setShowLicenseForm(false);
        setLicenseFeedback(null);
      }, 3000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Decorative background vectors */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none"></div>

      <div className="max-w-md w-full z-10 space-y-6">
        
        {/* Logo and Brand */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-2xl shadow-xl shadow-indigo-600/5">
            <Building2 className="h-10 w-10 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Polimersoft Yurt Otomasyonu</h1>
            <p className="text-xs text-slate-400">Yönetici & Personel Giriş Paneli</p>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-slate-800/80 backdrop-blur-md rounded-2xl border border-slate-700/60 shadow-2xl p-8 space-y-6">
          
          {/* License Alert on Login */}
          {isLicenseExpired ? (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-start space-x-2.5">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-400 mt-0.5" />
              <div className="flex-1 space-y-1">
                <p className="font-bold">Lisans Süreniz Sona Erdi!</p>
                <p className="text-[11px] text-rose-300/80 leading-normal">Uygulamaya erişmek için yeni bir lisans kodu girmelisiniz.</p>
                <button 
                  onClick={() => setShowLicenseForm(true)}
                  className="text-[11px] text-white hover:text-indigo-300 font-bold underline cursor-pointer mt-1 block"
                >
                  Lisans Kodunu Şimdi Girin
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-emerald-500/5 border border-emerald-500/15 rounded-xl text-[11px] text-emerald-400 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>Lisans Durumu: <strong className="text-white">{licenseInfo.type}</strong> ({daysRemaining} Gün Kaldı)</span>
              </div>
              <button 
                onClick={() => setShowLicenseForm(!showLicenseForm)}
                className="text-[10px] text-slate-400 hover:text-indigo-400 underline font-medium cursor-pointer"
              >
                Yenile
              </button>
            </div>
          )}

          {/* Conditional View: Login Form vs License Activation Form */}
          {!showLicenseForm ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Kullanıcı Adı</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Kullanıcı adınızı girin"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-slate-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Şifre</label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Şifrenizi girin"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-slate-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 rounded-xl flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLicenseExpired}
                className={`w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-indigo-600/10 flex items-center justify-center space-x-2 ${
                  isLicenseExpired ? 'opacity-50 cursor-not-allowed hover:bg-indigo-600' : 'cursor-pointer'
                }`}
              >
                <Shield className="h-4 w-4" />
                <span>Giriş Yap</span>
              </button>
            </form>
          ) : (
            /* License Activation Panel directly inside Login Card */
            <form onSubmit={handleActivate} className="space-y-4 animate-fade-in">
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Lisans Aktivasyon Kodu</label>
                  <button 
                    type="button"
                    onClick={() => {
                      setShowLicenseForm(false);
                      setLicenseFeedback(null);
                    }}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 underline font-medium cursor-pointer"
                  >
                    Geri Dön
                  </button>
                </div>
                
                <div className="relative">
                  <Key className="absolute left-3.5 top-3 h-4.5 w-4.5 text-indigo-400" />
                  <input
                    type="text"
                    required
                    placeholder="POLI-1YIL-XXXXX-XX"
                    value={activationKey}
                    onChange={(e) => setActivationKey(e.target.value)}
                    className="w-full bg-slate-900/50 border border-indigo-500/30 rounded-xl pl-10 pr-4 py-2.5 text-sm font-mono uppercase text-indigo-300 font-bold tracking-wider placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                </div>
              </div>

              {licenseFeedback && (
                <div className={`p-3 rounded-xl border text-xs font-medium flex items-start space-x-2 leading-relaxed ${
                  licenseFeedback.success 
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' 
                    : 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                }`}>
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{licenseFeedback.message}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-emerald-600/10 flex items-center justify-center space-x-2 cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
                <span>Lisansı Aktifleştir ve Devam Et</span>
              </button>
            </form>
          )}


        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-slate-500 space-y-1">
          <p>© 2026 Hisar Yurdu Otomasyonu.</p>
          <p className="text-[10px]">Polimersoft Yazılım A.Ş. tarafından lisanslanmıştır.</p>
        </div>
      </div>
    </div>
  );
}
