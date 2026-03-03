import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { Link } from 'react-router';
import Layout from '../components/Layout';
import { Play, Film, Loader2, Sparkles, TrendingUp, Clock } from 'lucide-react';

const Home = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        // 'movies' collection එකේ දත්ත අලුත්ම ඒවා මුලින් එන සේ (Order by timestamp) ලබා ගැනීම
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

  // --- LOADING STATE ---
  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
          <Loader2 className="animate-spin text-red-600" size={48} />
          <p className="text-zinc-500 font-medium animate-pulse">Loading Movies...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-12 pb-20">
        
        {/* --- HERO / FEATURED SECTION --- */}
        {movies.length > 0 && (
          <section className="relative h-[400px] md:h-[500px] rounded-3xl overflow-hidden shadow-2xl group">
            <img 
              src={movies[0].thumbnailUrl} 
              alt="featured" 
              className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent flex flex-col justify-end p-8 md:p-12">
              <div className="flex items-center gap-2 mb-4">
                <span className="bg-red-600 text-white text-[10px] font-black px-2 py-1 rounded-md uppercase tracking-widest">Featured</span>
                {movies[0].isPremium && <span className="bg-yellow-500 text-black text-[10px] font-black px-2 py-1 rounded-md uppercase tracking-widest flex items-center gap-1">Premium</span>}
              </div>
              <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter drop-shadow-md">
                {movies[0].title}
              </h1>
              <div className="flex items-center gap-4">
                <Link 
                  to={`/watch/${movies[0].id}`}
                  className="bg-white text-black px-8 py-3 rounded-full font-bold flex items-center gap-2 hover:bg-red-600 hover:text-white transition-all shadow-xl active:scale-95"
                >
                  <Play size={20} fill="currentColor" /> Watch Now
                </Link>
                <span className="text-zinc-300 text-sm font-medium">{movies[0].views.toLocaleString()} viewers</span>
              </div>
            </div>
          </section>
        )}

        {/* --- TRENDING MOVIES GRID --- */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-600/10 rounded-lg">
                <TrendingUp className="text-red-600" size={24} />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-tighter dark:text-white">Recommended For You</h2>
            </div>
            <div className="h-[1px] flex-1 bg-zinc-200 dark:bg-zinc-800 mx-6 hidden md:block"></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {movies.map((movie) => (
              <Link 
                to={`/watch/${movie.id}`} 
                key={movie.id} 
                className="group relative flex flex-col space-y-3"
              >
                {/* Thumbnail Container */}
                <div className="relative aspect-video rounded-2xl overflow-hidden shadow-lg ring-1 ring-zinc-200 dark:ring-zinc-800">
                  <img 
                    src={movie.thumbnailUrl} 
                    className="w-full h-full object-cover transition-all duration-500 group-hover:scale-110 group-hover:blur-[2px]" 
                    alt={movie.title}
                  />
                  
                  {/* Overlay on Hover */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center">
                     <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center shadow-2xl transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                        <Play size={24} fill="white" className="text-white ml-1" />
                     </div>
                  </div>

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 flex flex-col gap-2">
                    {movie.isPremium && (
                      <span className="bg-yellow-500 text-black text-[9px] font-black px-2 py-1 rounded shadow-lg flex items-center gap-1">
                         PREMIUM
                      </span>
                    )}
                  </div>

                  {/* Duration Badge */}
                  <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1.5">
                    <Clock size={10} /> {movie.duration || "N/A"}
                  </div>
                </div>

                {/* Movie Info */}
                <div className="px-1">
                  <h3 className="text-sm md:text-base font-bold dark:text-zinc-100 line-clamp-1 group-hover:text-red-600 transition-colors">
                    {movie.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1.5 text-xs text-zinc-500 font-medium uppercase tracking-wider">
                    <span>{movie.views.toLocaleString()} Views</span>
                    <span>•</span>
                    <span>{movie.year || "2025"}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Empty State */}
        {!loading && movies.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
             <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-4">
                <Film className="text-zinc-400" size={32} />
             </div>
             <h3 className="text-xl font-bold">No Movies Found</h3>
             <p className="text-zinc-500 text-sm mt-1">Firestore එකට movies ඇතුළත් කර ඇති බව තහවුරු කරගන්න.</p>
          </div>
        )}

      </div>
    </Layout>
  );
};

export default Home;