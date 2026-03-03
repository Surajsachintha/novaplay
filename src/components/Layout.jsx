import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LogIn, LogOut, Crown, Mail, User, ChevronDown, Settings, 
  Home, Compass, PlaySquare, Clock, ThumbsUp, Menu, X, CreditCard 
} from 'lucide-react';
import { Link, useLocation } from 'react-router';

const Layout = ({ children }) => {
  const { user, login, logout } = useAuth();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 1024) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (window.innerWidth <= 1024) {
      setIsSidebarOpen(false);
    }
  }, [location.pathname]);

  const menuItems = [
    { icon: <Home size={20} />, label: 'Home', path: '/' },
    { icon: <Compass size={20} />, label: 'Trending', path: '/trending' },
    { icon: <PlaySquare size={20} />, label: 'Subscriptions', path: '/subs' },
    { icon: <CreditCard size={20} />, label: 'Pricing', path: '/pricing' }, 
    { icon: <Clock size={20} />, label: 'History', path: '/history' },
    { icon: <ThumbsUp size={20} />, label: 'Liked Videos', path: '/liked' },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
      
      {/* --- TOP NAVBAR --- */}
      {/* Navbar එක සියල්ලටම උඩින් තිබිය යුතු නිසා z-[300] ලබා දෙන ලදී */}
      <nav className="h-16 border-b dark:border-zinc-800 flex items-center justify-between px-4 sticky top-0 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md z-[300]">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
          >
            <Menu size={22} />
          </button>
          
          <Link to="/" className="flex items-center gap-3 group">
            <svg width="36" height="36" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="group-hover:scale-105 transition-transform duration-300 shadow-lg shadow-indigo-600/20 rounded-xl">
              <defs>
                <linearGradient id="novaGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="100%" stopColor="#9333EA" />
                </linearGradient>
              </defs>
              <rect width="100" height="100" rx="24" fill="url(#novaGradient)" />
              <path d="M30 30H45L65 55V30H75V70H60L40 45V70H30V30Z" fill="white" />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="text-xl font-black tracking-tighter uppercase dark:text-white">Nova<span className="text-indigo-600">Play</span></span>
              <span className="text-[9px] font-bold text-zinc-500 tracking-[0.2em] uppercase mt-0.5">Premium Stream</span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          {user && !user?.isPremium && (
            <Link to="/pricing" className="hidden md:flex items-center gap-2 bg-indigo-600/10 text-indigo-600 px-4 py-2 rounded-full text-xs font-black hover:bg-indigo-600 hover:text-white transition-all">
              <Crown size={14} fill="currentColor" /> GO VIP
            </Link>
          )}

          {user ? (
            <div className="relative">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center gap-2 p-1 pr-3 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-all border border-zinc-200 dark:border-zinc-800"
              >
                <div className="relative">
                  <img src={user.photoURL} alt="profile" className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                  {user.isPremium && (
                    <div className="absolute -top-1 -right-1 bg-yellow-500 rounded-full p-0.5 border-2 border-white dark:border-zinc-950 shadow-sm">
                      <Crown size={8} className="text-black" fill="currentColor" />
                    </div>
                  )}
                </div>
                <ChevronDown size={14} className={`text-zinc-500 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMenuOpen && (
                <>
                  <div className="fixed inset-0 z-[-1]" onClick={() => setIsMenuOpen(false)}></div>
                  <div className="absolute right-0 mt-3 w-72 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-100 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                    <div className="p-5 border-b dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col items-center text-center">
                       <img src={user.photoURL} alt="large profile" className="w-16 h-16 rounded-full border-4 border-white dark:border-zinc-800 shadow-md mb-3" referrerPolicy="no-referrer" />
                      <p className="text-sm font-bold truncate w-full">{user.displayName}</p>
                      <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 mt-1">
                        <Mail size={12} />
                        <span className="truncate max-w-[180px]">{user.email}</span>
                      </div>
                    </div>
                    <div className="p-2">
                      <Link to="/profile" onClick={() => setIsMenuOpen(false)} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition-colors">
                        <User size={18} className="text-zinc-400" /> My Profile
                      </Link>
                      <button onClick={() => { logout(); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-colors">
                        <LogOut size={18} /> Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button onClick={login} className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-full text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg">
              <LogIn size={18} /> Sign In
            </button>
          )}
        </div>
      </nav>

      <div className="flex">
        {/* --- SIDEBAR --- */}
        {/* 
            Video Controls (z-120) වලට වඩා උඩින් පෙනීමටSidebar එකට z-[250] ලබා දෙන ලදී. 
            Mobile වලදී fixed ද Desktop වලදී sticky ද වේ.
        */}
        <aside 
          className={`fixed lg:sticky top-16 h-[calc(100vh-64px)] bg-white dark:bg-zinc-950 border-r dark:border-zinc-800 transition-all duration-300 z-[250]
          ${isSidebarOpen ? 'w-64 translate-x-0' : 'w-0 lg:w-20 -translate-x-full lg:translate-x-0 overflow-hidden'}`}
        >
          <div className="p-3 space-y-1">
            {menuItems.map((item, index) => (
              <Link 
                key={index}
                to={item.path}
                className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-colors group
                  ${location.pathname === item.path 
                    ? 'bg-indigo-600/10 text-indigo-600' 
                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500'}`}
              >
                <div className={`${location.pathname === item.path ? 'text-indigo-600' : 'text-zinc-500 group-hover:text-indigo-600'} transition-colors`}>
                  {item.icon}
                </div>
                <span className={`text-sm font-bold tracking-tight whitespace-nowrap ${!isSidebarOpen && 'lg:hidden'}`}>
                  {item.label}
                </span>
              </Link>
            ))}
          </div>

          {isSidebarOpen && user?.isPremium && (
             <div className="m-4 p-4 bg-gradient-to-br from-indigo-500/10 to-violet-600/10 rounded-2xl border border-indigo-500/20 animate-pulse">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 mb-1">
                   <Crown size={16} fill="currentColor" />
                   <span className="text-[10px] font-black uppercase tracking-wider">Nova VIP Member</span>
                </div>
                <p className="text-[10px] text-zinc-500 leading-tight">Ultra HD access active.</p>
             </div>
          )}
        </aside>

        {/* --- MAIN PAGE --- */}
        <main className="flex-1 min-w-0 p-0 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile Sidebar Overlay */}
      {/* 
          වීඩියෝවට උඩින් සහ Sidebar එකට යටින් තිබීමට z-[200] භාවිතා කරන ලදී. 
          Video player එක z-120 නිසා මෙය එය වැසීමට ප්‍රමාණවත්ය.
      */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-[200] lg:hidden backdrop-blur-sm transition-opacity" 
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}
    </div>
  );
};

export default Layout;