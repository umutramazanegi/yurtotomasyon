import React, { useState, useEffect } from 'react';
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
  EyeOff,
  ChevronRight,
  BedDouble,
  Utensils,
  CreditCard,
  Wrench,
  BarChart3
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

  // CAPTCHA State
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [num1, setNum1] = useState(0);
  const [num2, setNum2] = useState(0);
  const [captchaError, setCaptchaError] = useState(false);

  // License sub-panel toggle
  const [showLicenseForm, setShowLicenseForm] = useState(false);
  const [activationKey, setActivationKey] = useState('');
  const [licenseFeedback, setLicenseFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const daysRemaining = getDaysRemaining(licenseInfo.expiresAt);
  const isLicenseExpired = daysRemaining <= 0;

  useEffect(() => {
    generateCaptcha();
  }, []);

  const generateCaptcha = () => {
    setNum1(Math.floor(Math.random() * 10) + 1);
    setNum2(Math.floor(Math.random() * 10) + 1);
    setCaptchaAnswer('');
    setCaptchaError(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCaptchaError(false);
    
    // Form validation
    if (!username.trim() || !password.trim()) {
      setError('Lütfen tüm alanları doldurunuz.');
      return;
    }

    // CAPTCHA Validation
    if (parseInt(captchaAnswer) !== num1 + num2) {
      setCaptchaError(true);
      setError('Güvenlik doğrulamasını (matematik işlemi) yanlış girdiniz.');
      generateCaptcha();
      return;
    }

    const res = onLogin(username, password);
    if (!res.success) {
      setError(res.error || 'Geçersiz kullanıcı adı veya şifre.');
      generateCaptcha();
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
    <div className="min-h-screen bg-slate-950 flex relative overflow-hidden font-sans text-slate-300">
      {/* Decorative background vectors */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      
      {/* Left Side - Marketing & Features */}
      <div className="hidden lg:flex flex-1 flex-col justify-between p-12 lg:p-20 relative z-10 border-r border-slate-800/50 bg-slate-900/40 backdrop-blur-sm">
        <div>
          <div className="inline-flex items-center space-x-3 text-indigo-400 mb-12">
            <div className="p-2.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20 shadow-inner">
              <Building2 className="h-8 w-8" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">Polimersoft</span>
          </div>

          <h1 className="text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-6 leading-tight">
            Yeni Nesil Apart ve <br className="hidden xl:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
              Yurt Yönetim Sistemi
            </span>
          </h1>
          <p className="text-slate-400 text-lg mb-12 max-w-xl leading-relaxed">
            Öğrenci konaklama tesisleri için özel olarak tasarlanmış, tam kapsamlı otomasyon altyapısı ile operasyonel süreçlerinizi dijitalleştirin.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
            <div className="flex items-start space-x-4">
              <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mt-1 shadow-inner">
                <BedDouble className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-white font-semibold mb-1">Oda ve Yatak Takibi</h3>
                <p className="text-sm text-slate-500">Müsaitlik durumu, tahsis ve rezervasyon işlemlerini anlık izleyin.</p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mt-1 shadow-inner">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-white font-semibold mb-1">Aidat ve Ödemeler</h3>
                <p className="text-sm text-slate-500">Öğrenci bakiyeleri, gecikmeler ve finansal raporlar elinizin altında.</p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 mt-1 shadow-inner">
                <Utensils className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-white font-semibold mb-1">Yemekhane Yönetimi</h3>
                <p className="text-sm text-slate-500">Haftalık menüler oluşturun ve günlük yemekhane yoklaması alın.</p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="p-2.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 mt-1 shadow-inner">
                <Wrench className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-white font-semibold mb-1">Arıza & Destek Talepleri</h3>
                <p className="text-sm text-slate-500">Öğrenci bildirimlerini takip edin ve teknik servise yönlendirin.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-slate-800">
          <p className="text-sm text-slate-500 mb-4">Sistemimizi kurumunuzda deneyimlemek ister misiniz?</p>
          <a href="mailto:iletisim@polimersoft.com?subject=Demo Talebi" className="inline-flex items-center space-x-2 py-3 px-5 bg-white text-slate-900 font-semibold rounded-xl hover:bg-indigo-50 transition-colors shadow-lg cursor-pointer">
            <span>Demo Talep Et</span>
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Right Side - Login */}
      <div className="flex-1 flex items-center justify-center p-6 relative z-10">
        <div className="max-w-md w-full space-y-6">
          
          {/* Logo and Brand (Mobile Only) */}
          <div className="text-center space-y-2 lg:hidden mb-8">
            <div className="inline-flex p-3 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-2xl shadow-xl shadow-indigo-600/5">
              <Building2 className="h-10 w-10" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Polimersoft Apart</h1>
              <p className="text-xs text-slate-400">Yönetim Paneli</p>
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">Sisteme Giriş</h2>
            <p className="text-sm text-slate-400">Hesabınıza erişmek için bilgilerinizi giriniz.</p>
          </div>

          {/* Main Card */}
          <div className="bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl p-8 space-y-6">
            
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
                  <span>Lisans: <strong className="text-white">{licenseInfo.type}</strong> ({daysRemaining} Gün Kaldı)</span>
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
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Kullanıcı Adı</label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                    <input
                      type="text"
                      required
                      placeholder="admin"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-slate-600 transition-all shadow-inner"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Şifre</label>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl pl-11 pr-11 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-slate-600 transition-all shadow-inner"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                    </button>
                  </div>
                </div>

                {/* CAPTCHA Field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Güvenlik Doğrulaması</label>
                  <div className="flex items-center space-x-3">
                    <div className="bg-slate-800 border border-slate-700 px-4 py-3 rounded-xl text-sm font-bold tracking-wider text-indigo-300 shadow-inner flex items-center justify-center min-w-[100px] select-none">
                      {num1} + {num2} = ?
                    </div>
                    <input
                      type="number"
                      required
                      placeholder="Sonuç"
                      value={captchaAnswer}
                      onChange={(e) => setCaptchaAnswer(e.target.value)}
                      className={`w-full bg-slate-950/50 border ${captchaError ? 'border-rose-500 focus:ring-rose-500' : 'border-slate-800 focus:ring-indigo-500'} rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:border-transparent text-white placeholder-slate-600 transition-all shadow-inner`}
                    />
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
                  className={`w-full py-3 mt-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center space-x-2 ${
                    isLicenseExpired ? 'opacity-50 cursor-not-allowed hover:bg-indigo-600' : 'cursor-pointer'
                  }`}
                >
                  <Shield className="h-4.5 w-4.5" />
                  <span>Güvenli Giriş</span>
                </button>
              </form>
            ) : (
              /* License Activation Panel directly inside Login Card */
              <form onSubmit={handleActivate} className="space-y-4 animate-fade-in">
                <div className="space-y-1.5">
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
                    <Key className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-indigo-400" />
                    <input
                      type="text"
                      required
                      placeholder="XXXX-XXXX-XXXX-XXXX"
                      value={activationKey}
                      onChange={(e) => setActivationKey(e.target.value.toUpperCase())}
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-slate-600 tracking-widest font-mono transition-all"
                    />
                  </div>
                </div>

                {licenseFeedback && (
                  <div className={`p-3 border rounded-xl text-xs flex items-start space-x-2.5 ${
                    licenseFeedback.success 
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                      : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                  }`}>
                    {licenseFeedback.success ? (
                      <Check className="h-4.5 w-4.5 shrink-0 mt-0.5 text-emerald-500" />
                    ) : (
                      <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-rose-500" />
                    )}
                    <div className="flex-1">
                      <p className="font-bold">{licenseFeedback.success ? 'Başarılı!' : 'Hata!'}</p>
                      <p className="text-[11px] opacity-80 leading-normal">{licenseFeedback.message}</p>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-semibold text-sm transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer border border-slate-700"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Lisansı Etkinleştir</span>
                </button>
                
                <div className="flex items-start space-x-2 text-[10px] text-slate-500 pt-2 bg-slate-800/30 p-3 rounded-lg border border-slate-800/50">
                  <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                  <p>Deneme sürümü uzatmak için <strong>TRIAL-30-DAYS</strong> kodunu kullanabilirsiniz.</p>
                </div>
              </form>
            )}
          </div>
          
          <div className="text-center">
            <p className="text-xs text-slate-500 font-medium">
              &copy; {new Date().getFullYear()} Polimersoft Tüm Hakları Saklıdır.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
