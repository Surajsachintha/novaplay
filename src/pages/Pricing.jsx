import React from 'react';
import Layout from '../components/Layout';
import { Check, Crown, Zap, Star, ShieldCheck } from 'lucide-react';

const Pricing = () => {
  const plans = [
    {
      name: "NovaPlay Plus",
      price: "990",
      duration: "/month",
      description: "හොඳම සිනමා අත්දැකීමක් සොයන අය සඳහා.",
      features: [
        "Full HD (1080p) Streaming",
        "Unlimited Movies & TV Shows",
        "Ad-free Experience",
        "Watch on 2 Devices",
        "Cancel Anytime"
      ],
      icon: <Zap className="text-indigo-500" size={24} />,
      buttonText: "Get Started",
      premium: false
    },
    {
      name: "NovaPlay VIP",
      price: "1,850",
      duration: "/month",
      description: "සැබෑ සිනමාලෝලීන් සඳහා වන සුපිරි අත්දැකීම.",
      features: [
        "Ultra HD (4K) + HDR Content",
        "Cloudflare R2 High-Speed HLS",
        "Exclusive VIP Early Access",
        "Watch on 5 Devices",
        "Priority Customer Support",
        "Download & Watch Offline"
      ],
      icon: <Crown className="text-yellow-500" size={24} />,
      buttonText: "Go VIP Now",
      premium: true
    }
  ];

  return (
    <Layout>
      <div className="max-w-6xl mx-auto py-12 px-4">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter mb-4 dark:text-white">
            Choose Your <span className="text-indigo-600">Plan</span>
          </h1>
          <p className="text-zinc-500 max-w-lg mx-auto font-medium">
            ඔබට ගැළපෙන ප්ලෑන් එක තෝරාගෙන අදම NovaPlay ප්‍රමුඛ පෙළේ සිනමා එකතුව සමඟ එක්වන්න.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {plans.map((plan, index) => (
            <div 
              key={index}
              className={`relative p-8 rounded-[40px] border transition-all duration-300 hover:scale-[1.02] 
                ${plan.premium 
                  ? 'bg-zinc-950 border-indigo-500/50 shadow-2xl shadow-indigo-500/10' 
                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xl'}`}
            >
              {plan.premium && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-black uppercase tracking-[0.2em] px-6 py-2 rounded-full shadow-lg">
                  Most Popular
                </div>
              )}

              <div className="flex items-center gap-3 mb-6">
                <div className={`p-3 rounded-2xl ${plan.premium ? 'bg-indigo-500/10' : 'bg-zinc-100 dark:bg-zinc-800'}`}>
                  {plan.icon}
                </div>
                <h3 className={`text-xl font-black ${plan.premium ? 'text-white' : 'dark:text-white'}`}>{plan.name}</h3>
              </div>

              <div className="mb-8">
                <span className={`text-5xl font-black ${plan.premium ? 'text-white' : 'dark:text-white'}`}>Rs.{plan.price}</span>
                <span className="text-zinc-500 font-bold ml-1">{plan.duration}</span>
                <p className="text-zinc-500 text-sm mt-3 leading-relaxed">{plan.description}</p>
              </div>

              <div className="space-y-4 mb-10">
                {plan.features.map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${plan.premium ? 'bg-indigo-500' : 'bg-zinc-200 dark:bg-zinc-800'}`}>
                      <Check size={12} className={plan.premium ? 'text-white' : 'text-zinc-600'} />
                    </div>
                    <span className={`text-sm font-medium ${plan.premium ? 'text-zinc-300' : 'text-zinc-600 dark:text-zinc-400'}`}>{feature}</span>
                  </div>
                ))}
              </div>

              <button 
                className={`w-full py-5 rounded-2xl font-black transition-all active:scale-95 shadow-lg
                  ${plan.premium 
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-indigo-600/20 hover:shadow-indigo-600/40' 
                    : 'bg-zinc-900 dark:bg-white text-white dark:text-black shadow-black/10'}`}
              >
                {plan.buttonText}
              </button>
            </div>
          ))}
        </div>

        {/* Trust Badges */}
        <div className="mt-16 flex flex-wrap justify-center gap-8 opacity-50 grayscale hover:grayscale-0 transition-all">
          <div className="flex items-center gap-2 font-bold text-sm text-zinc-500"><ShieldCheck size={20}/> Secure Payments</div>
          <div className="flex items-center gap-2 font-bold text-sm text-zinc-500"><Star size={20}/> 4.9/5 Rating</div>
          <div className="flex items-center gap-2 font-bold text-sm text-zinc-500"><Zap size={20}/> Instant Activation</div>
        </div>
      </div>
    </Layout>
  );
};

export default Pricing;