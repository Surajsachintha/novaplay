import React from 'react';
import Layout from '../components/Layout';

const TVSeries = () => {
  return (
    <Layout>
      <h2 className="text-2xl font-bold mb-6">TV Series Library</h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {[1, 2, 3, 4, 5, 6].map((id) => (
          <div key={id} className="group cursor-pointer">
            <div className="relative">
              {/* Playlist Stack Effect */}
              <div className="absolute -top-2 left-4 right-4 h-full bg-gray-300 dark:bg-gray-700 rounded-2xl -z-10 opacity-40"></div>
              <div className="absolute -top-1 left-2 right-2 h-full bg-gray-400 dark:bg-gray-600 rounded-2xl -z-10 opacity-60"></div>
              
              <div className="relative aspect-video rounded-2xl overflow-hidden shadow-xl">
                <img src={`https://picsum.photos/seed/series${id}/800/450`} alt="series" className="w-full h-full object-cover" />
                <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-white uppercase tracking-tighter">
                  New Season
                </div>
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
              </div>
            </div>
            
            <div className="mt-4 flex justify-between items-start">
              <div>
                <h3 className="font-bold text-lg">Series Name {id}</h3>
                <p className="text-xs text-gray-500">Season {id} • 12 Episodes</p>
              </div>
              <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold px-2 py-1 rounded">HD</span>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
};

export default TVSeries;