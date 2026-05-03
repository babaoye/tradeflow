import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Menu, X, Calendar, ClipboardList, CreditCard, 
  Crosshair, BarChart, Smartphone, Play, Zap,
  Wrench, Zap as ZapIcon, Wind, Droplets, Leaf, Hammer, Star, CheckCircle
} from 'lucide-react';

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Intersection Observer for scroll animations
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-fade-in');
          entry.target.classList.remove('opacity-0', 'translate-y-10');
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.animate-on-scroll').forEach((el) => {
      el.classList.add('opacity-0', 'translate-y-10', 'transition-all', 'duration-700');
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const features = [
    { icon: <Calendar className="w-6 h-6 text-indigo-400" />, title: 'Smart Scheduling', desc: 'Drag-and-drop calendar with conflict detection and GPS dispatch.' },
    { icon: <ClipboardList className="w-6 h-6 text-indigo-400" />, title: 'Job Management', desc: 'Full job lifecycle from quote to invoice with photo attachments.' },
    { icon: <CreditCard className="w-6 h-6 text-indigo-400" />, title: 'Instant Payments', desc: 'Send invoices via SMS/email and get paid online via Stripe.' },
    { icon: <Crosshair className="w-6 h-6 text-indigo-400" />, title: 'Live GPS Tracking', desc: 'Real-time technician locations with geofenced clock-in.' },
    { icon: <BarChart className="w-6 h-6 text-indigo-400" />, title: 'Business Analytics', desc: 'Revenue reports, technician utilization, and custom dashboards.' },
    { icon: <Smartphone className="w-6 h-6 text-indigo-400" />, title: 'Mobile-First', desc: 'Native iOS & Android app for your field team.' },
  ];

  const trades = [
    { icon: '🔧', name: 'Plumber', jobs: 'Pipe Repair, Installations' },
    { icon: '⚡', name: 'Electrician', jobs: 'Wiring, Panel Upgrades' },
    { icon: '❄️', name: 'HVAC', jobs: 'AC Repair, Maintenance' },
    { icon: '✨', name: 'Cleaner', jobs: 'Deep Cleaning, Maid Service' },
    { icon: '🌿', name: 'Landscaper', jobs: 'Lawn Care, Hardscaping' },
    { icon: '🔨', name: 'Handyman', jobs: 'Repairs, Assembly' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 font-sans selection:bg-indigo-500/30 overflow-hidden relative">
      
      {/* Background Gradients */}
      <div className="absolute top-0 inset-x-0 h-[800px] bg-gradient-to-b from-indigo-900/20 via-[#0a0a0f] to-[#0a0a0f] pointer-events-none -z-10 animate-fade-in" />
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none -z-10 animate-pulse-glow" />
      <div className="absolute top-[20%] right-[-10%] w-[40%] h-[40%] rounded-full bg-violet-600/10 blur-[120px] pointer-events-none -z-10 animate-pulse-glow delay-1000" />
      
      {/* 1. Navigation Bar */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#0a0a0f]/80 backdrop-blur-md border-b border-white/5 py-4' : 'bg-transparent py-6'}`}>
        <div className="container mx-auto px-6 max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">Trade<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">Flow</span></span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#trades" className="hover:text-white transition-colors">For Trades</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <Link 
               to="/login" 
               className="px-4 py-2 text-white border border-white/10 rounded-full hover:bg-white/5 transition-all">
               Login
            </Link>
            <Link 
               to="/register" 
               className="px-5 py-2.5 rounded-full bg-white text-slate-900 hover:bg-indigo-50 transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] font-semibold">
               Start Free Trial
            </Link>
          </div>

          <button className="md:hidden text-white" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-[#0a0a0f]/95 backdrop-blur-xl flex flex-col items-center justify-center gap-8 pt-20 animate-fade-in md:hidden">
          <a href="#features" onClick={() => setMobileMenuOpen(false)} className="text-2xl font-semibold">Features</a>
          <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="text-2xl font-semibold">Pricing</a>
          <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="text-2xl font-semibold text-slate-400">Login</Link>
          <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="mt-4 px-8 py-4 rounded-full bg-indigo-600 text-white font-bold text-xl w-[80%] text-center">Start Free Trial</Link>
        </div>
      )}

      {/* 2. Hero Section */}
      <section className="pt-40 pb-20 px-6 relative z-10 overflow-hidden">
        <div className="container mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-semibold mb-8 animate-slide-up hover:bg-indigo-500/20 transition-colors cursor-default">
            <Star className="w-3.5 h-3.5 fill-indigo-400" />
            The #1 Platform for Trade Businesses
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-6 animate-slide-up delay-100 leading-[1.1]">
            Run Your Trade Business <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-400 animate-gradient">Like a Pro</span>
          </h1>
          
          <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-3xl mx-auto leading-relaxed animate-slide-up delay-200">
            Jobs, quotes, invoices, GPS tracking, and payments — all in one platform built for plumbers, electricians, HVAC, cleaners, and more.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up delay-300">
            <Link 
              to="/register" 
              className="w-full sm:w-auto px-8 py-4 rounded-full font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-[0_0_30px_rgba(99,102,241,0.4)] hover:shadow-[0_0_40px_rgba(99,102,241,0.6)] transition-all hover:-translate-y-1">
              Start Free Trial
            </Link>
            <button className="w-full sm:w-auto px-8 py-4 rounded-full font-bold text-white bg-white/5 hover:bg-white/10 flex items-center justify-center gap-2 transition-all">
              <Play className="w-5 h-5 fill-white/80" /> Watch Demo
            </button>
          </div>
          
          <div className="mt-16 flex flex-wrap justify-center gap-4 md:gap-8 animate-slide-up delay-400">
            {['2,400+ Tradespeople', '98% On-time Payments', '4.9★ Rating'].map((stat, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-slate-300 px-4 py-2 rounded-full bg-white/5 border border-white/5 shadow-inner">
                <CheckCircle className="w-4 h-4 text-emerald-400" /> {stat}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Trusted By */}
      <section className="py-12 border-y border-white/5 bg-[#0a0a0f]/50 backdrop-blur-sm animate-on-scroll">
        <div className="container mx-auto px-6 text-center">
          <p className="text-sm font-semibold text-slate-500 mb-6 uppercase tracking-wider">Trusted by tradespeople across 12 countries</p>
          <div className="flex flex-wrap justify-center gap-8 md:gap-16 text-slate-400 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
            <div className="flex items-center gap-2"><Wrench className="w-5 h-5"/> <span className="font-bold">Plumbers</span></div>
            <div className="flex items-center gap-2"><ZapIcon className="w-5 h-5"/> <span className="font-bold">Electricians</span></div>
            <div className="flex items-center gap-2"><Wind className="w-5 h-5"/> <span className="font-bold">HVAC</span></div>
            <div className="flex items-center gap-2"><Droplets className="w-5 h-5"/> <span className="font-bold">Cleaners</span></div>
            <div className="flex items-center gap-2"><Leaf className="w-5 h-5"/> <span className="font-bold">Landscapers</span></div>
          </div>
        </div>
      </section>

      {/* Showcase Section */}
      <section className="py-24 px-6 animate-on-scroll relative">
        <div className="absolute top-[30%] left-[20%] w-[30%] h-[30%] rounded-full bg-emerald-600/10 blur-[120px] pointer-events-none -z-10" />
        <div className="container mx-auto max-w-6xl">
           <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-4 md:p-8 backdrop-blur-md shadow-2xl relative">
              {/* Fake UI Header */}
              <div className="flex gap-2 mb-6 ml-2">
                 <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                 <div className="md:col-span-8 overflow-hidden rounded-2xl border border-white/5 shadow-2xl relative group">
                    <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10" />
                    <img 
                       src="/images/dashboard.png" 
                       alt="TradeFlow SaaS Dashboard" 
                       className="w-full h-auto object-cover hover:scale-[1.02] transition-transform duration-700"
                    />
                 </div>
                 <div className="md:col-span-4 relative -mt-16 md:mt-0 md:-ml-16 z-20 hover:-translate-y-4 transition-transform duration-500 group">
                    <div className="absolute -inset-4 bg-violet-500/20 rounded-full blur-[40px] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <img 
                       src="/images/mobile_app.png" 
                       alt="TradeFlow Mobile App" 
                       className="w-full max-w-[280px] mx-auto h-auto rounded-[2.5rem] border-[6px] border-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] transform rotate-[-5deg] group-hover:rotate-0 transition-transform duration-500"
                    />
                 </div>
              </div>
           </div>
        </div>
      </section>

      {/* 4. Features Grid */}
      <section id="features" className="py-24 px-6 animate-on-scroll">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Everything you need to <span className="text-indigo-400">succeed</span></h2>
            <p className="text-slate-400 text-lg">Powerful features built specifically for the field service industry.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="group relative p-8 rounded-3xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all duration-300 hover:-translate-y-2 overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-[50px] group-hover:bg-indigo-500/20 transition-colors" />
                <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  {f.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{f.title}</h3>
                <p className="text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Trade Configuration */}
      <section id="trades" className="py-24 px-6 bg-white/[0.02] border-y border-white/5 animate-on-scroll">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Auto-configured for <span className="text-violet-400">your trade</span></h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">Select your trade and TradeFlow sets up job types, checklists, and invoice templates automatically.</p>
          </div>
          
          <div className="flex overflow-x-auto pb-8 gap-6 snap-x hide-scrollbar">
            {trades.map((t, i) => (
              <div key={i} className="min-w-[280px] snap-center p-6 rounded-3xl bg-[#0a0a0f] border border-white/10 hover:border-indigo-500/50 hover:shadow-[0_0_30px_rgba(99,102,241,0.15)] transition-all cursor-pointer group">
                <div className="text-4xl mb-4 group-hover:scale-125 transition-transform inline-block origin-bottom-left">{t.icon}</div>
                <h3 className="text-xl font-bold text-white mb-2">{t.name}</h3>
                <div className="h-px w-12 bg-white/10 mb-3 group-hover:w-full transition-all duration-500" />
                <p className="text-sm text-slate-400 line-clamp-2">{t.jobs}</p>
              </div>
            ))}
            {/* Custom Card */}
            <div className="min-w-[280px] snap-center p-6 rounded-3xl bg-indigo-900/20 border border-indigo-500/30 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-indigo-900/40 transition-colors">
              <div className="w-12 h-12 rounded-full border border-dashed border-indigo-400 flex items-center justify-center mb-3">
                <span className="text-indigo-400 text-xl font-bold">+</span>
              </div>
              <h3 className="text-lg font-bold text-indigo-300">Custom Trade</h3>
              <p className="text-xs text-indigo-400/70 mt-1">Configure your own</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. How it Works */}
      <section className="py-24 px-6 animate-on-scroll">
         <div className="container mx-auto max-w-4xl">
            <h2 className="text-3xl md:text-5xl font-bold text-center mb-20">How it works</h2>
            
            <div className="space-y-16 relative">
               <div className="absolute left-[39px] top-4 bottom-4 w-0.5 bg-gradient-to-b from-indigo-500/50 via-violet-500/50 to-transparent hidden md:block" />
               
               {[
                  { step: '1', title: 'Register & Select Your Trade', desc: 'Takes just 2 minutes to set up your business profile, customize settings, and invite your team.' },
                  { step: '2', title: 'Add Customers & Create Jobs', desc: 'Dispatch jobs to your mobile team instantly. They receive push notifications and GPS routing right to the site.' },
                  { step: '3', title: 'Get Paid Faster', desc: 'Automatically generate invoices upon job completion. Customers pay securely online via Stripe.' }
               ].map((item, i) => (
                  <div key={i} className="flex flex-col md:flex-row gap-6 md:gap-12 items-start relative bg-white/5 p-6 md:p-8 rounded-3xl border border-white/5 hover:bg-white/10 transition-colors">
                     <div className="w-20 h-20 shrink-0 rounded-2xl bg-indigo-600 flex items-center justify-center font-black text-3xl shadow-[0_0_30px_rgba(99,102,241,0.5)] z-10 relative">
                        {item.step}
                     </div>
                     <div className="pt-2">
                        <h3 className="text-2xl font-bold text-white mb-3">{item.title}</h3>
                        <p className="text-lg text-slate-400 leading-relaxed">{item.desc}</p>
                     </div>
                  </div>
               ))}
            </div>
         </div>
      </section>

      {/* 7. Pricing */}
      <section id="pricing" className="py-24 px-6 animate-on-scroll">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Simple, transparent <span className="text-indigo-400">pricing</span></h2>
            <p className="text-slate-400 text-lg">All features included on every plan. No add-ons, no hidden fees.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            {[
              { name: 'Solo', price: '29', desc: 'Perfect for solo tradespeople' },
              { name: 'Small Team', price: '59', desc: 'For growing crews', popular: true, users: 'Up to 5 users' },
              { name: 'Growing Team', price: '99', desc: 'For established businesses', users: 'Up to 10 users' },
            ].map((plan, i) => (
              <div key={i} className={`relative p-8 rounded-[2rem] border ${plan.popular ? 'bg-gradient-to-b from-indigo-900/50 to-slate-900 border-indigo-500 scale-105 shadow-[0_0_50px_rgba(99,102,241,0.2)]' : 'bg-[#0a0a0f] border-white/10 hover:border-white/20'} transition-all`}>
                {plan.popular && (
                  <div className="absolute -top-4 inset-x-0 flex justify-center">
                    <span className="bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">Most Popular</span>
                  </div>
                )}
                <h3 className={`text-xl font-bold mb-2 ${plan.popular ? 'text-indigo-300' : 'text-white'}`}>{plan.name}</h3>
                <p className="text-sm text-slate-400 mb-6">{plan.desc}</p>
                <div className="flex items-end gap-1 mb-8">
                  <span className="text-5xl font-black text-white">${plan.price}</span>
                  <span className="text-slate-500 font-medium pb-1">/mo</span>
                </div>
                
                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                    <span className="text-slate-300 font-medium">{plan.users || '1 user'}</span>
                  </div>
                  {['Unlimited Jobs & Quotes', 'GPS Tracking', 'Mobile App Access', 'Stripe Payments', 'Priority Support'].map((feat, j) => (
                    <div key={j} className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-indigo-400" />
                      <span className="text-slate-400">{feat}</span>
                    </div>
                  ))}
                </div>

                <Link to="/register" className={`block w-full py-4 text-center rounded-xl font-bold transition-all ${plan.popular ? 'bg-indigo-600 text-white hover:bg-indigo-500 hover:shadow-[0_0_20px_rgba(99,102,241,0.4)]' : 'bg-white/5 text-white border border-white/10 hover:bg-white/10'}`}>
                  Get Started Free
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Testimonials */}
      <section className="py-24 px-6 border-t border-white/5 animate-on-scroll">
        <div className="container mx-auto max-w-6xl">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                 { quote: "TradeFlow completely transformed how I run my plumbing business. I get paid 3x faster.", name: "Mike T.", role: "Plumber, Sydney" },
                 { quote: "The GPS tracking and job management saves me 2 hours every day.", name: "Sarah K.", role: "HVAC Technician, London" },
                 { quote: "My customers love the portal where they can approve quotes and pay invoices.", name: "James R.", role: "Electrician, Toronto" }
              ].map((t, i) => (
                 <div key={i} className="p-8 rounded-3xl bg-white/5 border border-white/5">
                    <div className="flex gap-1 mb-6">
                       {[...Array(5)].map((_, j) => <Star key={j} className="w-4 h-4 fill-amber-400 text-amber-400" />)}
                    </div>
                    <p className="text-lg text-slate-300 italic mb-8 leading-relaxed">"{t.quote}"</p>
                    <div className="flex items-center gap-4 border-t border-white/10 pt-6">
                       <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center font-bold text-white text-sm">
                          {t.name.substring(0,2)}
                       </div>
                       <div>
                          <p className="font-bold text-white text-sm">{t.name}</p>
                          <p className="text-xs text-slate-500">{t.role}</p>
                       </div>
                    </div>
                 </div>
              ))}
           </div>
        </div>
      </section>

      {/* 9. CTA Banner */}
      <section className="py-24 px-6 animate-on-scroll">
         <div className="container mx-auto max-w-5xl">
            <div className="relative rounded-[3rem] overflow-hidden p-12 md:p-20 text-center bg-gradient-to-br from-indigo-900/40 to-[#0a0a0f] border border-indigo-500/30">
               <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay" />
               <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/30 rounded-full blur-[60px] pointer-events-none" />
               <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-violet-600/30 rounded-full blur-[80px] pointer-events-none" />
               
               <h2 className="text-4xl md:text-6xl font-bold text-white mb-6 relative z-10 tracking-tight">Ready to grow your <br/>trade business?</h2>
               <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto relative z-10">Join 2,400+ tradespeople already using TradeFlow. 14-day free trial, no credit card required.</p>
               
               <Link to="/register" className="relative z-10 inline-block px-10 py-5 rounded-full font-bold text-lg text-white bg-indigo-600 hover:bg-indigo-500 shadow-[0_0_40px_rgba(99,102,241,0.5)] transition-all hover:scale-105">
                  Start Free Trial
               </Link>
            </div>
         </div>
      </section>

      {/* 10. Footer */}
      <footer className="pt-20 pb-10 px-6 border-t border-white/5 bg-[#050508]">
         <div className="container mx-auto max-w-6xl">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10 mb-16">
               <div className="col-span-2 lg:col-span-2">
                  <div className="flex items-center gap-2 mb-6">
                     <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                        <Zap className="w-4 h-4 text-white" />
                     </div>
                     <span className="text-xl font-bold text-white tracking-tight">Trade<span className="text-indigo-400">Flow</span></span>
                  </div>
                  <p className="text-slate-400 mb-6 max-w-xs leading-relaxed">Built for tradespeople, by tradespeople. The all-in-one platform to run your field service business.</p>
                  <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest">Available on</p>
                  <div className="flex gap-4 mt-3">
                     <div className="w-32 h-10 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-xs font-bold text-white hover:bg-white/10 cursor-pointer transition-colors">App Store</div>
                     <div className="w-32 h-10 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-xs font-bold text-white hover:bg-white/10 cursor-pointer transition-colors">Google Play</div>
                  </div>
               </div>
               
               <div>
                  <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-sm">Product</h4>
                  <ul className="space-y-4 text-slate-400 text-sm">
                     <li><a href="#features" className="hover:text-indigo-400 transition-colors">Features</a></li>
                     <li><a href="#pricing" className="hover:text-indigo-400 transition-colors">Pricing</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Mobile App</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Integrations</a></li>
                  </ul>
               </div>
               
               <div>
                  <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-sm">Trades</h4>
                  <ul className="space-y-4 text-slate-400 text-sm">
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Plumbers</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Electricians</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">HVAC</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Cleaners</a></li>
                  </ul>
               </div>

               <div>
                  <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-sm">Legal</h4>
                  <ul className="space-y-4 text-slate-400 text-sm">
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Privacy Policy</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Terms of Service</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Security</a></li>
                     <li><a href="#" className="hover:text-indigo-400 transition-colors">Contact</a></li>
                  </ul>
               </div>
            </div>
            
            <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 text-sm">
               <p>© 2025 TradeFlow. All rights reserved.</p>
               <div className="flex gap-6">
                  <a href="#" className="hover:text-white transition-colors">Twitter</a>
                  <a href="#" className="hover:text-white transition-colors">LinkedIn</a>
                  <a href="#" className="hover:text-white transition-colors">Instagram</a>
               </div>
            </div>
         </div>
      </footer>

      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;  /* IE and Edge */
          scrollbar-width: none;  /* Firefox */
        }
      `}</style>
    </div>
  );
}
