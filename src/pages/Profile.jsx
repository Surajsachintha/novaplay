import React from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { Crown, Mail, Calendar, ShieldCheck } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();

  if (!user) return <Layout><p className="text-center mt-20">Please login to view profile.</p></Layout>;

  return (
    <Layout>
      <div className="max-w-2xl mx-auto mt-10 p-8 bg-zinc-50 dark:bg-zinc-900/50 rounded-[32px] border dark:border-zinc-800 shadow-xl">
        <div className="flex flex-col items-center">
          <div className="relative">
            <img 
              src={user.photoURL} 
              className="w-32 h-32 rounded-full border-4 border-white dark:border-zinc-800 shadow-lg" 
              alt="profile" 
              referrerPolicy="no-referrer"
            />
            {user.isPremium && (
              <div className="absolute bottom-0 right-0 bg-yellow-500 p-2 rounded-full border-4 border-zinc-50 dark:border-zinc-900">
                <Crown size={20} className="text-black" fill="currentColor" />
              </div>
            )}
          </div>
          
          <h1 className="text-3xl font-black mt-6 tracking-tight">{user.displayName}</h1>
          <p className="text-zinc-500 flex items-center gap-2 mt-2">
            <Mail size={16} /> {user.email}
          </p>

          <div className="grid grid-cols-2 gap-4 w-full mt-10">
            <div className="bg-white dark:bg-zinc-800 p-4 rounded-2xl border dark:border-zinc-700">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Account Type</p>
              <p className="text-sm font-black mt-1 flex items-center gap-2">
                {user.isPremium ? <><Crown size={14} className="text-yellow-500"/> Premium</> : "Free User"}
              </p>
            </div>
            <div className="bg-white dark:bg-zinc-800 p-4 rounded-2xl border dark:border-zinc-700">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Security</p>
              <p className="text-sm font-black mt-1 flex items-center gap-2 text-green-500">
                <ShieldCheck size={14}/> Verified
              </p>
            </div>
          </div>

          {!user.isPremium && (
            <button className="w-full mt-8 bg-yellow-500 text-black py-4 rounded-2xl font-black shadow-lg shadow-yellow-500/20 hover:scale-[1.02] transition-transform">
              Upgrade to Premium
            </button>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Profile;