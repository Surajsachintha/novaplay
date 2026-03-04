import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, query } from 'firebase/firestore';
import { Link } from 'react-router';
import Layout from '../components/Layout';
import { Play, TrendingUp, Clock, Sparkles, Film } from 'lucide-react';

const Home = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Filtering States
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeYear, setActiveYear] = useState("All");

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
        setLoading(false);
      }
    };

    fetchMovies();
  }, []);

  // SEARCH + CATEGORY + YEAR Filter Logic
  const filteredMovies = movies.filter(movie => {
    const matchesSearch = movie.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === "All" || movie.category === activeCategory;
    
    let matchesYear = true;
    if (activeYear !== "All") {
      if (activeYear === "Earlier") {
        matchesYear = parseInt(movie.year) < 2020;
      } else {
        matchesYear = movie.year?.toString() === activeYear;
      }
    }

    return matchesSearch && matchesCategory && matchesYear;
  });

  if (loading) {
    return (
      <Layout 
        searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={movies}
        activeCategory={activeCategory} setActiveCategory={setActiveCategory}
        activeYear={activeYear} setActiveYear={setActiveYear}
      >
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
    <Layout 
      searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={movies}
      activeCategory={activeCategory} setActiveCategory={setActiveCategory}
      activeYear={activeYear} setActiveYear={setActiveYear}
    >
      <div className="animate-in fade-in duration-1000 space-y-16 pb-20">
        
        {/* --- FEATURED SECTION (Filters නැති විට පමණක් පෙන්වයි) --- */}
        {searchTerm === "" && activeCategory === "All" && activeYear === "All" && movies.length > 0 && (
          <section className="relative h-[550px] md:h-[700px] rounded-[3rem] overflow-hidden shadow-2xl group mx-4 md:mx-0 border border-white/5">
            <img src={movies[0].thumbnailUrl} alt="featured" className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/30 to-transparent flex flex-col justify-end p-8 md:p-16">
              <h1 className="text-5xl md:text-8xl font-black text-white mb-8 tracking-tighter drop-shadow-2xl leading-none">{movies[0].title}</h1>
              <Link to={`/watch/${movies[0].id}`} className="bg-white text-black px-12 py-4 rounded-full font-black text-lg w-fit flex items-center gap-3 hover:bg-indigo-600 hover:text-white transition-all shadow-2xl active:scale-95 transform"><Play size={24} fill="currentColor" /> WATCH NOW</Link>
            </div>
          </section>
        )}

        {/* --- GRID SECTION --- */}
        <section className="px-4 md:px-0">
          <div className="flex items-center gap-4 mb-12">
            <div>
              <h2 className="text-4xl font-black uppercase tracking-tighter dark:text-white leading-none">
                {searchTerm ? `Results` : (activeCategory !== "All" || activeYear !== "All") ? `${activeCategory} ${activeYear !== "All" ? `(${activeYear})` : ""}` : "Recommended"}
              </h2>
              <div className="h-1 w-16 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full mt-2"></div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
            {filteredMovies.map((movie) => (
              <Link to={`/watch/${movie.id}`} key={movie.id} className="group flex flex-col space-y-5">
                <div className="relative aspect-[16/10] rounded-[2.2rem] overflow-hidden shadow-2xl ring-1 ring-white/5 transition-all group-hover:ring-indigo-500/50">
                  <img src={movie.thumbnailUrl} className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110" alt={movie.title}/>
                  {movie.isPremium && <div className="absolute top-5 left-5"><span className="bg-indigo-600 text-white text-[10px] font-black px-3 py-1.5 rounded-xl">PREMIUM</span></div>}
                  <div className="absolute bottom-5 right-5 bg-black/70 backdrop-blur-2xl text-white text-[10px] font-bold px-4 py-2 rounded-full border border-white/10 flex items-center gap-2"><Clock size={12} className="text-indigo-400" /> {movie.duration || "2h 15m"}</div>
                </div>
                <div className="px-3">
                  <h3 className="text-xl font-bold dark:text-gray-100 group-hover:text-indigo-400 transition-colors duration-300 line-clamp-1">{movie.title}</h3>
                  <div className="flex items-center gap-3 mt-2 text-[12px] text-zinc-500 font-bold uppercase tracking-[0.15em]"><span>{movie.views?.toLocaleString()} Views</span><span className="w-1.5 h-1.5 bg-zinc-800 rounded-full"></span><span>{movie.year}</span></div>
                </div>
              </Link>
            ))}
          </div>

          {filteredMovies.length === 0 && (
             <div className="text-center py-40">
                <Film className="mx-auto text-zinc-800 mb-6" size={60} />
                <h3 className="text-2xl font-black">No matches found</h3>
                <p className="text-zinc-500 mt-2">Try adjusting your filters or search terms.</p>
             </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Home;