import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router';
import axios from 'axios';
import Hls from 'hls.js';

import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

import {
  Play, Pause, Volume2, VolumeX, Volume1,
  Maximize, Minimize, Settings, Subtitles,
  ChevronRight, Crown, LogIn, Loader2,
  AlertCircle, ThumbsUp, Share2, Info,
  SkipForward, SkipBack, Check, Languages,
  Eye, Lock, Unlock, Captions
} from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmt = (s) => {
  if (isNaN(s)) return '0:00';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    : `${m}:${String(sec).padStart(2, '0')}`;
};

// ─── Login Modal ─────────────────────────────────────────────────────────────
const LoginModal = ({ isOpen, onClose }) => {
  const { login } = useAuth();
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#0f0f0f] border border-white/10 w-full max-w-sm rounded-2xl p-8 text-center shadow-2xl">
        <div className="w-16 h-16 bg-indigo-600/15 rounded-full flex items-center justify-center mx-auto mb-5">
          <Play size={32} className="text-indigo-500 fill-indigo-500 ml-1" />
        </div>
        <h2 className="text-white text-xl font-bold mb-2">Watch This Video</h2>
        <p className="text-white/50 text-sm mb-7 leading-relaxed">Sign in with your Google account to start streaming.</p>
        <button
          onClick={async () => { await login(); onClose(); }}
          className="w-full bg-white text-black h-12 rounded-full font-semibold flex items-center justify-center gap-3 hover:bg-gray-100 transition-all active:scale-95"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/smartlock/google.svg" className="w-5 h-5" alt="google" />
          Continue with Google
        </button>
      </div>
    </div>
  );
};

