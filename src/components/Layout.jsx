import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LogIn, LogOut, Crown, Mail, User, ChevronDown, 
  Home, Compass, PlaySquare, Clock, ThumbsUp, Menu, X, CreditCard,
  Search, SlidersHorizontal, Film, Calendar 
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';

const Layout = ({ 
  children, 
  searchQuery, 
  setSearchQuery, 
  allMovies = [], 
  activeCategory, 
  setActiveCategory,
  activeYear,
  setActiveYear 
}) => {
  const { user, login, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false); 
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  const categories = ["All", "Drama", "Action", "Comedy", "Horror", "Romance", "Thriller", "Sci-Fi", "Crime", "Animation"];
  const years = ["All", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "Earlier"];

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 1024) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (window.innerWidth <= 1024) {
      setIsSidebarOpen(false);
    }
    setIsFilterOpen(false);
  }, [location.pathname]);

  const suggestions = searchQuery && searchQuery.trim() !== "" 
    ? allMovies.filter(m => m.title.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 6)
    : [];

  const menuItems = [
    { icon: <Home size={20} />, label: 'Home', path: '/' },
    { icon: <Compass size={20} />, label: 'Trending', path: '/trending' },
    { icon: <PlaySquare size={20} />, label: 'Subscriptions', path: '/subs' },
    { icon: <CreditCard size={20} />, label: 'Pricing', path: '/pricing' }, 
    { icon: <Clock size={20} />, label: 'History', path: '/history' },
    { icon: <ThumbsUp size={20} />, label: 'Liked Videos', path: '/liked' },
  ];

  return (
    // මුළු පිටුවම dark mode එකේ තබා ගැනීමට dark class එක සහ bg-zinc-950 ස්ථිරවම යොදන ලදී.
    <div className="dark min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      
      {/* --- TOP NAVBAR --- */}
      <nav className="h-16 border-b border-zinc-800 flex items-center justify-between px-4 sticky top-0 bg-zinc-950/90 backdrop-blur-md z-[300]">
        <div className="flex items-center gap-4 flex-1">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-zinc-800 rounded-full transition-colors"
          >
            <Menu size={22} />
          </button>
          
          <Link to="/" className="flex items-center gap-3 group">
            <svg width="36" height="36" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="group-hover:scale-105 transition-transform duration-300 shadow-lg shadow-indigo-600/20 rounded-xl shrink-0">
              <defs>
                <linearGradient id="novaGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="100%" stopColor="#9333EA" />
                </linearGradient>
              </defs>
              <rect width="100" height="100" rx="24" fill="url(#novaGradient)" />
              <path d="M30 30H45L65 55V30H75V70H60L40 45V70H30V30Z" fill="white" />
            </svg>
            <div className="hidden sm:flex flex-col leading-none">
              <span className="text-xl font-black tracking-tighter uppercase text-white">Nova<span className="text-indigo-600">Play</span></span>
              <span className="text-[9px] font-bold text-zinc-500 tracking-[0.2em] uppercase mt-0.5">Premium Stream</span>
            </div>
          </Link>
        </div>

        {/* --- SEARCH BAR + MEGA FILTER --- */}
        <div className="flex-[1.5] max-w-lg mx-4 hidden md:flex items-center gap-2 relative" ref={searchRef}>
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-indigo-500 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search movies..." 
              value={searchQuery}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              className="w-full bg-zinc-900 border border-transparent focus:border-indigo-500/50 outline-none rounded-full py-2.5 pl-12 pr-4 text-sm font-medium transition-all text-white"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-[500]">
                {suggestions.map(m => (
                  <button key={m.id} onClick={() => { navigate(`/watch/${m.id}`); setSearchQuery(""); }} className="w-full flex items-center gap-3 p-3 hover:bg-zinc-800/50 text-left">
                    <img src={m.thumbnailUrl} className="w-12 h-7 rounded object-cover bg-zinc-800" alt=""/>
                    <span className="text-sm font-bold truncate">{m.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button 
            onClick={() => setIsFilterOpen(true)}
            className={`p-2.5 rounded-full transition-all border ${(activeCategory !== "All" || activeYear !== "All") ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-zinc-900 border-transparent text-zinc-500 hover:text-indigo-500'}`}
          >
            <SlidersHorizontal size={20} />
          </button>
        </div>

        <div className="flex items-center gap-4 flex-1 justify-end">
          {user && !user?.isPremium && (
            <Link to="/pricing" className="hidden lg:flex items-center gap-2 bg-indigo-600/10 text-indigo-600 px-4 py-2 rounded-full text-xs font-black hover:bg-indigo-600 hover:text-white transition-all">
              <Crown size={14} fill="currentColor" /> GO VIP
            </Link>
          )}

          {user ? (
            <div className="relative">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center gap-2 p-1 pr-3 rounded-full hover:bg-zinc-900 transition-all border border-zinc-800"
              >
                <div className="relative">
                  <img src={user.photoURL} alt="profile" className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                  {user.isPremium && (
                    <div className="absolute -top-1 -right-1 bg-yellow-500 rounded-full p-0.5 border-2 border-zinc-950 shadow-sm">
                      <Crown size={8} className="text-black" fill="currentColor" />
                    </div>
                  )}
                </div>
                <ChevronDown size={14} className={`text-zinc-500 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMenuOpen && (
                <>
                  <div className="fixed inset-0 z-[-1]" onClick={() => setIsMenuOpen(false)}></div>
                  <div className="absolute right-0 mt-3 w-72 bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                    <div className="p-5 border-b border-zinc-800 bg-zinc-900/50 flex flex-col items-center text-center">
                       <img src={user.photoURL} alt="large profile" className="w-16 h-16 rounded-full border-4 border-zinc-800 shadow-md mb-3" referrerPolicy="no-referrer" />
                      <p className="text-sm font-bold truncate w-full text-white">{user.displayName}</p>
                      <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 mt-1">
                        <Mail size={12} />
                        <span className="truncate max-w-[180px]">{user.email}</span>
                      </div>
                    </div>
                    <div className="p-2">
                      <Link to="/profile" onClick={() => setIsMenuOpen(false)} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium hover:bg-zinc-800 rounded-xl transition-colors text-zinc-300">
                        <User size={18} className="text-zinc-400" /> My Profile
                      </Link>
                      <button onClick={() => { logout(); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-red-500 hover:bg-red-900/10 rounded-xl transition-colors">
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

      {/* --- MEGA FILTER MODAL POPUP --- */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsFilterOpen(false)}></div>
          <div className="relative bg-zinc-900 w-full max-w-2xl rounded-[3rem] shadow-2xl border border-zinc-800 overflow-hidden animate-in zoom-in-95 duration-300">
             
             <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <div>
                   <h3 className="text-3xl font-black uppercase tracking-tighter text-white">Mega Filter</h3>
                   <p className="text-xs font-bold text-zinc-500 uppercase mt-1">Refine your experience</p>
                </div>
                <button onClick={() => setIsFilterOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-zinc-800 rounded-full transition-colors"><X size={24} /></button>
             </div>

             <div className="p-8 overflow-y-auto max-h-[65vh]">
                <div className="mb-10">
                   <div className="flex items-center gap-2 mb-6 text-indigo-500">
                      <Film size={18} />
                      <h4 className="text-xs font-black uppercase tracking-widest">Select Genre</h4>
                   </div>
                   <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                     {categories.map((cat) => (
                       <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-4 py-3 rounded-2xl text-[11px] font-black uppercase tracking-wider border transition-all ${activeCategory === cat ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-zinc-800 border-transparent text-zinc-500 hover:border-indigo-500/50'}`}>
                         {cat}
                       </button>
                     ))}
                   </div>
                </div>

                <div className="mb-6">
                   <div className="flex items-center gap-2 mb-6 text-indigo-500">
                      <Calendar size={18} />
                      <h4 className="text-xs font-black uppercase tracking-widest">Release Year</h4>
                   </div>
                   <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                     {years.map((y) => (
                       <button key={y} onClick={() => setActiveYear(y)} className={`px-4 py-3 rounded-2xl text-[11px] font-black border transition-all ${activeYear === y ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-zinc-800 border-transparent text-zinc-500 hover:border-indigo-500/50'}`}>
                         {y}
                       </button>
                     ))}
                   </div>
                </div>
             </div>

             <div className="p-8 bg-zinc-900/50 border-t border-zinc-800 flex gap-4">
                <button onClick={() => { setActiveCategory("All"); setActiveYear("All"); }} className="flex-1 py-4 text-xs font-black uppercase tracking-widest border border-zinc-800 rounded-2xl hover:bg-zinc-800 transition-colors">Reset</button>
                <button onClick={() => setIsFilterOpen(false)} className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20 hover:scale-[1.02] transition-transform">Apply Filters</button>
             </div>

          </div>
        </div>
      )}

      <div className="flex">
        {/* --- SIDEBAR --- */}
        <aside 
          className={`fixed lg:sticky top-16 h-[calc(100vh-64px)] bg-zinc-950 border-r border-zinc-800 transition-all duration-300 z-[250]
          ${isSidebarOpen ? 'w-64 translate-x-0' : 'w-0 lg:w-20 -translate-x-full lg:translate-x-0 overflow-hidden'}`}
        >
          <div className="p-3 space-y-1">
            {menuItems.map((item, index) => (
              <Link 
                key={index}
                to={item.path}
                className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-colors group
                  ${location.pathname === item.path 
                    ? 'bg-indigo-600/10 text-indigo-500' 
                    : 'hover:bg-zinc-900 text-zinc-500'}`}
              >
                <div className={`${location.pathname === item.path ? 'text-indigo-500' : 'text-zinc-500 group-hover:text-indigo-500'} transition-colors`}>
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
                <div className="flex items-center gap-2 text-indigo-400 mb-1">
                   <Crown size={16} fill="currentColor" />
                   <span className="text-[10px] font-black uppercase tracking-wider">Nova VIP Member</span>
                </div>
                <p className="text-[10px] text-zinc-500 leading-tight">Ultra HD access active.</p>
             </div>
          )}
        </aside>

        {/* --- MAIN PAGE --- */}
        <main className="flex-1 min-w-0 p-0 lg:p-8 bg-zinc-950">
          {children}
        </main>
      </div>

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