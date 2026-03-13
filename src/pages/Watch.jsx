import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router'; 
import axios from 'axios';
import Hls from 'hls.js';

// Firestore imports
import { db } from '../firebaseConfig';
import { collection, getDocs, query, where, onSnapshot, doc, orderBy } from 'firebase/firestore';
import { Helmet } from 'react-helmet-async';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

import {
  Play, Pause, Volume2, VolumeX, Volume1,
  Maximize, Minimize, Loader2,
  AlertCircle, ThumbsUp, ThumbsDown, Share2, Info,
  SkipForward, SkipBack, Check, Crown,
  Eye, Lock, Captions, MessageCircle, Send, Reply, Smile, Settings, X, ChevronDown, 
  Gauge, MonitorPlay, RotateCcw, FastForward 
} from 'lucide-react';

// ─── Helpers & Constants ────────────────────────────────────────────────────
const fmt = (s) => {
  if (isNaN(s)) return '0:00';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    : `${m}:${String(sec).padStart(2, '0')}`;
};

const EMOJI_CATEGORIES = [
  { label: "PEOPLE", emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😋", "😛", "😜", "🧐", "😎", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🤗", "🤔", "🤭", "🤫", "🤥", "😶", "😐", "😑", "😬", "🙄", "😴", "🤤", "😪", "😵", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕"] },
  { label: "SYMBOLS", emojis: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "☮️", "✝️", "☪️", "🕉", "☸️", "✡️", "🔯", "🕎", "☯️", "☦️", "🛐", "⛎", "♈️", "♉️", "♊️", "♋️", "♌️", "♍️", "♎️", "♏️", "♐️", "♑️", "♒️", "♓️", "🆔", "⚛️", "🉑", "☢️", "☣️", "📴", "📳", "🈶", "🈚️", "🈸", "🈺", "🈷️", "✴️", "🆚", "💮", "🉐", "㊙️", "㊗️", "🈴", "🈵", "🈹", "🈲", "🅰️", "🅱️", "🆑", "🅾️", "🆘", "❌", "⭕️", "🛑", "⛔️", "📛", "🚫", "💯", "💢", "♨️", "🚷", "🚯", "🚳", "🚱", "🔞", "📵", "🚭"] }
];

const COMMENT_REACTIONS = [
  { id: 'like', emoji: '👍', label: 'Like', color: 'text-blue-500' },
  { id: 'love', emoji: '❤️', label: 'Love', color: 'text-red-500' },
  { id: 'haha', emoji: '😂', label: 'Haha', color: 'text-yellow-500' },
  { id: 'wow', emoji: '😮', label: 'Wow', color: 'text-yellow-400' },
  { id: 'sad', emoji: '😢', label: 'Sad', color: 'text-blue-400' },
  { id: 'angry', emoji: '😡', label: 'Angry', color: 'text-orange-600' }
];

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

// ─── Login Modal ─────────────────────────────────────────────────────────────
const LoginModal = ({ isOpen, onClose }) => {
  const { login } = useAuth();
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-zinc-900 border border-white/10 w-full max-w-sm rounded-2xl p-8 text-center shadow-2xl">
        <div className="w-16 h-16 bg-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-5">
          <Play size={32} className="text-indigo-500 fill-indigo-500 ml-1" />
        </div>
        <h2 className="text-white text-xl font-bold mb-2">Watch This Video</h2>
        <p className="text-zinc-400 text-sm mb-7 leading-relaxed">Sign in with your Google account to start streaming.</p>
        <button onClick={async () => { await login(); onClose(); }} className="w-full bg-white text-black h-12 rounded-full font-bold flex items-center justify-center gap-3 hover:bg-zinc-200 transition-all active:scale-95">
          <img src="/google.png" className="w-5 h-5" alt="google" />
          Continue with Google
        </button>
      </div>
    </div>
  );
};

