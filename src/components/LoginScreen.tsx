import { useState } from 'react';
import {
  Wallet,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  FileSpreadsheet,
  Share2,
  ArrowRight,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

function mapAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Email atau password salah. Periksa kembali data Anda.';
  }
  if (msg.includes('auth/user-not-found')) {
    return 'Akun tidak ditemukan. Silakan daftar terlebih dahulu.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'Email ini sudah terdaftar. Silakan masuk.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Password minimal 6 karakter.';
  }
  if (msg.includes('auth/invalid-email')) {
    return 'Format email tidak valid.';
  }
  return msg || 'Terjadi kesalahan saat masuk. Coba lagi.';
}

export function LoginScreen() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setError('Konfigurasi Firebase belum tersedia.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#FAF8F5] relative overflow-hidden flex items-center justify-center p-4 md:p-8">
      {/* Subtle Pastel Background Blobs */}
      <div className="pointer-events-none fixed -top-28 -left-28 w-80 h-80 rounded-full bg-[#F3E8FF]/70 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-28 -right-28 w-96 h-96 rounded-full bg-[#DBEAFE]/70 blur-3xl" />

      <div className="relative w-full max-w-md md:max-w-4xl bg-white/95 backdrop-blur-md rounded-3xl border border-purple-100 shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Mobile Compact Brand Header */}
        <div className="md:hidden px-6 pt-6 pb-5 bg-gradient-to-br from-[#F3E8FF] via-[#EDE9FE] to-[#DBEAFE] border-b border-purple-100/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-800 leading-tight">
                KasKelas
              </h1>
              <p className="text-xs text-slate-600 font-medium">
                Catat kas &amp; iuran kelas lebih rapi
              </p>
            </div>
          </div>
        </div>

        {/* Desktop Left Branding & Features */}
        <div className="hidden md:flex md:col-span-6 p-9 bg-gradient-to-br from-[#F3E8FF] via-[#EDE9FE] to-[#DBEAFE] flex-col justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2.5 bg-white/80 backdrop-blur-xs px-3.5 py-2 rounded-2xl border border-white shadow-2xs">
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-base font-extrabold text-slate-800 tracking-tight">
                KasKelas
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 mt-5 leading-snug tracking-tight">
              Kelola Kas &amp; Iuran Kelas Lebih Rapi.
            </h1>
            <p className="text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
              Aplikasi pencatatan kas kelas untuk wali kelas dan bendahara. Tersinkron otomatis &amp; transparan untuk wali murid.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-3 bg-white/70 rounded-2xl px-3.5 py-2.5 border border-white">
              <div className="w-8 h-8 rounded-xl bg-[#D1FAE5] text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-700">
                Pantau iuran bulanan &amp; daftar tunggakan otomatis
              </p>
            </div>

            <div className="flex items-center gap-3 bg-white/70 rounded-2xl px-3.5 py-2.5 border border-white">
              <div className="w-8 h-8 rounded-xl bg-[#DBEAFE] text-blue-700 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-700">
                Export laporan Excel (.xlsx) &amp; rekap WhatsApp 1-klik
              </p>
            </div>

            <div className="flex items-center gap-3 bg-white/70 rounded-2xl px-3.5 py-2.5 border border-white">
              <div className="w-8 h-8 rounded-xl bg-[#FCE7F3] text-pink-700 flex items-center justify-center shrink-0">
                <Share2 className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-700">
                Arsip per Tahun Ajaran &amp; link lihat-saja wali murid
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="md:col-span-6 p-6 md:p-9 flex flex-col justify-center">
          <div className="mb-4 md:mb-5">
            <h2 className="text-lg md:text-xl font-extrabold text-slate-800">
              {isRegister ? 'Buat Akun Bendahara' : 'Masuk ke KasKelas'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 md:mt-1">
              {isRegister
                ? 'Daftarkan email Anda untuk mulai mengelola kas kelas.'
                : 'Masuk dengan akun wali kelas / bendahara Anda.'}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-purple-100/60 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                !isRegister
                  ? 'bg-white text-purple-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegister(true);
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                isRegister
                  ? 'bg-white text-purple-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  placeholder="nama@sekolah.sch.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FAF8F5] border border-purple-100 rounded-2xl pl-10 pr-3.5 py-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Minimal 6 karakter"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#FAF8F5] border border-purple-100 rounded-2xl pl-10 pr-10 py-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Tampilkan atau sembunyikan password"
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-xs font-semibold text-pink-800 bg-[#FCE7F3] border border-pink-200 px-3.5 py-2.5 rounded-2xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm transition cursor-pointer disabled:opacity-60 mt-1"
            >
              <span>
                {loading
                  ? 'Memproses...'
                  : isRegister
                    ? 'Daftar & Mulai Kelola Kelas'
                    : 'Masuk ke KasKelas'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
