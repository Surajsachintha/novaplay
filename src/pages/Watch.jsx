import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router';
import axios from 'axios';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';

// Quality & Source Selection Plugins
import 'videojs-contrib-quality-levels';
import 'videojs-hls-quality-selector';

import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { 
  ThumbsUp, Share2, Crown, PlayCircle, 
  X, Loader2, AlertCircle, Info, Languages 
} from 'lucide-react';

// --- LOGIN MODAL ---
const LoginModal = ({ isOpen, onClose }) => {
  const { login } = useAuth();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-white dark:bg-zinc-900 w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
        <button onClick={onClose} className="absolute top-6 right-6 text-zinc-400 hover:text-zinc-100">
          <X size={24} />
        </button>
        <div className="p-10 text-center">
          <div className="w-20 h-20 bg-indigo-600/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <PlayCircle size={40} className="text-indigo-600" />
          </div>
          <h2 className="text-2xl font-black tracking-tight mb-2 dark:text-white">සිනමා අත්දැකීමට එක්වන්න</h2>
          <p className="text-zinc-500 text-sm mb-8">මෙම චිත්‍රපටය නැරඹීමට කරුණාකර ඔබගේ Google ගිණුමෙන් ලොගින් වන්න.</p>
          <button 
            onClick={async () => { await login(); onClose(); }}
            className="w-full bg-zinc-900 dark:bg-white text-white dark:text-black h-14 rounded-2xl font-black flex items-center justify-center gap-3 hover:opacity-90 transition-all active:scale-95 shadow-xl shadow-black/20"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/smartlock/google.svg" className="w-5 h-5" alt="google" />
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MAIN WATCH PAGE ---
const Watch = () => {
  const { videoId } = useParams();
  const { user } = useAuth();
  const [videoData, setVideoData] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [error, setError] = useState(null);
  
  const videoContainerRef = useRef(null);
  const playerRef = useRef(null);

  // 1. Fetch Video Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setError(null);
        const res = await axios.get(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}`);
        setVideoData(res.data);

        // Views increment
        axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/view`).catch(() => {});
      } catch (err) {
        setError("වීඩියෝව සොයාගත නොහැක.");
      }
    };
    fetchData();
  }, [videoId]);

  // 2. Video.js Player Logic with Quality Selector & Subtitles
  useEffect(() => {
    const canPlay = user && (!videoData?.isPremium || user?.isPremium);
    
    if (canPlay && videoData && videoContainerRef.current) {
      // Clear previous player if exists
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }

      // Create video element
      const videoElement = document.createElement('video-js');
      videoElement.className = 'vjs-big-play-centered vjs-theme-city';
      videoContainerRef.current.innerHTML = ''; 
      videoContainerRef.current.appendChild(videoElement);

      const player = playerRef.current = videojs(videoElement, {
        autoplay: true,
        controls: true,
        responsive: true,
        fluid: true,
        aspectRatio: '16:9',
        playbackRates: [0.5, 1, 1.5, 2],
        sources: [{ src: videoData.videoUrl, type: 'application/x-mpegURL' }],
        tracks: videoData.subtitles?.map(sub => ({
          kind: 'captions',
          label: sub.label,
          srclang: sub.srcLang,
          src: sub.src,
          default: sub.isDefault || false
        })),
        controlBar: {
          children: [
            'playToggle',
            'volumePanel',
            'currentTimeDisplay',
            'timeDivider',
            'durationDisplay',
            'progressControl',
            'remainingTimeDisplay',
            'customControlSpacer',
            'subsCapsButton',
            'playbackRateMenuButton',
            'fullscreenToggle',
          ],
        },
      });

      // --- Quality Selector Plugin Initialization ---
      player.ready(() => {
        try {
          // Initialize quality selector
          player.hlsQualitySelector({
            displayCurrentQuality: true,
          });
          console.log("Quality Selector Loaded Successfully");
        } catch (e) {
          console.error("Error initializing quality selector:", e);
        }
      });
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, [videoData, user]);

  if (error) return <Layout><div className="h-[60vh] flex flex-col items-center justify-center text-red-600"><AlertCircle size={48} className="mb-2"/><p>{error}</p></div></Layout>;
  if (!videoData) return <Layout><div className="h-[60vh] flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600" size={40} /></div></Layout>;

  return (
    <Layout>
      <div className="flex flex-col lg:flex-row gap-8 max-w-[1600px] mx-auto">
        <div className="flex-1">
          
          {/* PLAYER CONTAINER */}
          <div className="relative aspect-video bg-zinc-900 rounded-[32px] overflow-hidden shadow-2xl ring-1 ring-white/10">
            {!user ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/95 backdrop-blur-md z-10 p-6 text-center">
                <PlayCircle size={64} className="text-zinc-600 mb-4" />
                <h3 className="text-2xl font-black text-white mb-6">Watch "{videoData.title}"</h3>
                <button onClick={() => setShowLogin(true)} className="bg-indigo-600 text-white px-12 py-4 rounded-full font-black shadow-xl hover:scale-105 transition-transform">Login to Stream</button>
              </div>
            ) : videoData.isPremium && !user.isPremium ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 p-6 text-center z-10">
                <Crown size={64} className="text-yellow-500 mb-4 animate-bounce" />
                <h3 className="text-3xl font-black text-white">Premium Content</h3>
                <p className="text-zinc-500 mt-2 mb-8 max-w-xs">මෙම චිත්‍රපටය නැරඹීමට ඔබගේ සාමාජිකත්වය Premium දක්වා යාවත්කාලීන කරන්න.</p>
                <button className="bg-indigo-600 text-white px-12 py-4 rounded-full font-black shadow-xl">Upgrade Now</button>
              </div>
            ) : (
              <div ref={videoContainerRef} onContextMenu={(e) => e.preventDefault()} className="w-full h-full" />
            )}
          </div>

          {/* VIDEO INFO */}
          <div className="mt-8 px-2">
            <h1 className="text-2xl md:text-3xl font-black tracking-tight dark:text-white leading-tight">{videoData.title}</h1>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mt-6 border-b dark:border-zinc-800 pb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center font-black text-white text-xl">N</div>
                <div>
                  <p className="text-base font-bold dark:text-zinc-100">NovaPlay Original</p>
                  <p className="text-xs text-zinc-500">Premium Streaming • {videoData.views?.toLocaleString()} views</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 px-6 py-2.5 rounded-full font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                  <ThumbsUp size={20} /> Like
                </button>
                <button className="bg-zinc-100 dark:bg-zinc-800 p-3 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                  <Share2 size={20} />
                </button>
              </div>
            </div>

            {videoData.subtitles?.length > 0 && (
              <div className="mt-6 flex items-center gap-2 text-xs font-bold text-indigo-500 bg-indigo-500/10 w-fit px-4 py-2 rounded-full border border-indigo-500/20">
                <Languages size={14} />
                {videoData.subtitles.length} Subtitles Available (Select from player settings)
              </div>
            )}
          </div>
        </div>

        {/* SIDEBAR */}
        <div className="lg:w-[380px] shrink-0">
          <h3 className="text-xs font-black text-zinc-400 mb-6 uppercase tracking-widest flex items-center gap-2"><Info size={14}/> Suggested</h3>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex gap-4 group cursor-pointer p-2 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800">
                <div className="w-32 h-20 shrink-0 rounded-xl overflow-hidden shadow-sm">
                  <img src={`https://picsum.photos/seed/n${i}/300/200`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="rel" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[13px] font-bold line-clamp-2 dark:text-zinc-200 group-hover:text-indigo-600 transition-colors">Upcoming Nova Movie Part {i}</h4>
                  <p className="text-[11px] text-zinc-500 mt-2">Premium Content • 4K</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </Layout>
  );
};

export default Watch;