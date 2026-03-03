import React from 'react';
import Layout from '../components/Layout';
import { Link } from 'react-router';

const Movies = () => {
  return (
    <Layout>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">All Movies</h2>
        <select className="bg-gray-100 dark:bg-gray-800 p-2 rounded-lg text-sm outline-none">
          <option>Action</option>
          <option>Comedy</option>
          <option>Horror</option>
        </select>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((id) => (
          <Link to={`/watch?v=movie${id}`} key={id} className="group">
            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-3 shadow-lg">
              <img src={`https://picsum.photos/seed/movie${id}/400/600`} alt="movie" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <button className="w-full bg-red-600 text-white py-2 rounded-xl font-bold text-sm">Watch Now</button>
              </div>
            </div>
            <h3 className="font-bold text-sm line-clamp-1">Movie Title {id}</h3>
            <p className="text-xs text-gray-500">2026 • 2h 15m</p>
          </Link>
        ))}
      </div>
    </Layout>
  );
};

export default Movies;