// ─── Custom Video Player ─────────────────────────
const VideoPlayer = ({ src, subtitles = [], videoId, onViewCounted, nextVideo }) => {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const wrapperRef = useRef(null);
  const progressBarRef = useRef(null);
  const controlsTimerRef = useRef(null);
  const clickTimerRef = useRef(null);
  const viewCounted = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null); 
  const [currentSub, setCurrentSub] = useState(null);
  const [subSize, setSubSize] = useState(24);
  const [subColor, setSubColor] = useState('#ffffff');
  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [tooltipPos, setTooltipPos] = useState(0);
  const [hoverTime, setHoverTime] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const [seekIndicator, setSeekIndicator] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEnded, setIsEnded] = useState(false);

  const syncSubtitles = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      if (tracks[i].label === currentSub) { tracks[i].mode = 'showing'; } else { tracks[i].mode = 'hidden'; }
    }
  }, [currentSub]);

  // Autoplay Effect
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setLoading(true);
    setIsEnded(false);

    const handleAutoPlay = () => {
      video.play().catch(() => {
        // Many browsers block autoplay with sound. We might need to mute to force autoplay.
        // video.muted = true;
        // video.play();
      });
    };

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        setLevels(data.levels.map((l, i) => ({ id: i, label: l.height ? `${l.height}p` : `L${i}` })));
        setLoading(false);
        handleAutoPlay();
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      video.addEventListener('loadedmetadata', () => {
        setLoading(false);
        handleAutoPlay();
      });
    }
    return () => hlsRef.current?.destroy();
  }, [src]);

  useEffect(() => { syncSubtitles(); }, [currentSub, subtitles, syncSubtitles]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => {
      if (!isDragging) setCurrentTime(video.currentTime);
      if (video.buffered.length > 0) setBuffered(video.buffered.end(video.buffered.length - 1));
      if (!viewCounted.current && video.currentTime > 10) { viewCounted.current = true; onViewCounted?.(); }
    };
    const onVolChange = () => { setVolume(video.volume); setMuted(video.muted); };
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    const onEnded = () => setIsEnded(true);
    
    video.addEventListener('play', () => { setPlaying(true); setIsEnded(false); });
    video.addEventListener('pause', () => setPlaying(false));
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('durationchange', () => setDuration(video.duration));
    video.addEventListener('volumechange', onVolChange);
    video.addEventListener('waiting', () => setLoading(true));
    video.addEventListener('canplay', () => setLoading(false));
    video.addEventListener('loadedmetadata', syncSubtitles);
    video.addEventListener('ended', onEnded);
    document.addEventListener('fullscreenchange', handleFsChange);
    
    return () => {
        video.removeEventListener('timeupdate', onTimeUpdate);
        video.removeEventListener('loadedmetadata', syncSubtitles);
        video.removeEventListener('ended', onEnded);
        document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, [onViewCounted, isDragging, syncSubtitles]);

  const togglePlay = () => {
    if (isLocked) return;
    if (videoRef.current.paused) { videoRef.current.play(); }
    else { videoRef.current.pause(); }
  };

  const handleReplay = () => {
    setIsEnded(false);
    videoRef.current.currentTime = 0;
    videoRef.current.play();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      wrapperRef.current?.requestFullscreen().catch(err => console.log(err));
    } else {
      document.exitFullscreen();
    }
  };

  const togglePiP = async () => {
    try {
      if (videoRef.current !== document.pictureInPictureElement) {
        await videoRef.current.requestPictureInPicture();
      } else {
        await document.exitPictureInPicture();
      }
    } catch (error) {
      console.error("PiP error", error);
    }
  };

  const handleSpeedChange = (rate) => {
    videoRef.current.playbackRate = rate;
    setPlaybackRate(rate);
    setActiveMenu(null);
  };

  const handleSeekShift = (direction) => {
    if (isLocked) return;
    const v = videoRef.current;
    v.currentTime = direction === 'forward' ? Math.min(v.currentTime + 10, v.duration) : Math.max(v.currentTime - 10, 0);
    setSeekIndicator(direction === 'forward' ? 'right' : 'left');
    setTimeout(() => setSeekIndicator(null), 600);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const isInput = ['input', 'textarea'].includes(document.activeElement.tagName.toLowerCase());
      if (isInput) return;
      if (key === 'l') { e.preventDefault(); setIsLocked(p => !p); setActiveMenu(null); return; }
      if (isLocked) return;
      switch (key) {
        case ' ': case 'k': e.preventDefault(); togglePlay(); break;
        case 'arrowright': handleSeekShift('forward'); break;
        case 'arrowleft': handleSeekShift('backward'); break;
        case 'arrowup': e.preventDefault(); videoRef.current.volume = Math.min(videoRef.current.volume + 0.1, 1); break;
        case 'arrowdown': e.preventDefault(); videoRef.current.volume = Math.max(videoRef.current.volume - 0.1, 0); break;
        case 'f': e.preventDefault(); toggleFullscreen(); break;
        case 'm': videoRef.current.muted = !videoRef.current.muted; break;
        default: break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked, playing]);

  const handleGesture = (e) => {
    if (activeMenu) { setActiveMenu(null); return; }
    if (isLocked || e.target.closest('.no-gesture')) return;
    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      const rect = wrapperRef.current.getBoundingClientRect();
      const x = ((e.touches ? e.touches[0].clientX : e.clientX) - rect.left);
      if (x < rect.width * 0.35) handleSeekShift('backward');
      else if (x > rect.width * 0.65) handleSeekShift('forward');
      else setIsZoomed(!isZoomed);
    } else {
      clickTimerRef.current = setTimeout(() => { clickTimerRef.current = null; togglePlay(); }, 250);
    }
  };

  const handleProgressAction = (e, isMoving = false) => {
    if (!progressBarRef.current || !duration || isLocked) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    let x = ((e.touches ? e.touches[0].clientX : e.clientX) - rect.left);
    x = Math.max(0, Math.min(x, rect.width));
    const pct = x / rect.width;
    const time = pct * duration;
    setTooltipPos(x); setHoverTime(time);
    if (isDragging || !isMoving) { setCurrentTime(time); videoRef.current.currentTime = time; }
  };

  useEffect(() => {
    const up = () => { setIsDragging(false); setShowTooltip(false); };
    if (isDragging) { window.addEventListener('mouseup', up); window.addEventListener('touchend', up); }
    return () => { window.removeEventListener('mouseup', up); window.removeEventListener('touchend', up); };
  }, [isDragging]);

  const VolIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const progressPct = (currentTime / duration) * 100 || 0;
  const bufferPct = (buffered / duration) * 100 || 0;

  return (
    <div ref={wrapperRef} className="relative w-full bg-black md:rounded-2xl overflow-hidden group select-none shadow-2xl" style={{ aspectRatio: '16/9' }} 
      onMouseMove={() => { setShowControls(true); clearTimeout(controlsTimerRef.current); controlsTimerRef.current = setTimeout(() => playing && !isDragging && setShowControls(false), 3000); }}>
      <style>{`
        video::cue { background: rgba(0,0,0,0.8) !important; color: ${subColor} !important; font-size: ${subSize}px !important; text-shadow: 2px 2px 4px #000; font-family: sans-serif; }
        .vol-slider { -webkit-appearance: none; background: rgba(255,255,255,0.2); height: 3px; border-radius: 5px; outline: none; }
        .vol-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; background: #fff; border-radius: 50%; cursor: pointer; }
      `}</style>
      
      <video ref={videoRef} className={`w-full h-full transition-all duration-300 ${isZoomed ? 'object-cover' : 'object-contain'}`} crossOrigin="anonymous" playsInline >
        {subtitles.map((s, i) => (
            <track key={`${s.label}-${i}`} kind="subtitles" label={s.label} srcLang={s.srcLang} src={s.src} />
        ))}
      </video>

      {/* END SCREEN OVERLAY */}
      {isEnded && (
        <div className="absolute inset-0 z-[180] bg-black/90 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-500 p-6 md:p-12">
           <div className="flex flex-col items-center flex-1 text-center">
              <img src="/favicon.svg" alt="Logo" className="w-16 h-16 md:w-20 md:h-20 mb-4 drop-shadow-[0_0_20px_rgba(79,70,229,0.6)] animate-bounce" />
              <h2 className="text-3xl font-black text-white tracking-tighter mb-1">NOVA<span className="text-indigo-600">PLAY</span></h2>
              <p className="text-indigo-400 font-bold text-sm tracking-[0.3em] uppercase mb-8">Premium Stream</p>
              <button onClick={handleReplay} className="group flex items-center gap-3 bg-white text-black px-8 py-3 rounded-full font-black hover:scale-105 transition-all active:scale-95 shadow-xl">
                <RotateCcw size={20} className="group-hover:rotate-[-45deg] transition-transform" /> Watch Again
              </button>
           </div>

           {nextVideo && (
             <Link to={`/watch/${nextVideo.id}`} className="hidden md:flex flex-col w-64 bg-zinc-900/80 border border-white/10 rounded-3xl overflow-hidden hover:scale-105 transition-all group animate-in slide-in-from-right duration-700 shadow-2xl">
                <div className="relative aspect-video overflow-hidden">
                   <img src={nextVideo.thumbnailUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt=""/>
                   <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play fill="white" size={32} className="text-white"/>
                   </div>
                </div>
                <div className="p-4">
                   <p className="text-indigo-500 text-[10px] font-black uppercase tracking-widest mb-1 flex items-center gap-1"><FastForward size={12}/> Up Next</p>
                   <h3 className="text-white font-bold text-sm line-clamp-2 leading-snug">{nextVideo.title}</h3>
                </div>
             </Link>
           )}
        </div>
      )}

      <div className={`absolute inset-0 z-[100] flex items-center justify-center ${isLocked ? '' : 'cursor-pointer'}`} onClick={handleGesture}>
        {!isLocked && seekIndicator && (
          <div className={`absolute ${seekIndicator === 'left' ? 'left-0 rounded-r-full' : 'right-0 rounded-l-full'} top-0 bottom-0 w-1/3 bg-white/10 flex items-center justify-center pointer-events-none`}>
            {seekIndicator === 'left' ? <SkipBack size={48} fill="white" className="animate-pulse" /> : <SkipForward size={48} fill="white" className="animate-pulse" />}
          </div>
        )}
      </div>

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center z-[110] bg-black/60 backdrop-blur-sm">
           <div className="relative flex flex-col items-center gap-4">
              <div className="relative">
                 <img src="/favicon.svg" alt="loading" className="w-16 h-16 animate-pulse drop-shadow-[0_0_15px_rgba(79,70,229,0.8)]" />
                 <div className="absolute inset-0 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
              </div>
              <span className="text-white/60 text-xs font-bold tracking-[0.2em] uppercase animate-pulse">Loading...</span>
           </div>
        </div>
      )}

      {!isLocked && (
        <div className={`absolute inset-0 flex flex-col justify-end z-[120] pointer-events-none transition-opacity duration-300 ${showControls || !playing || isDragging ? 'opacity-100' : 'opacity-0'}`} style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 50%)' }}>
          <div className="px-0 pb-1 no-gesture pointer-events-auto relative group/bar progress-container">
            {(showTooltip || isDragging) && ( <div className="absolute bottom-full mb-3 px-2 py-1 bg-zinc-900 text-white text-[11px] font-bold rounded -translate-x-1/2" style={{ left: `${tooltipPos}px` }}>{fmt(hoverTime)}</div> )}
            <div ref={progressBarRef} className="h-[3px] group-hover/bar:h-[5px] w-full bg-white/20 relative cursor-pointer flex items-center transition-all"
              onMouseDown={(e) => { setIsDragging(true); handleProgressAction(e); }} 
              onMouseEnter={() => setShowTooltip(true)} 
              onMouseLeave={() => !isDragging && setShowTooltip(false)}
              onMouseMove={(e) => handleProgressAction(e, true)}>
              <div className="absolute h-full bg-white/30" style={{ width: `${bufferPct}%` }} />
              <div className="absolute h-full bg-indigo-600 shadow-[0_0_10px_rgba(79,70,229,0.5)]" style={{ width: `${progressPct}%` }} />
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
              <span className="text-white text-[13px] font-medium">{fmt(currentTime)} / {fmt(duration)}</span>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => setActiveMenu('speed')} className="text-white hover:text-indigo-400 transition-colors no-gesture" title="Speed">
                <Gauge size={22} />
              </button>
              <button onClick={() => setActiveMenu('subs')} className={`no-gesture ${currentSub ? 'text-indigo-400' : 'text-white/60'}`} title="Subtitles"><Captions size={22}/></button>
              <button onClick={() => setActiveMenu('qual')} className="text-[10px] font-bold text-white border border-white/30 px-2 py-1 rounded no-gesture" title="Quality">{currentLevel === -1 ? 'AUTO' : levels[currentLevel]?.label}</button>
              <button onClick={togglePiP} className="text-white hover:text-indigo-400 transition-colors no-gesture" title="Picture in Picture"><MonitorPlay size={22}/></button>
              <button onClick={() => setIsLocked(true)} className="text-white hover:text-indigo-400 no-gesture" title="Lock Controls"><Lock size={20} /></button>
              <button onClick={toggleFullscreen} className="text-white no-gesture hover:text-indigo-400 transition-colors" title="Fullscreen">
                {isFullscreen ? <Minimize size={24} /> : <Maximize size={24} />}
              </button>
            </div>
          </div>
          {activeMenu && (
            <div className="absolute inset-0 flex items-center justify-center z-[200] no-gesture pointer-events-auto" onClick={() => setActiveMenu(null)}>
               <div className="relative bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-[280px] p-4 shadow-2xl animate-in fade-in zoom-in-95" onClick={e => e.stopPropagation()}>
                  {activeMenu === 'subs' && (
                    <div className="space-y-4">
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-3 text-center">Subtitles Settings</p>
                      <div className="flex items-center justify-between"><span className="text-xs text-white">Size</span><input type="range" min="16" max="48" value={subSize} onChange={(e) => setSubSize(e.target.value)} className="w-24 accent-indigo-500" /></div>
                      <div className="flex gap-2 justify-center">{['#ffffff', '#ffff00', '#00ff00', '#ff0000'].map(c => <button key={c} onClick={() => setSubColor(c)} className={`w-6 h-6 rounded-full border ${subColor === c ? 'ring-2 ring-white' : 'border-white/20'}`} style={{backgroundColor: c}} />)}</div>
                      <div className="pt-2 border-t border-white/10">
                        <button onClick={() => {setCurrentSub(null); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-2 rounded hover:bg-white/10 ${!currentSub ? 'text-indigo-500 font-bold' : 'text-white/50'}`}>Off</button>
                        {subtitles.map((s, i) => <button key={i} onClick={() => {setCurrentSub(s.label); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-2 rounded hover:bg-white/10 flex justify-between items-center ${currentSub === s.label ? 'text-indigo-400 font-bold bg-white/5' : 'text-white'}`}>{s.label} {currentSub === s.label && <Check size={14}/>}</button>)}
                      </div>
                    </div>
                  )}
                  {activeMenu === 'qual' && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase text-center mb-3">Quality</p>
                      <button onClick={() => {hlsRef.current.currentLevel = -1; setCurrentLevel(-1); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-3 rounded hover:bg-white/10 flex justify-between ${currentLevel === -1 ? 'text-indigo-400 font-bold' : 'text-white'}`}>Auto {currentLevel === -1 && <Check size={14}/>}</button>
                      {levels.map(l => <button key={l.id} onClick={() => {hlsRef.current.currentLevel = l.id; setCurrentLevel(l.id); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-3 rounded hover:bg-white/10 flex justify-between ${currentLevel === l.id ? 'text-indigo-400 font-bold' : 'text-white'}`}>{l.label} {currentLevel === l.id && <Check size={14}/>}</button>)}
                    </div>
                  )}
                  {activeMenu === 'speed' && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase text-center mb-3">Playback Speed</p>
                      {SPEED_OPTIONS.map(rate => (
                        <button key={rate} onClick={() => handleSpeedChange(rate)} className={`w-full text-left text-sm py-2 px-3 rounded hover:bg-white/10 flex justify-between ${playbackRate === rate ? 'text-indigo-400 font-bold bg-white/5' : 'text-white'}`}>
                          {rate === 1 ? 'Normal' : `${rate}x`}
                          {playbackRate === rate && <Check size={14}/>}
                        </button>
                      ))}
                    </div>
                  )}
               </div>
            </div>
          )}
        </div>
      )}
      {isLocked && <button onClick={() => setIsLocked(false)} className={`absolute bottom-6 right-6 z-[160] w-12 h-12 bg-indigo-600/40 border border-indigo-500/50 rounded-full flex items-center justify-center shadow-lg transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}><Lock size={20} className="text-white animate-pulse"/></button>}
    </div>
  );
};

// ─── Watch Page Logic ───────────────────────────────────────────────────────
const Watch = () => {
  const { videoId } = useParams();
  const { user } = useAuth();
  const [videoData, setVideoData] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [allMovies, setAllMovies] = useState([]);
  const [interaction, setInteraction] = useState(null);
  const [videoLikeCount, setVideoLikeCount] = useState(0); 
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeCommentReactionId, setActiveCommentReactionId] = useState(null);
  const [descExpanded, setDescExpanded] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeEmojiCat, setActiveEmojiCat] = useState("PEOPLE");
  
  const [showMobileComments, setShowMobileComments] = useState(false);
  const emojiPickerRef = useRef(null);
  const reactionTimerRef = useRef(null);

  const suggestedMovies = useMemo(() => {
    if (!videoData || !allMovies.length) return [];
    return allMovies
      .filter(m => m.id !== videoId && m.category === videoData.category)
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 15);
  }, [allMovies, videoData, videoId]);

  useEffect(() => {
    getDocs(query(collection(db, "movies"))).then(snap => setAllMovies(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  useEffect(() => {
    if (!videoId) return;
    return onSnapshot(doc(db, "movies", videoId), (snap) => {
      if (snap.exists()) setVideoData({ id: snap.id, ...snap.data() });
      else setError('වීඩියෝව සොයාගත නොහැක.');
    });
  }, [videoId]);

  useEffect(() => {
    if (!user || !videoId) return;
    return onSnapshot(doc(db, "interactions", `${videoId}_${user.uid}`), (doc) => setInteraction(doc.exists() ? doc.data().type : null));
  }, [user, videoId]);

  useEffect(() => {
    if (!videoId) return;
    return onSnapshot(query(collection(db, "interactions"), where("videoId", "==", videoId), where("type", "==", "like")), (snap) => setVideoLikeCount(snap.size));
  }, [videoId]);

  useEffect(() => {
    if (!videoId) return;
    return onSnapshot(query(collection(db, "comments"), where("videoId", "==", videoId), orderBy("timestamp", "desc")), (snap) => setComments(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [videoId]);

  useEffect(() => {
    const handleClickOutside = (e) => { if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target)) setShowEmojiPicker(false); };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleShare = async () => {
    if (navigator.share) { try { await navigator.share({ title: videoData?.title, url: window.location.href }); } catch (e) {} } 
    else { navigator.clipboard.writeText(window.location.href); alert("Link copied!"); }
  };

  const handleInteraction = async (type) => {
    if (!user) { setShowLogin(true); return; }
    const prev = interaction;
    setInteraction(interaction === type ? null : type);
    try { await axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/interaction`, { userId: user.uid, type }); } 
    catch (e) { setInteraction(prev); }
  };

  const handleCommentReaction = async (commentId, reactionId) => {
    if (!user) { setShowLogin(true); return; }
    setComments(prev => prev.map(c => {
      if(c.id === commentId) {
        const reactions = { ...(c.reactions || {}) }; const likes = { ...(c.likes || {}) };
        if(reactions[user.uid] === reactionId) { delete reactions[user.uid]; delete likes[user.uid]; }
        else { reactions[user.uid] = reactionId; likes[user.uid] = true; }
        return { ...c, reactions, likes };
      }
      return c;
    }));
    try { await axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/comment/${commentId}/react`, { userId: user.uid, emoji: reactionId }); } catch (e) {}
    setActiveCommentReactionId(null);
  };

  const postComment = async (parentId = null) => {
    if (!commentText.trim() || !user) return;
    await axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/comment`, { 
      userId: user.uid, userName: user.displayName, userImage: user.photoURL, text: commentText, parentId 
    });
    setCommentText(""); setReplyingTo(null); setShowEmojiPicker(false);
  };

  const renderCommentInput = (parentId = null) => (
    <div className={`flex gap-3 ${parentId ? 'mt-4 animate-in slide-in-from-top-2' : 'mb-6'}`}>
       <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center font-bold text-white shrink-0 overflow-hidden border border-white/10 shadow-lg">
          {user?.photoURL ? <img src={user.photoURL} alt="" className="w-full h-full object-cover" /> : (user?.displayName?.[0] || "?")}
       </div>
       <div className="flex-1 relative" ref={emojiPickerRef}>
          <div className="flex items-center gap-2 border-b border-white/10 focus-within:border-indigo-500 transition-all">
             <input autoFocus={!!parentId} value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={parentId ? "Add a reply..." : "Add a comment..."} className="flex-1 bg-transparent py-2 text-white outline-none placeholder:text-zinc-500 text-sm" />
             <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-zinc-500 hover:text-indigo-500"><Smile size={18}/></button>
          </div>
          {showEmojiPicker && (
            <div className="absolute bottom-full mb-4 left-0 z-[600] bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl w-[280px] md:w-[400px] overflow-hidden">
               <div className="flex bg-zinc-900/80 p-1 overflow-x-auto no-scrollbar">
                  {EMOJI_CATEGORIES.map(cat => <button key={cat.label} onClick={() => setActiveEmojiCat(cat.label)} className={`px-3 py-2 text-[10px] font-black ${activeEmojiCat === cat.label ? 'text-white bg-indigo-600 rounded-lg' : 'text-zinc-500'}`}>{cat.label}</button>)}
               </div>
               <div className="p-3 grid grid-cols-6 gap-1 max-h-[200px] overflow-y-auto">
                  {EMOJI_CATEGORIES.find(c => c.label === activeEmojiCat)?.emojis.map((emo, idx) => <button key={idx} onClick={() => setCommentText(commentText + emo)} className="text-xl p-1.5 hover:bg-white/10 rounded-xl">{emo}</button>)}
               </div>
            </div>
          )}
          <div className="flex justify-end mt-3 gap-3">
             {parentId && <button onClick={() => setReplyingTo(null)} className="text-zinc-500 text-sm font-bold">Cancel</button>}
             <button onClick={() => postComment(parentId)} className="bg-indigo-600 text-white px-5 py-2 rounded-full font-bold text-sm shadow-md hover:bg-indigo-500 flex items-center gap-2 active:scale-95 transition-all"><Send size={14}/> {parentId ? "Reply" : "Comment"}</button>
          </div>
       </div>
    </div>
  );

  const renderCommentsList = (isMobile = false) => (
    <div className="space-y-8">
      {comments.filter(c => !c.parentId).map(comment => {
        const userReactId = comment.reactions?.[user?.uid];
        const currentReact = COMMENT_REACTIONS.find(r => r.id === userReactId);
        return (
          <div key={comment.id} className="flex gap-4 group">
            <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center font-bold text-indigo-400 shrink-0 border border-white/5 overflow-hidden shadow-md">
               {comment.userImage ? <img src={comment.userImage} alt="" className="w-full h-full object-cover" /> : comment.userName?.[0]}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs font-black text-white uppercase tracking-wider">{comment.userName}</span>
              <p className="text-sm text-zinc-300 mt-1 leading-relaxed break-words">{comment.text}</p>
              <div className="flex items-center gap-5 mt-3">
                 <div className="relative" onMouseEnter={() => { if(!isMobile) { clearTimeout(reactionTimerRef.current); setActiveCommentReactionId(comment.id); } }} onMouseLeave={() => { if(!isMobile) { reactionTimerRef.current = setTimeout(() => setActiveCommentReactionId(null), 400); } }}>
                    {activeCommentReactionId === comment.id && (
                      <div className="absolute bottom-full mb-3 left-0 bg-zinc-900 border border-white/10 p-1.5 rounded-full flex gap-1 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200 z-[200]">
                          {COMMENT_REACTIONS.map(r => ( <button key={r.id} onClick={() => handleCommentReaction(comment.id, r.id)} className="text-2xl p-2 hover:scale-150 transition-transform hover:bg-white/10 rounded-full">{r.emoji}</button> ))}
                      </div>
                    )}
                    <button onClick={() => { if(isMobile && activeCommentReactionId !== comment.id) setActiveCommentReactionId(comment.id); else handleCommentReaction(comment.id, userReactId || 'like'); }} className={`flex items-center gap-1.5 text-[11px] font-black transition-all px-3 py-1.5 rounded-full hover:bg-white/5 ${currentReact ? currentReact.color : 'text-zinc-500'}`}>
                      {currentReact ? <span className="text-base">{currentReact.emoji}</span> : <ThumbsUp size={14} />} {currentReact ? currentReact.label : 'Like'}
                      <span className="ml-1 text-zinc-500">{Object.keys(comment.likes || {}).length || ''}</span>
                    </button>
                 </div>
                 <button onClick={() => setReplyingTo(comment.id)} className="text-[10px] font-black text-zinc-500 uppercase hover:text-indigo-500 flex items-center gap-1.5"><Reply size={14}/> Reply</button>
                 <div className="flex -space-x-1 items-center">
                    {Array.from(new Set(Object.values(comment.reactions || {}))).slice(0, 3).map((rId, i) => ( <span key={i} className="text-[12px] bg-zinc-800 border border-white/10 rounded-full px-1 shadow-md">{COMMENT_REACTIONS.find(cr => cr.id === rId)?.emoji}</span> ))}
                 </div>
              </div>
              {replyingTo === comment.id && renderCommentInput(comment.id)}
              <div className="ml-6 mt-4 space-y-4 border-l-2 border-white/5 pl-4">
                {comments.filter(r => r.parentId === comment.id).map(reply => (
                  <div key={reply.id} className="flex gap-3">
                    <div className="w-7 h-7 bg-zinc-900 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-500 border border-white/5 shrink-0 overflow-hidden">
                       {reply.userImage ? <img src={reply.userImage} className="w-full h-full object-cover" /> : reply.userName?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black text-zinc-400 uppercase">{reply.userName}</p>
                      <p className="text-xs text-zinc-300 break-words">{reply.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  if (error) return <Layout searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={allMovies}><div className="h-[60vh] flex flex-col items-center justify-center text-red-500 gap-3"><AlertCircle size={44}/><p className="font-semibold">{error}</p></div></Layout>;
  if (!videoData) return <Layout searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={allMovies}><div className="h-[60vh] flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" size={40}/></div></Layout>;

  return (
    <Layout noPaddingMobile={true} searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={allMovies}>
      {/* ─── IMPROVED SEO HELMET ─── */}
      <Helmet>
        <title>{videoData.title} | NovaPlay</title>
        <meta name="description" content={videoData.description?.substring(0, 160) || "Watch high quality premium videos on NovaPlay."} />
        
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="video.other" />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:title" content={`${videoData.title} | NovaPlay`} />
        <meta property="og:description" content={videoData.description?.substring(0, 160) || "Watch high quality premium videos on NovaPlay."} />
        <meta property="og:image" content={videoData.thumbnailUrl} />
        <meta property="og:image:width" content="1280" />
        <meta property="og:image:height" content="720" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={window.location.href} />
        <meta name="twitter:title" content={`${videoData.title} | NovaPlay`} />
        <meta name="twitter:description" content={videoData.description?.substring(0, 160) || "Watch high quality premium videos on NovaPlay."} />
        <meta name="twitter:image" content={videoData.thumbnailUrl} />
      </Helmet>
      
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row bg-zinc-950 min-h-screen relative overflow-visible">
        
        <div className="flex-1 min-w-0 flex flex-col overflow-visible">
          
          <div className="sticky top-[64px] lg:relative lg:top-0 z-[150] bg-black shadow-2xl w-full">
            {!user ? (
               <GateScreen title={`Watch "${videoData.title}"`} action={<button onClick={() => setShowLogin(true)} className="bg-indigo-600 text-white px-8 md:px-10 py-3 rounded-full font-bold shadow-lg hover:bg-indigo-500 active:scale-95 transition-all">Sign In to Watch</button>} poster={videoData.thumbnailUrl} />
            ) : videoData.isPremium && !user.isPremium ? (
               <Link to="/pricing"><GateScreen title="Premium Content" action={<button className="bg-yellow-500 text-black px-10 py-3 rounded-full font-bold shadow-lg">Upgrade to Premium</button>} poster={videoData.thumbnailUrl} /></Link>
            ) : (
               <VideoPlayer src={videoData.videoUrl} subtitles={videoData.subtitles || []} videoId={videoId} nextVideo={suggestedMovies[0]} onViewCounted={() => axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/view`)} />
            )}
          </div>

          <div className="mt-6 px-4 lg:px-0 flex-1 overflow-visible">
            <h1 className="text-xl md:text-2xl font-bold text-white leading-tight">{videoData.title}</h1>
            
            <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pb-6 border-b border-white/5">
              <div className="flex items-center gap-3">
                <img src="/favicon.png" className='w-12 h-12 rounded-xl' alt="" />
                <div><p className="font-bold text-white text-lg">NovaPlay Studio</p><p className="text-xs text-zinc-500 flex items-center gap-1.5 font-medium"><Eye size={12}/> {videoData.views?.toLocaleString()} views </p></div>
              </div>
              <div className="flex items-center gap-2">
                 <div className="flex bg-zinc-900 rounded-full p-1 border border-white/5">
                   <button onClick={() => handleInteraction('like')} className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all ${interaction === 'like' ? 'bg-indigo-600 text-white shadow-lg' : 'text-white hover:bg-zinc-800'}`}>
                     <ThumbsUp size={16} fill={interaction === 'like' ? 'white' : 'none'}/> {videoLikeCount}
                   </button>
                   <div className="w-[1px] h-6 bg-white/10 self-center mx-0.5" />
                   <button onClick={() => handleInteraction('dislike')} className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all ${interaction === 'dislike' ? 'bg-red-600 text-white shadow-lg' : 'text-white hover:bg-zinc-800'}`}>
                     <ThumbsDown size={16} fill={interaction === 'dislike' ? 'white' : 'none'}/>
                   </button>
                 </div>
                 <button onClick={handleShare} className="bg-zinc-900 text-white px-6 py-2 rounded-full font-bold border border-white/5 flex items-center gap-2"><Share2 size={16}/> Share</button>
              </div>
            </div>

            <div className="mt-6 p-4 bg-zinc-900/40 rounded-2xl border border-white/5">
               <p className={`text-sm text-zinc-300 whitespace-pre-wrap ${!descExpanded ? 'line-clamp-2' : ''}`}>{videoData.description || "මෙම වීඩියෝව සඳහා විස්තරයක් ඇතුළත් කර නොමැත."}</p>
               <button onClick={() => setDescExpanded(!descExpanded)} className="mt-2 text-xs font-bold text-indigo-500">{descExpanded ? "Show less" : "Show more"}</button>
            </div>

            <div className="lg:hidden mt-4 bg-zinc-900/60 rounded-2xl p-4 border border-white/5 cursor-pointer shadow-inner" onClick={() => setShowMobileComments(true)}>
               <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">Comments <span className="text-zinc-500 font-medium">{comments.length}</span></h3>
                  <ChevronDown size={18} className="text-zinc-400"/>
               </div>
               {comments.length > 0 ? (
                 <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full overflow-hidden bg-zinc-800 border border-white/10">
                       {comments[0].userImage ? <img src={comments[0].userImage} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[8px]">{comments[0].userName?.[0]}</div>}
                    </div>
                    <p className="text-xs text-zinc-300 line-clamp-1 flex-1">{comments[0].text}</p>
                 </div>
               ) : ( <p className="text-xs text-zinc-500">Add a comment...</p> )}
            </div>

            <div className="hidden lg:block mt-10 pb-10">
              <h3 className="text-lg font-bold text-white mb-8 flex items-center gap-2"><MessageCircle size={22}/> {comments.length} Comments</h3>
              {!replyingTo && renderCommentInput(null)}
              {renderCommentsList(false)}
            </div>

            <div className="lg:hidden mt-8 pb-20">
               <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4">Up Next</h3>
               <div className="space-y-4">
                  {suggestedMovies.map(m => (
                    <Link key={m.id} to={`/watch/${m.id}`} className="flex gap-4 group">
                       <div className="w-36 h-20 bg-zinc-900 rounded-xl overflow-hidden shrink-0 border border-white/5">
                          <img src={m.thumbnailUrl} className="w-full h-full object-cover" alt="" />
                       </div>
                       <div className="flex flex-col justify-center min-w-0">
                          <h4 className="text-xs font-bold text-zinc-100 line-clamp-2 leading-tight">{m.title}</h4>
                          <p className="text-[10px] text-zinc-500 mt-1">NovaPlay Studios • {m.views?.toLocaleString()} views</p>
                       </div>
                    </Link>
                  ))}
               </div>
            </div>
          </div>
        </div>
        
        <div className="hidden lg:block lg:w-[380px] shrink-0 px-4 lg:px-0 lg:sticky lg:top-[80px] lg:h-[calc(100vh-100px)] lg:overflow-y-auto no-scrollbar pb-10">
            <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-6"><Info size={14} className="inline mr-2"/> Up Next</h3>
            <div className="space-y-4">
              {suggestedMovies.map(movie => (
                <Link key={movie.id} to={`/watch/${movie.id}`} className="flex gap-4 cursor-pointer group p-2 rounded-2xl hover:bg-white/5 transition-all">
                  <div className="w-32 h-20 bg-zinc-900 rounded-xl overflow-hidden shrink-0 shadow-lg border border-white/5">
                    <img src={movie.thumbnailUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 opacity-80" alt=""/>
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <h4 className="text-sm font-bold text-zinc-100 line-clamp-2 group-hover:text-indigo-500 transition-colors leading-tight">{movie.title}</h4>
                    <p className="text-xs text-zinc-500 mt-2">NovaPlay Studios • {movie.views?.toLocaleString()} views</p>
                  </div>
                </Link>
              ))}
            </div>
        </div>
      </div>

      {showMobileComments && (
        <div className="fixed inset-0 z-[1000] lg:hidden flex flex-col animate-in slide-in-from-bottom duration-300">
           <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowMobileComments(false)} />
           <div className="relative mt-24 flex-1 bg-zinc-950 rounded-t-[32px] border-t border-white/10 flex flex-col overflow-hidden shadow-2xl">
              <div className="w-12 h-1.5 bg-zinc-800 rounded-full mx-auto my-3 shrink-0" />
              <div className="flex items-center justify-between px-6 pb-4 border-b border-white/5">
                 <h3 className="text-lg font-bold text-white flex items-center gap-2">Comments <span className="text-zinc-500 font-medium">{comments.length}</span></h3>
                 <button onClick={() => setShowMobileComments(false)} className="p-2 bg-white/5 rounded-full text-zinc-400"><X size={20}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 no-scrollbar pb-10">
                 {!replyingTo && renderCommentInput(null)}
                 {renderCommentsList(true)}
              </div>
           </div>
        </div>
      )}

      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </Layout>
  );
};

const GateScreen = ({ title, action, poster }) => (
  <div className="relative w-full aspect-video bg-black flex flex-col items-center justify-center text-center px-6 py-8 border border-white/5 shadow-2xl md:rounded-2xl overflow-hidden">
    {poster && <img src={poster} className="absolute inset-0 w-full h-full object-cover opacity-25 blur-lg scale-110" alt=""/>}
    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
    
    <div className="relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-xs md:max-w-none">
      <div className="mb-4 md:mb-6 flex justify-center p-4 md:p-6 bg-white/5 rounded-full md:rounded-3xl border border-white/10 inline-block backdrop-blur-md">
        <Play size={40} md:size={52} fill="#4F46E5" className="text-indigo-600 ml-1.5" />
      </div>
      <h2 className="text-white text-xl md:text-3xl font-black mb-6 md:mb-8 leading-tight tracking-tight px-4">{title}</h2>
      <div className="scale-90 md:scale-100">
        {action}
      </div>
    </div>
  </div>
);

export default Watch;