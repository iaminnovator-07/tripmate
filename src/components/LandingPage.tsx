import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  Users,
  CreditCard,
  Camera,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
  Zap,
  BarChart3,
  Receipt,
  Smartphone,
  Wallet,
  Globe,
  Lightbulb,
  Sparkles,
  ArrowUpRight,
  ChevronDown,
} from "lucide-react";
import { cn, formatCurrency } from "../lib/utils";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/auth";
import { auth as fbAuth, firebaseConfigured } from "../lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.3,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
  },
};

const floatingVariants = {
  animate: {
    y: [0, -20, 0],
    transition: { duration: 4, repeat: Infinity, ease: "easeInOut" },
  },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleDemoLogin = async () => {
    if (!firebaseConfigured) return;
    try {
      await signInWithEmailAndPassword(fbAuth, "demo@sygnix.app", "demo123");
      navigate("/dashboard");
    } catch (e) {
      navigate("/login");
    }
  };

  return (
    <div className="bg-gradient-to-b from-[#050505] via-[#0f0f1e] to-[#050505] text-white selection:bg-blue-500/30 overflow-hidden">
      {/* ANIMATED BACKGROUND GRADIENTS */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-900/20 rounded-full filter blur-3xl animate-pulse" />
        <div
          className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-900/20 rounded-full filter blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
      </div>

      {/* STICKY HEADER */}
      <motion.header
        initial={{ opacity: 0, y: -100 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-50 bg-black/40 backdrop-blur-xl border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="text-xl font-black">Sygnix</div>
          <div className="hidden md:flex items-center gap-8">
            <button className="text-white/70 hover:text-white transition-colors">Features</button>
            <button className="text-white/70 hover:text-white transition-colors">Pricing</button>
            <button className="text-white/70 hover:text-white transition-colors">Docs</button>
          </div>
          <div className="flex items-center gap-3">
            {!user && (
              <>
                <button
                  onClick={() => navigate("/login")}
                  className="px-4 py-2 text-white/70 hover:text-white transition-colors"
                >
                  Login
                </button>
                <button
                  onClick={() => navigate("/signup")}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition-all"
                >
                  Signup
                </button>
              </>
            )}
            {user && (
              <button
                onClick={() => navigate("/dashboard")}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition-all"
              >
                Dashboard
              </button>
            )}
          </div>
        </div>
      </motion.header>

      {/* ========== HERO SECTION ========== */}
      <section className="relative min-h-screen flex items-center justify-center pt-20 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto text-center relative z-10 w-full">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-blue-500/50 bg-blue-500/10 backdrop-blur-md mb-8 text-sm font-medium text-blue-400"
          >
            <Sparkles className="w-4 h-4" />
            <span>✨ Investor Demo Quality - Fully Functional</span>
          </motion.div>

          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 1 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight mb-6 leading-[1.05] sm:leading-[1.02] max-w-4xl mx-auto bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white/70"
          >
            Travel Together.
            <br />
            <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-300 bg-clip-text text-transparent">
              Split Smarter.
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.8 }}
            className="text-base sm:text-lg md:text-xl text-zinc-300 max-w-3xl mx-auto mb-8 leading-8"
          >
            Realtime collaborative trip expense management for modern travel squads.
            <br className="hidden md:block" />
            <span className="text-white font-semibold">
              No more spreadsheets. No more confusion.
            </span>
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-4xl mx-auto mb-10"
          >
            {["Live totals in one feed", "Instant UPI settlements", "Shared chat + receipts"].map(
              (label, index) => (
                <motion.div
                  key={label}
                  whileHover={{ y: -6 }}
                  className="rounded-3xl border border-white/10 bg-white/5 px-4 py-5 text-left shadow-xl shadow-black/20 backdrop-blur-xl"
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <p className="text-xs uppercase tracking-[0.3em] text-blue-300/80 mb-3">Live</p>
                  <p className="text-base sm:text-lg font-semibold text-white leading-tight">
                    {label}
                  </p>
                </motion.div>
              ),
            )}
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
          >
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: "0 24px 54px rgba(59, 130, 246, 0.35)" }}
              whileTap={{ scale: 0.96 }}
              onClick={() => navigate(user ? "/dashboard" : "/signup")}
              className="w-full sm:w-auto px-10 py-5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-3xl transition-all shadow-2xl shadow-blue-500/20 flex items-center justify-center gap-2"
            >
              {user ? "Open Dashboard" : "Start Your Trip"}
              <ArrowRight className="w-5 h-5" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03, backgroundColor: "rgba(255,255,255,0.16)" }}
              whileTap={{ scale: 0.96 }}
              onClick={handleDemoLogin}
              className="w-full sm:w-auto px-10 py-5 bg-white/10 border border-white/20 hover:border-white/40 rounded-3xl font-bold transition-all"
            >
              Explore Live Demo
            </motion.button>
          </motion.div>

          {/* Scroll Indicator */}
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2.2, repeat: Infinity }}
            className="flex justify-center"
          >
            <ChevronDown className="w-6 h-6 text-white/50" />
          </motion.div>
        </div>

        {/* Floating Dashboard Card */}
        <motion.div
          initial={{ opacity: 0, y: 80, scale: 0.85 }}
          animate="animate"
          variants={floatingVariants}
          transition={{ delay: 0.9, duration: 1 }}
          className="relative md:absolute bottom-0 left-1/2 md:-translate-x-1/2 max-w-2xl w-full px-4 mb-12 md:mb-20"
          style={{ transform: `translateY(${Math.min(scrollY * 0.04, 20)}px)` }}
        >
          <div className="p-1 rounded-3xl border border-blue-500/30 bg-gradient-to-b from-blue-500/10 to-transparent backdrop-blur-2xl shadow-2xl shadow-blue-500/20">
            <div className="p-8 rounded-3xl bg-black/40 border border-white/10">
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-4 bg-white/10 rounded-2xl">
                  <div className="text-xs text-white/60 mb-2">Total Spent</div>
                  <div className="text-2xl font-bold">{formatCurrency(24580)}</div>
                </div>
                <div className="p-4 bg-white/10 rounded-2xl">
                  <div className="text-xs text-white/60 mb-2">Expenses</div>
                  <div className="text-2xl font-bold">18</div>
                </div>
                <div className="p-4 bg-white/10 rounded-2xl">
                  <div className="text-xs text-white/60 mb-2">Members</div>
                  <div className="text-2xl font-bold">6</div>
                </div>
              </div>
              <div className="h-24 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-2xl flex items-end justify-around px-6 py-4">
                <div className="h-12 bg-blue-500/60 rounded-t-lg w-8" />
                <div className="h-16 bg-blue-500/80 rounded-t-lg w-8" />
                <div className="h-20 bg-blue-500 rounded-t-lg w-8" />
                <div className="h-14 bg-blue-500/70 rounded-t-lg w-8" />
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ========== PROBLEM SECTION ========== */}
      <section className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="grid md:grid-cols-2 gap-16 items-center"
          >
            <div>
              <motion.h2
                initial={{ opacity: 0, x: -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="text-5xl md:text-6xl font-black mb-8 leading-tight"
              >
                The "Squad Tax" <br />
                <span className="bg-gradient-to-r from-red-400 to-pink-400">is real.</span>
              </motion.h2>
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
                className="space-y-6 text-zinc-400 text-lg"
              >
                <p>
                  We've all been there: the messy spreadsheets that nobody updates, the awkward
                  group chat pings about unpaid dinner bills, and the confusion of multi-currency
                  settlements.
                </p>
                <p className="text-white font-semibold text-xl">
                  Expense splitting shouldn't be the most memorable part of your trip.
                </p>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-2 gap-4"
            >
              {[
                { emoji: "😰", label: "Awkward Reminders" },
                { emoji: "🧮", label: "Messy Math" },
                { emoji: "🤔", label: "Forgotten Debts" },
                { emoji: "😤", label: "Group Friction" },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  whileHover={{ scale: 1.05, y: -5 }}
                  transition={{ delay: i * 0.1 }}
                  className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 transition-all"
                >
                  <div className="text-4xl mb-3">{item.emoji}</div>
                  <span className="font-semibold text-sm text-white/80">{item.label}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ========== WHY TRIPMATE SECTION ========== */}
      <section className="py-24 px-6 relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-sm uppercase tracking-[0.35em] text-blue-400 mb-4">
              Built for the travel-first team
            </p>
            <h2 className="text-5xl md:text-6xl font-black mb-4">
              Design that feels effortless, even when money gets messy.
            </h2>
            <p className="text-zinc-400 max-w-3xl mx-auto text-lg">
              Sygnix blends beautiful finance tools with travel-first workflows so your group stays
              organized from booking to boarding.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={containerVariants}
            className="grid md:grid-cols-3 gap-6"
          >
            {[
              {
                title: "Visible spend control",
                desc: "Live totals, budgets, and settlement cues appear the moment someone adds a charge.",
                icon: Wallet,
              },
              {
                title: "Less manual admin",
                desc: "Automated split logic keeps every person’s balance accurate across trips.",
                icon: BarChart3,
              },
              {
                title: "Memories + money",
                desc: "Photo stories, shared receipts, and chat make every trip feel edited and polished.",
                icon: Camera,
              },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                variants={itemVariants}
                className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl shadow-black/20 backdrop-blur-xl"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-300 flex items-center justify-center mb-5">
                  <item.icon size={24} />
                </div>
                <h3 className="text-xl font-semibold mb-3">{item.title}</h3>
                <p className="text-zinc-400 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ========== ANIMATED STATS ========== */}
      <section className="py-24 bg-gradient-to-r from-blue-600/10 to-purple-600/10 border-y border-white/5 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full filter blur-3xl" />
        </div>
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatCounter value={10} label="Faster Splitting" suffix="x" />
          <StatCounter value={90} label="Less Confusion" suffix="%" />
          <StatCounter value={100} label="Realtime Sync" suffix="%" />
          <StatCounter value={0} label="Setup Friction" suffix="%" />
        </div>
      </section>

      {/* ========== FEATURES SHOWCASE ========== */}
      <section className="py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-24"
          >
            <h2 className="text-5xl md:text-6xl font-black mb-6">Fintech meets Travel.</h2>
            <p className="text-zinc-400 text-xl">
              Powerful features designed for modern travel teams.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-3 gap-6"
          >
            {[
              {
                icon: Zap,
                title: "Realtime Splitting",
                desc: "Firebase sync ensures everyone sees the same numbers instantly.",
              },
              {
                icon: ShieldCheck,
                title: "Smart Settlements",
                desc: "Graph-based algorithm minimizes transfer confusion.",
              },
              {
                icon: CreditCard,
                title: "UPI Integration",
                desc: "Generate payment QR codes for instant settlements.",
              },
              {
                icon: Camera,
                title: "Photo Memories",
                desc: "Attach moments to expenses and build trip stories.",
              },
              {
                icon: Receipt,
                title: "Invoice Generation",
                desc: "Beautiful PDFs for corporate reimbursements.",
              },
              {
                icon: MessageSquare,
                title: "Group Chat",
                desc: "In-app messaging for expense discussions.",
              },
            ].map((feature, i) => (
              <motion.div
                key={i}
                variants={itemVariants}
                whileHover={{ y: -10 }}
                className="p-8 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-blue-500/30 transition-all group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <feature.icon className="text-blue-400" size={24} />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-zinc-500 leading-relaxed text-sm">{feature.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ========== HOW IT WORKS ========== */}
      <section className="py-32 px-6 bg-white/[0.02] border-y border-white/5">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold mb-20 text-center">The Sygnix Flow</h2>
          <div className="grid md:grid-cols-6 gap-6 relative">
            {[
              "Create Trip",
              "Invite Squad",
              "Log Expenses",
              "Auto Split",
              "Smart Settle",
              "Generate Invoice",
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex flex-col items-center gap-4 relative"
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-blue-500 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/30 relative z-10">
                  {i + 1}
                </div>
                <p className="text-sm font-semibold text-center">{step}</p>
                {i < 5 && (
                  <div className="hidden md:block absolute top-7 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-blue-500 to-transparent" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SOCIAL PROOF / STORY ========== */}
      <section className="py-32 px-6">
        <div className="max-w-4xl mx-auto p-12 rounded-3xl bg-gradient-to-br from-blue-600/20 via-transparent to-purple-600/20 border border-blue-500/30 relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-blue-500/10 to-purple-500/10" />
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative z-10 text-center"
          >
            <Lightbulb className="w-16 h-16 mx-auto mb-6 text-yellow-400" />
            <p className="text-2xl md:text-3xl font-bold leading-relaxed mb-8">
              "Built by travelers, for travelers. <br />
              <span className="text-blue-400">No accountants. No spreadsheets. Just great UX.</span>
              "
            </p>
            <div>
              <p className="font-bold text-lg">Aditya Kakad</p>
              <p className="text-zinc-500">Founder, Sygnix</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ========== FINAL CTA ========== */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/20 rounded-full filter blur-3xl" />
        </div>
        <div className="max-w-4xl mx-auto text-center">
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-5xl md:text-6xl font-black mb-8"
          >
            Ready for{" "}
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400">better trips?</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-xl text-zinc-300 mb-12"
          >
            Join hundreds of travel squads already using Sygnix.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate(user ? "/dashboard" : "/signup")}
              className="px-10 py-5 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 flex items-center gap-2 group"
            >
              Launch Sygnix{" "}
              <ArrowUpRight className="group-hover:rotate-45 transition-transform" size={20} />
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* ========== FOOTER ========== */}
      <footer className="py-12 px-6 border-t border-white/10 text-center text-zinc-600 text-sm">
        <p>© 2024 Sygnix. Built with ❤️ for adventurers.</p>
      </footer>
    </div>
  );
}

function StatCounter({ value, label, suffix }: { value: number; label: string; suffix: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const increment = value / 50;
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 30);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="text-center"
    >
      <div className="text-5xl font-black mb-2 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400">
        {count}
        {suffix}
      </div>
      <div className="text-zinc-500 text-sm font-medium">{label}</div>
    </motion.div>
  );
}
