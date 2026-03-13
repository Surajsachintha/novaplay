import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, query } from 'firebase/firestore';
import { Link } from 'react-router';
import Layout from '../components/Layout';
import { Play, Clock, Film, Eye, TrendingUp, Info } from 'lucide-react'; // Eye icon එක එක් කළා
import { motion, AnimatePresence } from 'framer-motion';

const Home = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeYear, setActiveYear] = useState("All");

  // Views format කිරීමට (උදා: 1500 -> 1.5K)
  const formatViews = (views) => {
    if (!views) return "0";
    if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M';
    if (views >= 1000) return (views / 1000).toFixed(1) + 'K';
    return views.toString();
  };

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
        setTimeout(() => setLoading(false), 800);
      }
    };
    fetchMovies();
  }, []);

  const filteredMovies = movies.filter(movie => {
    const matchesSearch = movie.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === "All" || movie.category === activeCategory;
    let matchesYear = true;
    if (activeYear !== "All") {
      matchesYear = activeYear === "Earlier" ? parseInt(movie.year) < 2020 : movie.year?.toString() === activeYear;
    }
    return matchesSearch && matchesCategory && matchesYear;
  });

  const SkeletonCard = () => (
    <div className="space-y-4 animate-pulse">
      <div className="aspect-[16/10] bg-zinc-800 rounded-[2.5rem]"></div>
      <div className="h-4 bg-zinc-800 rounded w-3/4 mx-2"></div>
      <div className="h-3 bg-zinc-800 rounded w-1/2 mx-2"></div>
    </div>
  );

  if (loading) {
    return (
      <Layout searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={movies}
        activeCategory={activeCategory} setActiveCategory={setActiveCategory}
        activeYear={activeYear} setActiveYear={setActiveYear}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 px-6 mt-10">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(n => <SkeletonCard key={n} />)}
        </div>
      </Layout>
    );
  }

  const featured = movies[0];

  return (
    <Layout 
      searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={movies}
      activeCategory={activeCategory} setActiveCategory={setActiveCategory}
      activeYear={activeYear} setActiveYear={setActiveYear}
    >
      <div className="space-y-12 pb-20">
        
        {/* --- HERO SECTION --- */}
        <AnimatePresence>
          {searchTerm === "" && activeCategory === "All" && activeYear === "All" && featured && (
            <motion.section 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative h-[70vh] md:h-[80vh] mx-4 md:mx-0 rounded-[3.5rem] overflow-hidden group border border-white/5 shadow-2xl"
            >
              <img src={featured.thumbnailUrl} alt="featured" className="w-full h-full object-cover transition-transform duration-[3s] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/30 to-transparent">
                <div className="absolute bottom-0 left-0 p-8 md:p-20 w-full md:w-3/4 space-y-6">
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
                    <span className="bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-[0.2em]">
                      Trending Now
                    </span>
                  </motion.div>
                  <h1 className="text-5xl md:text-8xl font-black text-white tracking-tighter leading-[0.9] drop-shadow-2xl">
                    {featured.title}
                  </h1>
                  <div className="flex items-center gap-6 text-zinc-300 font-bold text-sm">
                    <span className="flex items-center gap-2 bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-lg">
                      <Eye size={18} /> {formatViews(featured.views)} Views
                    </span>
                    <span className="w-1.5 h-1.5 bg-zinc-700 rounded-full"></span>
                    <span>{featured.year}</span>
                    <span className="w-1.5 h-1.5 bg-zinc-700 rounded-full"></span>
                    <span>{featured.category}</span>
                  </div>
                  <div className="flex flex-wrap gap-4 pt-4">
                    <Link to={`/watch/${featured.id}`} className="bg-white text-black px-12 py-4 rounded-2xl font-black flex items-center gap-3 hover:bg-indigo-600 hover:text-white transition-all transform active:scale-95 shadow-xl">
                      <Play size={22} fill="currentColor" /> WATCH NOW
                    </Link>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* --- MOVIE GRID SECTION --- */}
        <section className="px-4 md:px-0">
          <div className="flex items-center justify-between mb-12">
            <div className="space-y-1">
              <h2 className="text-4xl font-black uppercase tracking-tighter dark:text-white leading-none">
                {searchTerm ? `Found Titles` : (activeCategory !== "All" ? activeCategory : "Discovery")}
              </h2>
              <div className="h-1.5 w-12 bg-indigo-600 rounded-full"></div>
            </div>
          </div>

          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
            {filteredMovies.map((movie, index) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
                key={movie.id}
              >
                <Link to={`/watch/${movie.id}`} className="group block">
                  <div className="relative aspect-[16/10] rounded-[2.8rem] overflow-hidden shadow-2xl transition-all duration-500 group-hover:-translate-y-3">
                    <img src={movie.thumbnailUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={movie.title}/>
                    
                    {/* View Count Overlay (Top Right) */}
                    <div className="absolute top-5 right-5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                       <div className="bg-black/50 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-1.5">
                          <Eye size={12} className="text-indigo-400" /> {formatViews(movie.views)}
                       </div>
                    </div>

                    {movie.isPremium && (
                      <div className="absolute top-5 left-5">
                        <span className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[9px] font-black px-3 py-1.5 rounded-xl shadow-lg uppercase tracking-wider">
                          PREMIUM
                        </span>
                      </div>
                    )}
                    
                    <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-2xl">
                           <Play size={20} fill="black" className="ml-1" />
                        </div>
                        <div className="bg-indigo-600 text-white p-3 rounded-full shadow-2xl">
                           <TrendingUp size={18} />
                        </div>
                    </div>
                  </div>

                  <div className="mt-6 px-3 space-y-2">
                    <h3 className="text-xl font-bold dark:text-gray-100 group-hover:text-indigo-500 transition-colors duration-300 truncate tracking-tight">
                      {movie.title}
                    </h3>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-black uppercase tracking-[0.15em]">
                        <span>{movie.year}</span>
                        <span className="w-1 h-1 bg-zinc-800 rounded-full"></span>
                        <span>{movie.category}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold">
                        <Eye size={14} className="text-zinc-600" />
                        {formatViews(movie.views)}
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>

          {filteredMovies.length === 0 && (
             <div className="text-center py-40 border-2 border-dashed border-zinc-900 rounded-[3rem]">
                <Film className="mx-auto text-zinc-800 mb-6" size={60} />
                <h3 className="text-2xl font-black text-zinc-600 uppercase">No Matches Found</h3>
                <p className="text-zinc-500 mt-2">Try searching for something else.</p>
             </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Home;