import React, { useState } from "react";
import { Lock, Eye, EyeOff, Mail, TrendingUp, ArrowRight, Shield, BarChart3, Fingerprint, Crown } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../lib/utils";

interface LoginProps {
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, senha: string, isSignUp: boolean) => void;
  debugMsg: string | null;
}

export function Login({ onGoogleLogin, onEmailLogin, debugMsg }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setIsLoading(true);
    // Simulate slight delay for premium feel
    setTimeout(() => {
      onEmailLogin(email, password, isSignUp);
      setIsLoading(false);
    }, 800);
  };

  const handleGoogleClick = async () => {
    setIsGoogleLoading(true);
    try {
      await onGoogleLogin();
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#030605] flex font-sans text-white overflow-hidden selection:bg-emerald-500/30">
      {/* Desktop Left Column - Premium Art / Copy */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-16 isolate">
        {/* Decorative Gradients */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-[120px] -translate-y-1/3 translate-x-1/3 z-[-1]" />
        <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-emerald-900/20 rounded-full blur-[150px] translate-y-1/4 -translate-x-1/4 z-[-1]" />
        
        {/* Subtle grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px] z-[-1]" />

        {/* Top Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-1 ring-white/10">
            <Crown size={24} className="text-[#030605]" strokeWidth={2.5} />
          </div>
          <span className="text-2xl font-black tracking-tight text-white">FinAssist<span className="text-emerald-500">.</span></span>
        </div>

        {/* Center Illustration Concept */}
        <div className="relative z-10 flex-1 flex flex-col justify-center mt-12 mb-12">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="mb-12 relative"
          >
            {/* Premium Black Card Concept */}
            <div className="relative w-full max-w-lg aspect-[1.586/1] rounded-3xl bg-gradient-to-br from-[#1a1c1a] to-[#0a0c0a] border border-white/5 p-8 shadow-[0_0_80px_rgba(16,185,129,0.15)] overflow-hidden group">
              {/* Card texture */}
              <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] mix-blend-overlay" />
              
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[60px] translate-x-1/2 -translate-y-1/2 group-hover:bg-emerald-400/20 transition-colors duration-700" />
              
              <div className="relative z-10 flex flex-col h-full justify-between pt-2">
                <div className="flex justify-between items-start">
                  <Fingerprint size={32} className="text-emerald-500/50" strokeWidth={1} />
                  <div className="px-3 py-1.5 rounded-full bg-white/5 text-emerald-400 border border-white/5 text-[10px] font-black tracking-[0.2em] uppercase flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Private Wealth
                  </div>
                </div>

                <div>
                  <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mb-3">Patrimônio Consolidado</p>
                  <h3 className="text-5xl font-black text-white tracking-tighter flex items-end gap-2">
                    <span className="text-2xl text-white/40 font-bold mb-1">US$</span>
                    1,284,500<span className="text-2xl text-emerald-500">.00</span>
                  </h3>
                </div>
              </div>
            </div>
          </motion.div>

          <h1 className="text-5xl lg:text-7xl font-black tracking-tight leading-[1.05] mb-6">
            Gestão de <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-200">
              Fortunas.
            </span>
          </h1>
          <p className="text-xl text-white/50 max-w-md font-medium leading-relaxed">
            Uma experiência exclusiva para organizar, crescer e blindar o seu patrimônio.
          </p>
        </div>

        {/* Trust Bottom */}
        <div className="relative z-10 flex items-center gap-8 text-white/40 text-xs font-bold uppercase tracking-widest">
          <div className="flex items-center gap-3">
            <Shield size={16} className="text-emerald-500" />
            Criptografia Militar
          </div>
          <div className="flex items-center gap-3">
            <BarChart3 size={16} className="text-emerald-500" />
            Exclusivo AI
          </div>
        </div>
      </div>

      {/* Right Column / Mobile Main - Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-12 lg:p-24 relative overflow-hidden bg-[#050B08] lg:border-l border-white/5 shadow-2xl">
        
        {/* Mobile Header (Hidden on Desktop) */}
        <div className="lg:hidden flex flex-col items-center mb-10 text-center z-10 w-full pt-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-700 text-[#030605] flex items-center justify-center shadow-lg shadow-emerald-500/20 mb-6 relative border border-emerald-400/30">
            <Crown size={32} strokeWidth={2} />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight mb-3">
            FinAssist<span className="text-emerald-500">.</span>
          </h1>
          <p className="text-white/40 font-medium text-sm max-w-[280px]">
            Seu hub privado de gestão financeira.
          </p>
        </div>

        {/* Login Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="w-full max-w-[420px] bg-[#0A120E] rounded-[32px] p-8 sm:p-10 border border-white/5 relative z-10 shadow-2xl"
        >
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-black text-white tracking-tight mb-2">
              {isSignUp ? "Criar Conta Private" : "Acessar Conta"}
            </h2>
            <p className="text-sm text-white/50 font-medium">
              {isSignUp 
                ? "Preencha as credenciais para criar seu acesso seguro." 
                : "Informe suas credenciais ou continue com o Google."}
            </p>
          </div>

          {debugMsg && (
            <div className="mb-6 p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
              {debugMsg}
            </div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-6">
            {/* Email Field */}
            <div>
              <label className="block text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 px-1">Seu E-mail Privado</label>
              <div className={cn(
                "relative flex items-center w-full rounded-2xl border transition-all duration-300 bg-white/5",
                isEmailFocused ? "border-emerald-500 bg-emerald-500/5 shadow-[0_0_0_4px_rgba(16,185,129,0.1)]" : "border-white/10 hover:border-white/20"
              )}>
                <div className="pl-5 pr-3 text-white/30">
                  <Mail size={18} className={cn("transition-colors", isEmailFocused && "text-emerald-500")} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setIsEmailFocused(true)}
                  onBlur={() => setIsEmailFocused(false)}
                  placeholder="admin@exemplo.com"
                  className="w-full bg-transparent py-4 pr-5 outline-none text-white font-bold placeholder:text-white/20 placeholder:font-medium text-sm"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-2 px-1">
                <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">Senha de Acesso</label>
                {!isSignUp && (
                  <button type="button" className="text-[10px] font-black text-emerald-500 hover:text-emerald-400 transition-colors uppercase tracking-widest">
                    Recuperar
                  </button>
                )}
              </div>
              <div className={cn(
                "relative flex items-center w-full rounded-2xl border transition-all duration-300 bg-white/5",
                isPasswordFocused ? "border-emerald-500 bg-emerald-500/5 shadow-[0_0_0_4px_rgba(16,185,129,0.1)]" : "border-white/10 hover:border-white/20"
              )}>
                <div className="pl-5 pr-3 text-white/30">
                  <Lock size={18} className={cn("transition-colors", isPasswordFocused && "text-emerald-500")} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  placeholder="••••••••"
                  className="w-full bg-transparent py-4 px-1 outline-none text-white font-black tracking-widest placeholder:text-white/20 placeholder:font-medium placeholder:tracking-normal text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="pr-5 pl-3 text-white/30 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="relative w-full h-14 mt-4 bg-emerald-500 text-[#030605] rounded-2xl font-black text-xs tracking-widest uppercase overflow-hidden group active:scale-[0.98] transition-all disabled:opacity-70 disabled:active:scale-100 shadow-[0_0_30px_rgba(16,185,129,0.2)] hover:shadow-[0_0_40px_rgba(16,185,129,0.4)]"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="relative z-10 flex items-center justify-center gap-3">
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#030605]/30 border-t-[#030605] rounded-full animate-spin" />
                    <span>{isSignUp ? "Registrando..." : "Verificando..."}</span>
                  </>
                ) : (
                  <>
                    <span>{isSignUp ? "Criar e Acessar" : "Entrar no Private"}</span>
                    <ArrowRight size={18} className="transition-all group-hover:translate-x-1 duration-300" />
                  </>
                )}
              </div>
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-8">
            <div className="h-px bg-white/10 flex-1" />
            <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Acesso Rápido</span>
            <div className="h-px bg-white/10 flex-1" />
          </div>

          {/* Google Button */}
          <button
            onClick={handleGoogleClick}
            disabled={isLoading || isGoogleLoading}
            className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center gap-3 text-xs font-bold text-white hover:bg-white/10 hover:border-white/20 active:scale-[0.98] transition-all disabled:opacity-70 disabled:active:scale-100 group"
          >
            {isGoogleLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4 group-hover:scale-110 transition-transform" />
                Continuar com Google
              </>
            )}
          </button>

          <p className="text-center mt-8 text-xs text-white/40 font-medium">
            {isSignUp ? "Já possui credenciais?" : "Ainda não tem conta?"}
            <button 
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-emerald-500 font-bold hover:text-emerald-400 transition-colors uppercase tracking-widest ml-1 inline-block"
            >
              {isSignUp ? "Acessar Conta" : "Solicitar Acesso"}
            </button>
          </p>
        </motion.div>

        {/* Mobile Background Elements */}
        <div className="lg:hidden absolute top-0 right-0 w-[400px] h-[400px] bg-emerald-500/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/4 -z-0" />
        <div className="lg:hidden absolute bottom-0 left-0 w-[300px] h-[300px] bg-emerald-800/20 blur-[80px] rounded-full translate-y-1/4 -translate-x-1/4 -z-0" />
      </div>
    </div>
  );
}

