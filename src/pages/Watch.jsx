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
  Eye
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
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-[#0f0f0f] border border-white/10 w-full max-w-sm rounded-2xl p-8 text-center shadow-2xl animate-fade-in">
        <div className="w-16 h-16 bg-red-600/15 rounded-full flex items-center justify-center mx-auto mb-5">
          <Play size={32} className="text-red-500 fill-red-500 ml-1" />
        </div>
        <h2 className="text-white text-xl font-bold mb-2">Watch This Video</h2>
        <p className="text-white/50 text-sm mb-7 leading-relaxed">
          Sign in with your Google account to start streaming.
        </p>
        <button
          onClick={async () => { await login(); onClose(); }}
          className="w-full bg-white text-black h-12 rounded-full font-semibold flex items-center justify-center gap-3 hover:bg-gray-100 transition-all active:scale-95"
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/smartlock/google.svg"
            className="w-5 h-5"
            alt="google"
          />
          Continue with Google
        </button>
        <button onClick={onClose} className="mt-4 text-white/30 text-xs hover:text-white/50 transition-colors">
          Cancel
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
  const controlsTimerRef = useRef(null);
  const viewCounted = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [loading, setLoading] = useState(true);
  const [seeking, setSeeking] = useState(false);

  // Quality
  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(-1); // -1 = Auto
  const [showQualityMenu, setShowQualityMenu] = useState(false);

  // Subtitles
  const [currentSub, setCurrentSub] = useState(null);
  const [showSubMenu, setShowSubMenu] = useState(false);

  // Settings (playback speed)
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  // Seek indicator
  const [seekIndicator, setSeekIndicator] = useState(null);
  // Click handling — single = play/pause, double = seek
  const clickTimerRef = useRef(null);
  const [centerFlash, setCenterFlash] = useState(false); // play/pause center flash

  // ── HLS Init ──
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    setLoading(true);
    setPlaying(false);
    viewCounted.current = false;

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: false });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        const qs = data.levels.map((l, i) => ({
          id: i,
          label: l.height ? `${l.height}p` : `Level ${i}`,
          bitrate: l.bitrate,
        }));
        setLevels(qs);
        setCurrentLevel(-1);
        setLoading(false);
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, { level }) => {
        setCurrentLevel(level);
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) console.error('HLS fatal error', data);
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari native HLS
      video.src = src;
      setLoading(false);
    }

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [src]);

  // ── Subtitle Track Sync ──
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    Array.from(video.textTracks).forEach((t) => {
      t.mode = t.label === currentSub ? 'showing' : 'hidden';
    });
  }, [currentSub]);

  // ── Video Events ──
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      if (video.buffered.length > 0) {
        setBuffered(video.buffered.end(video.buffered.length - 1));
      }
      // View count after 10s
      if (!viewCounted.current && video.currentTime > 10) {
        viewCounted.current = true;
        onViewCounted?.();
      }
    };
    const onDurationChange = () => setDuration(video.duration);
    const onWaiting = () => setLoading(true);
    const onCanPlay = () => setLoading(false);

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('durationchange', onDurationChange);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('loadeddata', onCanPlay);

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('durationchange', onDurationChange);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('loadeddata', onCanPlay);
    };
  }, [onViewCounted]);

  // ── Fullscreen listener ──
  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // ── Keyboard Shortcuts ──
  useEffect(() => {
    const handler = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const video = videoRef.current;
      if (!video) return;
      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          video.currentTime = Math.min(video.currentTime + 10, video.duration);
          flashSeek('forward');
          break;
        case 'ArrowLeft':
          e.preventDefault();
          video.currentTime = Math.max(video.currentTime - 10, 0);
          flashSeek('backward');
          break;
        case 'ArrowUp':
          e.preventDefault();
          video.volume = Math.min(video.volume + 0.1, 1);
          setVolume(video.volume);
          break;
        case 'ArrowDown':
          e.preventDefault();
          video.volume = Math.max(video.volume - 0.1, 0);
          setVolume(video.volume);
          break;
        case 'm':
          toggleMute();
          break;
        case 'f':
          toggleFullscreen();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  // ── Controls auto-hide ──
  const showControlsTemp = useCallback(() => {
    setShowControls(true);
    clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setShowControls(false);
    }, 3000);
  }, []);

  // ── Actions ──
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.paused ? v.play() : v.pause();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleVolume = (val) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = val;
    v.muted = val === 0;
    setVolume(val);
    setMuted(val === 0);
  };

  const handleSeek = (e) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    v.currentTime = pct * duration;
  };

  const handleQuality = (id) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = id;
      setCurrentLevel(id);
    }
    setShowQualityMenu(false);
  };

  const handlePlaybackRate = (rate) => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = rate;
    setPlaybackRate(rate);
    setShowSettingsMenu(false);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      wrapperRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const flashSeek = (type) => {
    setSeekIndicator({ type, show: true });
    setTimeout(() => setSeekIndicator(null), 700);
  };

  // Progress bar pct
  const progressPct = duration ? (currentTime / duration) * 100 : 0;
  const bufferedPct = duration ? (buffered / duration) * 100 : 0;

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const qualityLabel =
    currentLevel === -1
      ? 'Auto'
      : levels[currentLevel]?.label ?? 'Auto';

  // ── Single vs Double click handler ──
  const handleVideoClick = useCallback((e) => {
    // Ignore clicks that land on control bar elements
    if (e.target.closest('[data-controls]')) return;

    if (clickTimerRef.current) {
      // ── DOUBLE CLICK ──
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;

      const rect = wrapperRef.current.getBoundingClientRect();
      const third = rect.width / 3;
      const x = e.clientX - rect.left;

      if (x < third) {
        // Left third → rewind
        videoRef.current.currentTime = Math.max(videoRef.current.currentTime - 10, 0);
        flashSeek('backward');
      } else if (x > rect.width - third) {
        // Right third → forward
        videoRef.current.currentTime = Math.min(videoRef.current.currentTime + 10, videoRef.current.duration);
        flashSeek('forward');
      } else {
        // Centre → also forward like YouTube
        videoRef.current.currentTime = Math.min(videoRef.current.currentTime + 10, videoRef.current.duration);
        flashSeek('forward');
      }
    } else {
      // ── SINGLE CLICK (wait 220ms to confirm not double) ──
      clickTimerRef.current = setTimeout(() => {
        clickTimerRef.current = null;
        togglePlay();
        setCenterFlash(true);
        setTimeout(() => setCenterFlash(false), 500);
      }, 220);
    }
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="relative w-full bg-black rounded-xl overflow-hidden group select-none"
      style={{ aspectRatio: '16/9' }}
      onMouseMove={showControlsTemp}
      onMouseLeave={() => { if (playing) setShowControls(false); }}
      onClick={handleVideoClick}
    >
      {/* ── Video Element ── */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        onContextMenu={(e) => e.preventDefault()}
        crossOrigin="anonymous"
        playsInline
      >
        {subtitles.map((sub) => (
          <track
            key={sub.srcLang}
            kind="captions"
            label={sub.label}
            srcLang={sub.srcLang}
            src={sub.src}
          />
        ))}
      </video>

      {/* ── Nova Logo Loading Spinner ── */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          {/* Outer spinning ring */}
          <div className="absolute w-20 h-20 rounded-full border-4 border-white/10 border-t-indigo-500 animate-spin" />
          {/* Inner logo */}
          <div className="w-12 h-12 rounded-2xl overflow-hidden shadow-xl">
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <defs>
                <linearGradient id="novaFav" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="100%" stopColor="#9333EA" />
                </linearGradient>
              </defs>
              <rect width="100" height="100" rx="24" fill="url(#novaFav)" />
              <path d="M30 30H45L65 55V30H75V70H60L40 45V70H30V30Z" fill="white" />
            </svg>
          </div>
        </div>
      )}

      {/* ── Center Play/Pause Flash ── */}
      {centerFlash && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="w-16 h-16 bg-black/50 rounded-full flex items-center justify-center animate-ping-once">
            {playing
              ? <Pause size={28} className="fill-white text-white" />
              : <Play size={28} className="fill-white text-white ml-1" />
            }
          </div>
        </div>
      )}

      {/* ── Double-Click Seek Flash (YouTube ripple style) ── */}
      {seekIndicator && (
        <div
          className={`absolute top-0 bottom-0 w-1/3 pointer-events-none flex flex-col items-center justify-center gap-2 ${
            seekIndicator.type === 'forward' ? 'right-0' : 'left-0'
          }`}
          style={{
            background: seekIndicator.type === 'forward'
              ? 'radial-gradient(ellipse at right, rgba(255,255,255,0.12) 0%, transparent 70%)'
              : 'radial-gradient(ellipse at left, rgba(255,255,255,0.12) 0%, transparent 70%)',
          }}
        >
          <div className="flex flex-col items-center gap-1 text-white">
            {/* Chevron arrows */}
            <div className={`flex gap-0.5 ${seekIndicator.type === 'backward' ? 'flex-row-reverse' : ''}`}>
              {[0, 1, 2].map((i) => (
                <svg key={i} width="18" height="18" viewBox="0 0 24 24" fill="white" className="opacity-90"
                  style={{ opacity: 0.4 + i * 0.3 }}>
                  {seekIndicator.type === 'forward'
                    ? <path d="M9 18l6-6-6-6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                    : <path d="M15 18l-6-6 6-6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  }
                </svg>
              ))}
            </div>
            <span className="text-[13px] font-bold bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm">
              {seekIndicator.type === 'forward' ? '+10 seconds' : '-10 seconds'}
            </span>
          </div>
        </div>
      )}

      {/* ── Controls Overlay ── */}
      <div
        data-controls
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-0 flex flex-col justify-end transition-opacity duration-300 ${
          showControls || !playing ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.4) 30%, transparent 60%)' }}
      >
        {/* ── Progress Bar ── */}
        <div
          className="relative w-full cursor-pointer px-3 mb-1 group/bar"
          style={{ paddingTop: '10px', paddingBottom: '4px' }}
          onClick={handleSeek}
        >
          {/* Track */}
          <div className="relative h-1 group-hover/bar:h-[5px] transition-all duration-150 rounded-full overflow-visible bg-white/20">
            {/* Buffered */}
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-white/25"
              style={{ width: `${bufferedPct}%` }}
            />
            {/* Played */}
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-red-500"
              style={{ width: `${progressPct}%` }}
            />
            {/* Thumb dot */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none ring-2 ring-red-500"
              style={{ left: `calc(${progressPct}% - 7px)` }}
            />
          </div>
        </div>

        {/* ── Bottom Control Bar ── */}
        <div
          className="flex items-center gap-1 px-3 pb-3 pt-1"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Play / Pause */}
          <CtrlBtn onClick={togglePlay} tooltip={playing ? 'Pause (k)' : 'Play (k)'}>
            {playing
              ? <Pause size={20} className="fill-white text-white" />
              : <Play size={20} className="fill-white text-white ml-0.5" />
            }
          </CtrlBtn>

          {/* Skip Back */}
          <CtrlBtn
            onClick={() => { videoRef.current.currentTime -= 10; flashSeek('backward'); }}
            tooltip="Back 10s (←)"
            className="hidden sm:flex"
          >
            <SkipBack size={18} className="text-white" />
          </CtrlBtn>

          {/* Skip Forward */}
          <CtrlBtn
            onClick={() => { videoRef.current.currentTime += 10; flashSeek('forward'); }}
            tooltip="Forward 10s (→)"
            className="hidden sm:flex"
          >
            <SkipForward size={18} className="text-white" />
          </CtrlBtn>

          {/* Volume */}
          <div className="flex items-center gap-1 group/vol">
            <CtrlBtn onClick={toggleMute} tooltip={muted ? 'Unmute (m)' : 'Mute (m)'}>
              <VolumeIcon size={19} className="text-white" />
            </CtrlBtn>
            <div className="overflow-hidden w-0 group-hover/vol:w-[84px] transition-all duration-200">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolume(parseFloat(e.target.value))}
                className="w-20 cursor-pointer accent-white"
                style={{ height: '3px' }}
              />
            </div>
          </div>

          {/* Time */}
          <span className="text-white/75 text-[12px] font-mono tabular-nums pl-1 pr-1 leading-none whitespace-nowrap">
            {fmt(currentTime)}
            <span className="text-white/35 mx-1">/</span>
            {fmt(duration)}
          </span>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Subtitles */}
          {subtitles.length > 0 && (
            <div className="relative">
              <CtrlBtn
                onClick={() => { setShowSubMenu(p => !p); setShowQualityMenu(false); setShowSettingsMenu(false); }}
                tooltip="Subtitles"
                active={!!currentSub}
              >
                <Languages size={18} className="text-white" />
              </CtrlBtn>
              {showSubMenu && (
                <DropMenu title="Subtitles" onClose={() => setShowSubMenu(false)}>
                  {[{ label: 'Off', srcLang: null }, ...subtitles].map((sub) => {
                    const isActive = currentSub === (sub.srcLang ? sub.label : null);
                    return (
                      <DropItem
                        key={sub.srcLang ?? 'off'}
                        active={isActive}
                        onClick={() => { setCurrentSub(sub.srcLang ? sub.label : null); setShowSubMenu(false); }}
                      >
                        {sub.label}
                      </DropItem>
                    );
                  })}
                </DropMenu>
              )}
            </div>
          )}

          {/* Quality Badge */}
          {levels.length > 0 && (
            <div className="relative">
              <button
                onClick={() => { setShowQualityMenu(p => !p); setShowSubMenu(false); setShowSettingsMenu(false); }}
                className="flex items-center gap-1 h-8 px-2.5 rounded-md text-[11px] font-bold text-white border border-white/20 hover:border-white/50 hover:bg-white/10 transition-all"
              >
                {qualityLabel === 'Auto' ? (
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                    Auto
                  </span>
                ) : qualityLabel}
              </button>
              {showQualityMenu && (
                <DropMenu title="Quality" onClose={() => setShowQualityMenu(false)}>
                  {[{ id: -1, label: 'Auto' }, ...levels].map((l) => (
                    <DropItem
                      key={l.id}
                      active={currentLevel === l.id}
                      onClick={() => handleQuality(l.id)}
                    >
                      {l.id === -1 ? (
                        <span className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Auto
                        </span>
                      ) : l.label}
                    </DropItem>
                  ))}
                </DropMenu>
              )}
            </div>
          )}

          {/* Settings / Speed */}
          <div className="relative">
            <CtrlBtn
              onClick={() => { setShowSettingsMenu(p => !p); setShowQualityMenu(false); setShowSubMenu(false); }}
              tooltip="Settings"
              active={showSettingsMenu}
            >
              <Settings
                size={18}
                className={`text-white transition-transform duration-500 ${showSettingsMenu ? 'rotate-45' : ''}`}
              />
            </CtrlBtn>
            {showSettingsMenu && (
              <DropMenu title="Playback Speed" onClose={() => setShowSettingsMenu(false)}>
                {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                  <DropItem
                    key={r}
                    active={playbackRate === r}
                    onClick={() => handlePlaybackRate(r)}
                  >
                    {r === 1 ? 'Normal' : `${r}×`}
                  </DropItem>
                ))}
              </DropMenu>
            )}
          </div>

          {/* Fullscreen */}
          <CtrlBtn onClick={toggleFullscreen} tooltip={fullscreen ? 'Exit fullscreen (f)' : 'Fullscreen (f)'}>
            {fullscreen
              ? <Minimize size={19} className="text-white" />
              : <Maximize size={19} className="text-white" />
            }
          </CtrlBtn>
        </div>
      </div>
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
    const fetchData = async () => {
      try {
        setError(null);
        const res = await axios.get(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}`);
        setVideoData(res.data);
      } catch {
        setError('වීඩියෝව සොයාගත නොහැක.');
      }
    };
    fetchData();
  }, [videoId]);

  const handleViewCounted = useCallback(() => {
    axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/view`)
      .then(() => setVideoData(prev => ({ ...prev, views: (prev?.views || 0) + 1 })))
      .catch(() => {});
  }, [videoId]);

  const canPlay = user && (!videoData?.isPremium || user?.isPremium);

  if (error) return (
    <Layout>
      <div className="h-[60vh] flex flex-col items-center justify-center text-red-500 gap-3">
        <AlertCircle size={44} />
        <p className="font-semibold">{error}</p>
      </div>
    </Layout>
  );

  if (!videoData) return (
    <Layout>
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-red-500" size={40} />
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row gap-6">

        {/* ── Main Column ── */}
        <div className="flex-1 min-w-0">

          {/* Player Area */}
          {!user ? (
            <GateScreen
              title={`Watch "${videoData.title}"`}
              icon={<Play size={52} className="text-red-500 fill-red-500 ml-2" />}
              description="Sign in to start streaming this video."
              action={
                <button
                  onClick={() => setShowLogin(true)}
                  className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-full font-semibold transition-all active:scale-95 shadow-lg"
                >
                  <LogIn size={18} /> Sign In to Watch
                </button>
              }
              poster={videoData.thumbnail}
            />
          ) : videoData.isPremium && !user.isPremium ? (
            <GateScreen
              title="Premium Content"
              icon={<Crown size={52} className="text-yellow-400" />}
              description="Upgrade to Nova VIP to unlock this video and all premium content."
              action={
                <button className="inline-flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-black px-8 py-3 rounded-full font-bold transition-all active:scale-95 shadow-lg">
                  <Crown size={18} /> Upgrade to VIP
                </button>
              }
              poster={videoData.thumbnail}
            />
          ) : (
            <VideoPlayer
              src={videoData.videoUrl}
              subtitles={videoData.subtitles || []}
              videoId={videoId}
              onViewCounted={handleViewCounted}
            />
          )}

          {/* Video Info */}
          <div className="mt-5 px-0.5">
            <h1 className="text-lg md:text-xl font-bold dark:text-white text-gray-900 leading-snug">
              {videoData.title}
            </h1>

            {/* Meta Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white font-bold text-base shrink-0">
                  N
                </div>
                <div>
                  <p className="font-semibold text-sm dark:text-white text-gray-800">NovaPlay Studios</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1.5">
                    <Eye size={11} />
                    {videoData.views?.toLocaleString() ?? 0} views
                    {videoData.isPremium && (
                      <span className="ml-1.5 inline-flex items-center gap-0.5 bg-yellow-500/10 text-yellow-500 text-[10px] font-bold px-1.5 py-0.5 rounded border border-yellow-500/20">
                        <Crown size={9} /> VIP
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button className="flex items-center gap-2 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 px-5 py-2 rounded-full text-sm font-medium transition-colors dark:text-white">
                  <ThumbsUp size={15} /> Like
                </button>
                <button className="flex items-center gap-2 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 px-5 py-2 rounded-full text-sm font-medium transition-colors dark:text-white">
                  <Share2 size={15} /> Share
                </button>
              </div>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mt-4">
              {videoData.subtitles?.length > 0 && (
                <Tag icon={<Languages size={11} />} label={`${videoData.subtitles.length} Subtitle${videoData.subtitles.length > 1 ? 's' : ''}`} color="blue" />
              )}
              <Tag icon={<Settings size={11} />} label="Adaptive Streaming" color="zinc" />
              {videoData.isPremium && (
                <Tag icon={<Crown size={11} />} label="Premium" color="yellow" />
              )}
            </div>
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="lg:w-[360px] shrink-0">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Info size={13} /> Up Next
          </p>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <SidebarCard key={i} index={i} />
            ))}
          </div>
        </div>
      </div>

      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </Layout>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const GateScreen = ({ title, icon, description, action, poster }) => (
  <div
    className="relative w-full rounded-xl overflow-hidden flex items-center justify-center"
    style={{ aspectRatio: '16/9', background: '#0a0a0a' }}
  >
    {poster && (
      <img src={poster} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20 blur-sm" />
    )}
    <div className="relative z-10 flex flex-col items-center text-center p-8 gap-4 max-w-sm">
      <div className="w-20 h-20 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center">
        {icon}
      </div>
      <h3 className="text-white text-xl font-bold">{title}</h3>
      <p className="text-white/50 text-sm leading-relaxed">{description}</p>
      {action}
    </div>
  </div>
);

const Tag = ({ icon, label, color }) => {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    zinc: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
    yellow: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border ${colors[color]}`}>
      {icon} {label}
    </span>
  );
};

const SidebarCard = ({ index }) => (
  <div className="flex gap-3 group cursor-pointer p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all">
    <div className="w-[168px] h-[95px] shrink-0 rounded-lg overflow-hidden bg-zinc-800">
      <img
        src={`https://picsum.photos/seed/nv${index + 10}/336/190`}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        alt=""
      />
    </div>
    <div className="flex flex-col justify-center min-w-0 gap-1.5">
      <h4 className="text-[13px] font-semibold leading-snug line-clamp-2 dark:text-zinc-200 text-gray-800 group-hover:text-red-500 transition-colors">
        NovaPlay Original — Season {index}
      </h4>
      <p className="text-[11px] text-gray-400">NovaPlay Studios</p>
      <p className="text-[11px] text-gray-400">Premium • 2026</p>
    </div>
  </div>
);

// ─── Player UI Primitives ─────────────────────────────────────────────────────

const CtrlBtn = ({ onClick, tooltip, active, className = '', children }) => (
  <div className={`relative group/tip ${className}`}>
    <button
      onClick={onClick}
      className={`flex items-center justify-center w-9 h-9 rounded-full transition-all duration-150 hover:bg-white/15 active:scale-90 ${active ? 'text-white' : 'text-white/75 hover:text-white'}`}
    >
      {children}
    </button>
    {tooltip && (
      <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-zinc-900/95 border border-white/10 text-white text-[11px] font-medium px-2 py-1 rounded-md whitespace-nowrap shadow-xl opacity-0 group-hover/tip:opacity-100 scale-95 group-hover/tip:scale-100 transition-all duration-150 z-50">
        {tooltip}
      </span>
    )}
  </div>
);

const DropMenu = ({ title, children }) => (
  <div className="absolute bottom-12 right-0 z-50 bg-[#181818] border border-white/10 rounded-2xl overflow-hidden w-48 shadow-2xl">
    {title && (
      <p className="text-white/35 text-[10px] font-bold uppercase tracking-widest px-4 pt-3.5 pb-2">
        {title}
      </p>
    )}
    <div className="pb-2">{children}</div>
  </div>
);

const DropItem = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`w-full text-left px-4 py-2.5 text-[13px] flex items-center gap-2.5 transition-colors duration-100 ${
      active ? 'text-white font-semibold' : 'text-white/60 hover:text-white hover:bg-white/6'
    }`}
  >
    <span className={`w-3 h-3 flex items-center justify-center shrink-0 ${active ? 'opacity-100' : 'opacity-0'}`}>
      <Check size={11} className="text-red-400" />
    </span>
    {children}
  </button>
);

export default Watch;