// ─── Custom Video Player ──────────────────────────────────────────────────────
const VideoPlayer = ({ src, subtitles = [], videoId, onViewCounted }) => {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const wrapperRef = useRef(null);
  const progressBarRef = useRef(null);
  const controlsTimerRef = useRef(null);
  const clickTimerRef = useRef(null);
  const viewCounted = useRef(false);

  // Core States
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  // Menu States
  const [activeMenu, setActiveMenu] = useState(null); 
  const [currentSub, setCurrentSub] = useState(null);
  const [subSize, setSubSize] = useState(24);
  const [subColor, setSubColor] = useState('#ffffff');
  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(-1);

  // Feedback States
  const [isDragging, setIsDragging] = useState(false);
  const [tooltipPos, setTooltipPos] = useState(0);
  const [hoverTime, setHoverTime] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const [seekIndicator, setSeekIndicator] = useState(null);
  const [centerFlash, setCenterFlash] = useState(null);

  // ── HLS Init ──
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setLoading(true);
    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        setLevels(data.levels.map((l, i) => ({ id: i, label: l.height ? `${l.height}p` : `L${i}` })));
        setLoading(false);
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      setLoading(false);
    }
    return () => hlsRef.current?.destroy();
  }, [src]);

  // ── FORCED SUBTITLE SYNC ──
  const syncSubtitles = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      if (tracks[i].label === currentSub) {
        tracks[i].mode = 'showing';
      } else {
        tracks[i].mode = 'hidden';
      }
    }
  }, [currentSub]);

  useEffect(() => {
    syncSubtitles();
  }, [currentSub, subtitles, loading, syncSubtitles]);

  // ── Video Events ──
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTimeUpdate = () => {
      if (!isDragging) setCurrentTime(video.currentTime);
      if (video.buffered.length > 0) setBuffered(video.buffered.end(video.buffered.length - 1));
      if (!viewCounted.current && video.currentTime > 10) {
        viewCounted.current = true;
        onViewCounted?.();
      }
    };
    const onVolChange = () => { setVolume(video.volume); setMuted(video.muted); };
    
    video.addEventListener('play', () => setPlaying(true));
    video.addEventListener('pause', () => setPlaying(false));
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('durationchange', () => setDuration(video.duration));
    video.addEventListener('volumechange', onVolChange);
    video.addEventListener('waiting', () => setLoading(true));
    video.addEventListener('canplay', () => { setLoading(false); syncSubtitles(); });
    video.addEventListener('loadedmetadata', syncSubtitles);

    return () => {
        video.removeEventListener('timeupdate', onTimeUpdate);
        video.removeEventListener('loadedmetadata', syncSubtitles);
    };
  }, [onViewCounted, isDragging, syncSubtitles]);

  // ── Actions ──
  const togglePlay = () => {
    if (isLocked) return;
    if (videoRef.current.paused) { videoRef.current.play(); setCenterFlash('play'); }
    else { videoRef.current.pause(); setCenterFlash('pause'); }
    setTimeout(() => setCenterFlash(null), 500);
  };

  const handleSeekShift = (direction) => {
    if (isLocked) return;
    const v = videoRef.current;
    if (direction === 'forward') v.currentTime = Math.min(v.currentTime + 10, v.duration);
    else v.currentTime = Math.max(v.currentTime - 10, 0);
    setSeekIndicator(direction === 'forward' ? 'right' : 'left');
    setTimeout(() => setSeekIndicator(null), 600);
  };

  const toggleFullscreen = () => {
    if (isLocked) return;
    if (!document.fullscreenElement) wrapperRef.current?.requestFullscreen();
    else document.exitFullscreen();
  };

  // ── Progress Action (Jump & Drag) ──
  const getXFromEvent = (e) => (e.touches ? e.touches[0].clientX : e.clientX);

  const handleProgressAction = (e, isMoving = false) => {
    if (!progressBarRef.current || !duration || isLocked) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    let x = getXFromEvent(e) - rect.left;
    x = Math.max(0, Math.min(x, rect.width));
    const pct = x / rect.width;
    const time = pct * duration;

    setTooltipPos(x);
    setHoverTime(time);

    if (isDragging || !isMoving) {
      setCurrentTime(time);
      videoRef.current.currentTime = time;
    }
  };

  useEffect(() => {
    const up = () => { setIsDragging(false); setShowTooltip(false); };
    const move = (e) => isDragging && handleProgressAction(e, true);
    if (isDragging) {
      window.addEventListener('mouseup', up);
      window.addEventListener('mousemove', move);
      window.addEventListener('touchend', up);
      window.addEventListener('touchmove', move, { passive: false });
    }
    return () => {
      window.removeEventListener('mouseup', up);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchmove', move);
    };
  }, [isDragging, duration, isLocked]);

  // ── Input & Gestures ──
  const handleGesture = (e) => {
    if (activeMenu) { setActiveMenu(null); return; }
    if (isLocked || e.target.closest('.no-gesture')) return;
    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      const rect = wrapperRef.current.getBoundingClientRect();
      const x = getXFromEvent(e) - rect.left;
      if (x < rect.width * 0.35) handleSeekShift('backward');
      else if (x > rect.width * 0.65) handleSeekShift('forward');
      else setIsZoomed(!isZoomed);
    } else {
      clickTimerRef.current = setTimeout(() => { clickTimerRef.current = null; togglePlay(); }, 250);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (key === 'l') { e.preventDefault(); setIsLocked(p => !p); setActiveMenu(null); return; }
      if (isLocked) return;
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
      if (!videoRef.current) return;
      switch (key) {
        case ' ': case 'k': e.preventDefault(); togglePlay(); break;
        case 'arrowright': handleSeekShift('forward'); break;
        case 'arrowleft': handleSeekShift('backward'); break;
        case 'arrowup': e.preventDefault(); videoRef.current.volume = Math.min(videoRef.current.volume + 0.1, 1); break;
        case 'arrowdown': e.preventDefault(); videoRef.current.volume = Math.max(videoRef.current.volume - 0.1, 0); break;
        case 'f': toggleFullscreen(); break;
        case 'm': videoRef.current.muted = !videoRef.current.muted; break;
        case 'escape': setActiveMenu(null); break;
        default: break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playing, duration, isLocked]);

  const VolIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const progressPct = (currentTime / duration) * 100 || 0;
  const bufferPct = (buffered / duration) * 100 || 0;

  return (
    <div
      ref={wrapperRef}
      className="relative w-full bg-black md:rounded-xl overflow-hidden group select-none shadow-2xl"
      style={{ aspectRatio: '16/9' }}
      onMouseMove={() => {
        setShowControls(true);
        clearTimeout(controlsTimerRef.current);
        controlsTimerRef.current = setTimeout(() => playing && !isDragging && setShowControls(false), 3000);
      }}
    >
      <style>{`
        video::cue { background: rgba(0,0,0,0.8) !important; color: ${subColor} !important; font-size: ${subSize}px !important; text-shadow: 2px 2px 4px #000; font-family: sans-serif; }
        .vol-slider { -webkit-appearance: none; background: rgba(255,255,255,0.2); height: 3px; border-radius: 5px; outline: none; }
        .vol-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; background: #fff; border-radius: 50%; cursor: pointer; }
        .progress-container { touch-action: none; }
      `}</style>

      <video 
        ref={videoRef} 
        key={src} 
        className={`w-full h-full transition-all duration-300 ${isZoomed ? 'object-cover' : 'object-contain'}`} 
        crossOrigin="anonymous" 
        playsInline 
      >
        {subtitles.map((s, i) => (
          <track key={`${s.label}-${i}`} kind="subtitles" label={s.label} srcLang={s.srcLang} src={s.src} />
        ))}
      </video>

      {/* GESTURE LAYER */}
      <div className={`absolute inset-0 z-[100] flex items-center justify-center ${isLocked ? 'cursor-default' : 'cursor-pointer'}`} onClick={handleGesture}>
        {!isLocked && seekIndicator && (
          <div className={`absolute ${seekIndicator === 'left' ? 'left-0 rounded-r-full' : 'right-0 rounded-l-full'} top-0 bottom-0 w-1/3 bg-white/10 flex flex-col items-center justify-center pointer-events-none`}>
            {seekIndicator === 'left' ? <SkipBack size={48} fill="white" className="text-white animate-pulse" /> : <SkipForward size={48} fill="white" className="text-white animate-pulse" />}
          </div>
        )}
        {!isLocked && centerFlash && (
          <div className="w-16 h-16 bg-black/40 rounded-full flex items-center justify-center animate-ping pointer-events-none">
            {centerFlash === 'play' ? <Play fill="white" size={28} className="text-white ml-1"/> : <Pause fill="white" size={28} className="text-white"/>}
          </div>
        )}
      </div>

      {/* Nova Loader */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center z-[110] bg-black/20 backdrop-blur-[2px] pointer-events-none">
          <div className="relative w-20 h-20 flex items-center justify-center">
             <div className="absolute inset-0 rounded-full border-4 border-white/10 border-t-indigo-500 animate-spin" />
             <div className="w-12 h-12 rounded-xl overflow-hidden shadow-xl">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <rect width="100" height="100" rx="24" fill="#4F46E5" />
                  <path d="M30 30H45L65 55V30H75V70H60L40 45V70H30V30Z" fill="white" />
                </svg>
             </div>
          </div>
        </div>
      )}

      {/* CONTROLS (Hidden when locked) */}
      {!isLocked && (
        <div className={`absolute inset-0 flex flex-col justify-end z-[120] pointer-events-none transition-opacity duration-300 ${showControls || !playing || isDragging ? 'opacity-100' : 'opacity-0'}`} style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 50%)' }}>
          
          <div className="px-0 pb-1 no-gesture pointer-events-auto relative group/bar progress-container">
            {(showTooltip || isDragging) && (
              <div className="absolute bottom-full mb-3 px-2 py-1 bg-black/90 text-white text-[11px] font-bold rounded -translate-x-1/2" style={{ left: `${tooltipPos}px` }}>
                {fmt(hoverTime)}
              </div>
            )}
            <div 
              ref={progressBarRef}
              className="h-[3px] group-hover/bar:h-[5px] w-full bg-white/20 relative cursor-pointer flex items-center transition-all"
              onMouseDown={(e) => { setIsDragging(true); handleProgressAction(e); }} 
              onTouchStart={(e) => { setIsDragging(true); handleProgressAction(e); }}
              onMouseEnter={() => setShowTooltip(true)} 
              onMouseLeave={() => !isDragging && setShowTooltip(false)}
              onMouseMove={(e) => handleProgressAction(e, true)}
            >
              <div className="absolute h-full bg-white/30" style={{ width: `${bufferPct}%` }} />
              {/* Indigo Fill */}
              <div className="absolute h-full bg-indigo-600 shadow-[0_0_10px_rgba(79,70,229,0.5)]" style={{ width: `${progressPct}%` }} />
              {/* Indigo Thumb Dot with White Border */}
              <div className={`absolute w-4 h-4 bg-indigo-600 border-2 border-white rounded-full transition-transform ${isDragging ? 'scale-125' : 'scale-0 group-hover/bar:scale-100'} -translate-x-1/2 shadow-lg`} style={{ left: `${progressPct}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between px-4 pb-3 pt-1 pointer-events-auto">
            <div className="flex items-center gap-4">
              <button onClick={togglePlay} className="text-white no-gesture">{playing ? <Pause size={26} fill="white"/> : <Play size={26} fill="white"/>}</button>
              <div className="flex items-center gap-2 group/vol no-gesture hidden sm:flex">
                <button onClick={() => videoRef.current.muted = !videoRef.current.muted} className="text-white"><VolIcon size={22} fill="white"/></button>
                <input type="range" min="0" max="1" step="0.05" value={muted ? 0 : volume} onChange={(e) => videoRef.current.volume = parseFloat(e.target.value)} className="w-20 vol-slider cursor-pointer" />
              </div>
              <div className="text-white text-[13px] font-medium">{fmt(currentTime)} / {fmt(duration)}</div>
            </div>

            <div className="flex items-center gap-4">
              <button onClick={() => setActiveMenu(activeMenu === 'subs' ? null : 'subs')} className={`no-gesture ${currentSub ? 'text-indigo-400' : 'text-white/60'}`}><Captions size={22}/></button>
              <button onClick={() => setActiveMenu(activeMenu === 'qual' ? null : 'qual')} className="text-[10px] font-bold text-white border border-white/30 px-2 py-1 rounded no-gesture">{currentLevel === -1 ? 'AUTO' : levels[currentLevel]?.label}</button>
              <button onClick={() => setIsZoomed(!isZoomed)} className={`no-gesture ${isZoomed ? 'text-indigo-400' : 'text-white'}`}><Maximize size={18}/></button>
              
              {/* Lock Button (Hides with other controls) */}
              <button onClick={() => { setIsLocked(true); setShowControls(false); }} className="text-white hover:text-indigo-400 no-gesture"><Lock size={20} /></button>

              <button onClick={toggleFullscreen} className="text-white no-gesture"><Maximize size={22} className="rotate-45"/></button>
            </div>
          </div>

          {/* Menus - Centered for Mobile Viewport */}
          {activeMenu && (
            <div className="absolute inset-0 flex items-center justify-center z-[200] no-gesture pointer-events-none p-4">
               <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={() => setActiveMenu(null)} />
               <div className="relative bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-[280px] p-4 shadow-2xl pointer-events-auto max-h-[80%] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
                  {activeMenu === 'subs' ? (
                    <>
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-3 text-center">Subtitles Settings</p>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between"><span className="text-xs text-white">Size</span><input type="range" min="16" max="48" value={subSize} onChange={(e) => setSubSize(e.target.value)} className="w-24 accent-indigo-500" /></div>
                        <div className="flex gap-2 justify-center">{['#ffffff', '#ffff00', '#00ff00', '#ff0000'].map(c => <button key={c} onClick={() => setSubColor(c)} className={`w-6 h-6 rounded-full border ${subColor === c ? 'ring-2 ring-white' : 'border-white/20'}`} style={{backgroundColor: c}} />)}</div>
                        <div className="pt-2 border-t border-white/10">
                          <button onClick={() => {setCurrentSub(null); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-2 rounded hover:bg-white/10 ${!currentSub ? 'text-indigo-500 font-bold' : 'text-white/50'}`}>Off</button>
                          {subtitles.map((s, i) => <button key={i} onClick={() => {setCurrentSub(s.label); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-2 rounded hover:bg-white/10 flex justify-between items-center ${currentSub === s.label ? 'text-indigo-400 font-bold bg-white/5' : 'text-white'}`}>{s.label} {currentSub === s.label && <Check size={14}/>}</button>)}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-3 text-center">Quality Settings</p>
                      <div className="space-y-1">
                        <button onClick={() => {hlsRef.current.currentLevel = -1; setCurrentLevel(-1); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-3 rounded hover:bg-white/10 flex justify-between ${currentLevel === -1 ? 'text-indigo-400 font-bold' : 'text-white'}`}>Auto {currentLevel === -1 && <Check size={14}/>}</button>
                        {levels.map(l => <button key={l.id} onClick={() => {hlsRef.current.currentLevel = l.id; setCurrentLevel(l.id); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-3 rounded hover:bg-white/10 flex justify-between ${currentLevel === l.id ? 'text-indigo-400 font-bold' : 'text-white'}`}>{l.label} {currentLevel === l.id && <Check size={14}/>}</button>)}
                      </div>
                    </>
                  )}
               </div>
            </div>
          )}
        </div>
      )}
      
      {/* Blinking Floating Lock Icon (Hides with controls) */}
      {isLocked && (
        <button 
          onClick={() => setIsLocked(false)} 
          className={`absolute bottom-6 right-6 z-[160] w-12 h-12 bg-indigo-600/40 border border-indigo-500/50 rounded-full flex items-center justify-center shadow-lg transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        >
          <Lock size={20} className="text-white animate-pulse shadow-lg"/>
        </button>
      )}
    </div>
  );
};

// ─── Watch Page ───────────────────────────────────────────────────────────────
const Watch = () => {
  const { videoId } = useParams();
  const { user } = useAuth();
  const [videoData, setVideoData] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    axios.get(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}`)
      .then(res => setVideoData(res.data))
      .catch(() => setError('වීඩියෝව සොයාගත නොහැක.'));
  }, [videoId]);

  const handleViewCounted = useCallback(() => {
    axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/view`).catch(()=>{});
  }, [videoId]);

  if (error) return <Layout><div className="h-[60vh] flex flex-col items-center justify-center text-red-500 gap-3"><AlertCircle size={44}/><p className="font-semibold">{error}</p></div></Layout>;
  if (!videoData) return <Layout><div className="h-[60vh] flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" size={40}/></div></Layout>;

  return (
    <Layout noPaddingMobile={true}>
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row gap-6 lg:p-4">
        <div className="flex-1 min-w-0">
          {!user ? (
            <GateScreen title={`Watch "${videoData.title}"`} action={<button onClick={() => setShowLogin(true)} className="bg-indigo-600 text-white px-10 py-3 rounded-full font-bold shadow-lg transition-all active:scale-95">Sign In to Watch</button>} poster={videoData.thumbnail} />
          ) : videoData.isPremium && !user.isPremium ? (
            <GateScreen title="Premium Content" action={<button className="bg-yellow-500 text-black px-10 py-3 rounded-full font-bold shadow-lg">Upgrade to VIP</button>} poster={videoData.thumbnail} />
          ) : (
            <VideoPlayer src={videoData.videoUrl} subtitles={videoData.subtitles || []} videoId={videoId} onViewCounted={handleViewCounted} />
          )}

          <div className="mt-6 px-4 lg:px-0">
            <h1 className="text-xl md:text-2xl font-bold dark:text-white text-gray-900 leading-tight">{videoData.title}</h1>
            <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pb-6 border-b border-gray-100 dark:border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white font-black text-xl shadow-lg">N</div>
                <div>
                  <p className="font-bold dark:text-white text-lg">NovaPlay Studios</p>
                  <p className="text-sm text-gray-500 flex items-center gap-1.5"><Eye size={12}/> {videoData.views?.toLocaleString()} views</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                 <button className="flex items-center gap-2 bg-gray-100 dark:bg-zinc-800 dark:text-white px-6 py-2 rounded-full font-bold hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors"><ThumbsUp size={16}/> Like</button>
                 <button className="flex items-center gap-2 bg-gray-100 dark:bg-zinc-800 dark:text-white px-6 py-2 rounded-full font-bold hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors"><Share2 size={16}/> Share</button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-5">
               {videoData.isPremium && <Tag icon={<Crown size={11}/>} label="VIP Content" color="yellow"/>}
               <Tag icon={<Settings size={11}/>} label="4K Adaptive" color="zinc"/>
            </div>
          </div>
        </div>

        <div className="lg:w-[380px] shrink-0 px-4 lg:px-0">
           <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2"><Info size={14}/> Up Next</h3>
           <div className="space-y-4">
              {[1,2,3,4,5].map(i => <SidebarCard key={i} index={i}/>)}
           </div>
        </div>
      </div>
      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </Layout>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const GateScreen = ({ title, action, poster }) => (
  <div className="relative w-full aspect-video bg-black flex flex-col items-center justify-center text-center p-8 border border-white/5 shadow-2xl">
    {poster && <img src={poster} className="absolute inset-0 w-full h-full object-cover opacity-20 blur-xl scale-110" alt=""/>}
    <div className="relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="mb-6 flex justify-center p-6 bg-white/5 rounded-3xl border border-white/10 inline-block"><Play size={52} fill="#4F46E5" className="text-indigo-600 ml-2" /></div>
      <h2 className="text-white text-3xl font-black mb-8 leading-tight">{title}</h2>{action}
    </div>
  </div>
);

const Tag = ({ icon, label, color }) => {
  const styles = { yellow: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20', zinc: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' };
  return <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border ${styles[color]}`}>{icon} {label}</span>;
};

const SidebarCard = ({ index }) => (
  <div className="flex gap-4 cursor-pointer group p-2 rounded-2xl hover:bg-gray-50 dark:hover:bg-white/5 transition-all">
    <div className="w-40 h-24 bg-zinc-900 rounded-xl overflow-hidden shrink-0 shadow-lg border border-white/5">
      <img src={`https://picsum.photos/seed/${index+300}/300/180`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt=""/>
    </div>
    <div className="flex flex-col justify-center min-w-0">
      <h4 className="text-sm font-bold dark:text-zinc-100 text-gray-900 line-clamp-2 group-hover:text-indigo-500 transition-colors">NovaPlay Original — Season 2 Episode {index}</h4>
      <p className="text-xs text-gray-500 mt-2 font-medium">NovaPlay Studios</p>
    </div>
  </div>
);

export default Watch;