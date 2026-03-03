import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, query } from 'firebase/firestore';
import { Link } from 'react-router';
import Layout from '../components/Layout';
import { Play, TrendingUp, Clock, Sparkles, Film } from 'lucide-react';

const Home = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  // Nova Logo SVG Component (Internal Use)
  const NovaLogo = ({ size = 36, className = "" }) => (
    <svg 
      width={size} height={size} viewBox="0 0 100 100" fill="none" 
      xmlns="http://www.w3.org/2000/svg" className={className}
    >
      <defs>
        <linearGradient id="novaGradientComp" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill="url(#novaGradientComp)" />
      <path d="M30 30H45L65 55V30H75V70H60L40 45V70H30V30Z" fill="white" />
    </svg>
  );

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const moviesQuery = query(collection(db, "movies"));
        const querySnapshot = await getDocs(moviesQuery);
        const moviesList = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setMovies(moviesList);
      } catch (error) {
        console.error("Firestore Fetch Error:", error);
      } finally {
        // දත්ත ලැබුණු පසු internal loading එක අයින් කිරීම
        setLoading(false);
      }
    };

    fetchMovies();
  }, []);

  // --- INTERNAL LOADING STATE ---
  // (ප්‍රධාන Splash Screen එක අයින් වූ පසු දත්ත load වන තුරු පෙන්වීමට)
  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <NovaLogo size={60} className="animate-pulse" />
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.4em] animate-pulse">
            Loading Library
          </p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="animate-in fade-in duration-1000 space-y-16 pb-20">
        
        {/* --- HERO / FEATURED SECTION --- */}
        {movies.length > 0 && (
          <section className="relative h-[550px] md:h-[700px] rounded-[2.5rem] overflow-hidden shadow-2xl group mx-4 md:mx-0 border border-white/5">
            <img 
              src={movies[0].thumbnailUrl} 
              alt="featured" 
              className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
            {/* Overlay Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/30 to-transparent flex flex-col justify-end p-8 md:p-16">
              <div className="flex items-center gap-3 mb-6">
                <span className="bg-indigo-600 text-white text-[11px] font-black px-4 py-2 rounded-full uppercase tracking-widest shadow-xl shadow-indigo-600/30 flex items-center gap-2">
                  <Sparkles size={14} /> Featured
                </span>
                {movies[0].isPremium && (
                    <span className="bg-amber-400 text-black text-[11px] font-black px-4 py-2 rounded-full uppercase tracking-widest shadow-lg">Premium</span>
                )}
              </div>
              
              <h1 className="text-5xl md:text-8xl font-black text-white mb-8 tracking-tighter leading-[0.9] drop-shadow-2xl">
                {movies[0].title}
              </h1>

              <div className="flex items-center gap-6">
                <Link 
                  to={`/watch/${movies[0].id}`}
                  className="bg-white text-black px-12 py-4 rounded-full font-black text-lg flex items-center gap-3 hover:bg-indigo-600 hover:text-white transition-all shadow-2xl active:scale-95 transform"
                >
                  <Play size={24} fill="currentColor" /> WATCH NOW
                </Link>
                <div className="hidden sm:block">
                    <p className="text-white font-bold text-lg">{movies[0].views?.toLocaleString() || 0}</p>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Viewers</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* --- RECOMMENDED GRID --- */}
        <section className="px-4 md:px-0">
          <div className="flex items-center gap-4 mb-12">
            <div className="w-14 h-14 bg-indigo-600/10 rounded-2xl flex items-center justify-center border border-indigo-600/20">
              <TrendingUp className="text-indigo-500" size={28} />
            </div>
            <div>
              <h2 className="text-4xl font-black uppercase tracking-tighter text-white leading-none">Recommended</h2>
              <div className="h-1 w-16 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full mt-2"></div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
            {movies.map((movie) => (
              <Link 
                to={`/watch/${movie.id}`} 
                key={movie.id} 
                className="group flex flex-col space-y-5"
              >
                {/* Thumbnail Container */}
                <div className="relative aspect-[16/10] rounded-[2.2rem] overflow-hidden shadow-2xl ring-1 ring-white/5 transition-all group-hover:ring-indigo-500/50">
                  <img 
                    src={movie.thumbnailUrl} 
                    className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110" 
                    alt={movie.title}
                  />
                  
                  {/* Hover Play Icon */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center backdrop-blur-[3px]">
                     <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-2xl transform scale-50 group-hover:scale-100 transition-all duration-500">
                        <Play size={32} fill="black" className="ml-1 text-black" />
                     </div>
                  </div>

                  {/* Top Badge */}
                  <div className="absolute top-5 left-5">
                    {movie.isPremium && (
                      <span className="bg-indigo-600 text-white text-[10px] font-black px-3 py-1.5 rounded-xl shadow-2xl border border-indigo-400/30">
                        PREMIUM
                      </span>
                    )}
                  </div>

                  {/* Bottom Duration Badge */}
                  <div className="absolute bottom-5 right-5 bg-black/70 backdrop-blur-2xl text-white text-[10px] font-bold px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
                    <Clock size={12} className="text-indigo-400" /> {movie.duration || "2h 15m"}
                  </div>
                </div>

                {/* Movie Title & Info */}
                <div className="px-3">
                  <h3 className="text-xl font-bold text-gray-100 line-clamp-1 group-hover:text-indigo-400 transition-colors duration-300">
                    {movie.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-2 text-[12px] text-gray-500 font-bold uppercase tracking-[0.15em]">
                    <span>{movie.views?.toLocaleString() || 0} Views</span>
                    <span className="w-1.5 h-1.5 bg-gray-800 rounded-full"></span>
                    <span>{movie.year || "2025"}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* --- EMPTY STATE --- */}
        {!loading && movies.length === 0 && (
          <div className="flex flex-col items-center justify-center py-40 text-center">
             <div className="w-24 h-24 bg-gray-900 rounded-full flex items-center justify-center mb-6 border border-gray-800 animate-pulse">
                <Film className="text-gray-600" size={40} />
             </div>
             <h3 className="text-2xl font-black text-white">No Movies Found</h3>
             <p className="text-gray-500 mt-2 max-w-xs mx-auto">Firestore එකට movies ඇතුළත් කර ඇති බව තහවුරු කරගන්න.</p>
          </div>
        )}

      </div>
    </Layout>
  );
};

export default Home;