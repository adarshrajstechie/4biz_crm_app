'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  ShieldCheck, 
  Server, 
  ArrowRight, 
  Lock, 
  Mail, 
  CheckCircle2, 
  BarChart3, 
  Zap,
  Globe
} from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Read the actual form controls on submit. Browser password managers can
    // autofill controlled inputs without firing React's onChange handlers.
    const formData = new FormData(e.currentTarget);
    const submittedEmail = String(formData.get('email') ?? '').trim();
    const submittedPassword = String(formData.get('password') ?? '');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: submittedEmail, password: submittedPassword }),
      });

      if (res.ok) {
        router.push('/dashboard/overview');
      } else {
        setError('Invalid admin credentials. Please try again.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#07112d] text-slate-100 flex flex-col justify-between overflow-hidden selection:bg-[#5478dc]/30 selection:text-[#c8d8ff]">
      
      {/* Background Glows & Ambient Lighting */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-[#315bd6]/30 rounded-full blur-[140px] pointer-events-none -translate-y-1/2" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#1f306e]/40 rounded-full blur-[160px] pointer-events-none translate-y-1/2" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f306e18_1px,transparent_1px),linear-gradient(to_bottom,#1f306e18_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Header / Navigation Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="4Biz IT CRM logo"
            width={44}
            height={44}
            priority
            className="h-11 w-11 rounded-xl border border-[#7896ef]/40 bg-white p-1.5 object-contain shadow-lg shadow-[#1f306e]/50"
          />
          <span className="font-extrabold text-xl sm:text-2xl text-white tracking-tight">
            4Biz <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#83a5ff] to-[#c5d5ff]">IT CRM</span>
          </span>
        </div>

        <div className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Globe className="w-4 h-4 text-[#91adff]" /> Global Cloud Network
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Landing Page Content */}
          <div className="lg:col-span-7 space-y-8 text-left">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#152858]/80 border border-[#3857a0] text-[#b8cbff] text-xs font-semibold mb-4 backdrop-blur-md">
                <Zap className="w-3.5 h-3.5" /> Next-Gen Enterprise Solution
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.15]">
                Intelligent Control Center for <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7295ff] via-[#9bb5ff] to-[#d4e0ff]">IT Operations</span> & Clients
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed mt-4 max-w-xl">
                Accelerate business pipelines, automate technical workflows, monitor real-time server infrastructure, and elevate client satisfaction with our unified CRM suite.
              </p>
            </div>

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#101f43]/70 border border-[#263d78]/70 hover:border-[#5478dc] transition-all">
                <div className="p-2 rounded-lg bg-[#1d3471] text-[#b8cbff] shrink-0">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-100">Infrastructure Tickets</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">Automated queue routing and live server monitoring.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#101f43]/70 border border-[#263d78]/70 hover:border-[#5478dc] transition-all">
                <div className="p-2 rounded-lg bg-[#1d3471] text-[#b8cbff] shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-100">Real-Time Analytics</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">In-depth insights into team output and sales conversion.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: High-End Login Card */}
          <div className="lg:col-span-5 w-full">
            <div className="relative bg-gradient-to-b from-[#172957]/95 to-[#0a1532]/95 backdrop-blur-2xl p-6 sm:p-8 rounded-2xl border border-[#3b579c]/80 shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative overflow-hidden">
              
              {/* Subtle Ambient Card Gradient */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#5478dc]/25 rounded-full blur-3xl pointer-events-none" />

              <div className="mb-6">
                <div className="mb-4 flex items-center gap-3">
                  <Image src="/logo.png" alt="4Biz CRM logo" width={52} height={52} priority className="h-13 w-13 rounded-xl border border-[#526fbd]/50 bg-white p-1.5 object-contain" />
                  <div><div className="text-sm font-extrabold tracking-wide text-white">4Biz IT CRM</div><div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a9c0ff]">Enterprise Workspace</div></div>
                </div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">Admin Sign In</h2>
                <p className="text-xs text-slate-400 mt-1.5">
                  Enter your credentials to access the administrative workstation.
                </p>
              </div>

              {error && (
                <div className="mb-6 p-3 bg-red-950/60 border border-red-800/80 rounded-xl text-red-300 text-xs font-medium text-center backdrop-blur-md">
                  {error}
                </div>
              )}

              <form method="post" onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">
                    Admin Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      name="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="admin@4biz.com"
                      className="w-full pl-10 pr-4 py-3 bg-[#0b1735]/90 border border-[#344b8c] rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#7295ff] focus:border-transparent transition-all shadow-inner"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-300">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      name="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-3 bg-[#0b1735]/90 border border-[#344b8c] rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#7295ff] focus:border-transparent transition-all shadow-inner"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-gradient-to-r from-[#1f306e] via-[#3156b8] to-[#527be8] hover:from-[#29418d] hover:to-[#6489f2] active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-lg shadow-[#1f306e]/60 border border-[#8ba7ff]/40 flex items-center justify-center gap-2 transition-all disabled:opacity-70 cursor-pointer"
                >
                  {loading ? (
                    <span>Authenticating...</span>
                  ) : (
                    <>
                      <span>Sign In to Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#2c427f]/80 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#a9c0ff]" /> SSL 256-bit Encrypted
                </span>
                <span className="text-slate-400">v4.8.2 Enterprise</span>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-center text-xs text-slate-400">
        <p>© {new Date().getFullYear()} 4Biz IT CRM System. All rights reserved.</p>
      </footer>

    </div>
  );
}
