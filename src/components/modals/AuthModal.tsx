import { useState } from 'react';
import { X, LogIn, Mail, Lock, Sparkles } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../../lib/firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogle = async () => {
    if (!auth || !googleProvider) return;
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess('Berhasil masuk dengan Google!');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        onSuccess('Akun bendahara berhasil dibuat!');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onSuccess('Berhasil masuk!');
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-purple-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              {isRegister ? 'Daftar Admin Bendahara' : 'Masuk Admin Bendahara'}
            </h3>
            <p className="text-xs text-slate-500">
              Sinkronkan data kas kelas secara real-time ke cloud.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white text-slate-500 hover:text-slate-700 border border-slate-200 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isFirebaseConfigured ? (
          <div className="rounded-2xl p-4 bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Mode Demo / Lokal Aktif
            </p>
            <p>
              Variabel <code className="font-mono bg-amber-100 px-1 rounded">.env</code> Firebase belum diisi.
              Salin <code className="font-mono bg-amber-100 px-1 rounded">.env.example</code> ke{' '}
              <code className="font-mono bg-amber-100 px-1 rounded">.env</code> untuk mengaktifkan login & sinkronisasi cloud.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-white hover:bg-purple-50 text-slate-800 font-bold text-xs border border-purple-200 shadow-2xs transition cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 text-purple-600" />
              Lanjutkan dengan Google
            </button>

            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="flex-1 h-px bg-slate-200" />
              <span>atau dengan email</span>
              <span className="flex-1 h-px bg-slate-200" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  placeholder="Email bendahara"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-purple-100 rounded-2xl pl-9 pr-3 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-300"
                  required
                />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  placeholder="Password (min. 6 karakter)"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-purple-100 rounded-2xl pl-9 pr-3 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-300"
                  required
                />
              </div>

              {error && (
                <p className="text-xs text-pink-700 bg-[#FCE7F3] px-3 py-2 rounded-xl font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? 'Memproses...'
                  : isRegister
                    ? 'Buat Akun & Kelas Baru'
                    : 'Masuk'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setIsRegister((v) => !v);
                setError(null);
              }}
              className="w-full text-center text-xs font-semibold text-purple-700 hover:underline cursor-pointer"
            >
              {isRegister
                ? 'Sudah punya akun? Masuk di sini'
                : 'Belum punya akun? Daftar bendahara baru'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
