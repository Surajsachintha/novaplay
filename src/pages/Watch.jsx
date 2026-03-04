import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useParams } from 'react-router';
import axios from 'axios';
import Hls from 'hls.js';

// Firestore imports
import { db } from '../firebaseConfig';
import { collection, getDocs, query, where, onSnapshot, doc, orderBy } from 'firebase/firestore';

import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

import {
  Play, Pause, Volume2, VolumeX, Volume1,
  Maximize, Loader2,
  AlertCircle, ThumbsUp, ThumbsDown, Share2, Info,
  SkipForward, SkipBack, Check, Crown,
  Eye, Lock, Captions, MessageCircle, Send, Reply, Smile, Settings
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

const EMOJI_CATEGORIES = [
  { label: "PEOPLE", emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😋", "😛", "😜", "🧐", "😎", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🤗", "🤔", "🤭", "🤫", "🤥", "😶", "😐", "😑", "😬", "🙄", "😴", "🤤", "😪", "😵", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕"] },
  { label: "NATURE", emojis: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐒", "🐔", "🐧", "🐦", "🐤", "🐣", "🐥", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞", "🐜", "🦟", "🦗", "🕷", "🐢", "🐍", "🦎", "🦖", "🦕", "🐙", "🦑", "🦐", "🦞", "🦀", "🐡", "🐠", "🐟", "🐬", "🐳", "🐋", "🦈", "🐊", "🐘", "🦛", "🦏", "🐪", "🦒", "🦘", "🐂", "🐎", "🐏", "🐐", "🦌", "🐕", "🐩", "🐈", "🐓", "🦃", "🦚", "🦜", "🦢", "🕊", "🐇", "🦝", "🦡", "🐁", "🐀", "🐿", "🦔"] },
  { label: "FOOD", emojis: ["🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🌽", "🥕", "🥔", "🍠", "🥐", "🍞", "🥖", "🥨", "🥯", "🧀", "🥚", "🍳", "🥞", "🥓", "🥩", "🍗", "🍖", "🌭", "🍔", "🍟", "🍕", "🥪", "🥙", "🌮", "🌯", "🥗", "🥘", "🥫", "🍝", "🍜", "🍲", "🍛", "🍣", "🍱", "🥟", "🍤", "🍙", "🍚", "🍘", "🍥", "🥠", "🥮", "🍢", "🍡", "🍧", "🍨", "🍦", "🥧", "🍰", "🎂", "🍮", "🍭", "🍬", "🍫", "🍿", "🍩", "🍪", "🌰", "🥜", "🍯", "🥛", "☕️", "🍵", "🥤", "🍶", "🍺", "🍻", "🥂", "🍷", "🥃", "🍸", "🍹", "🧉", "🍾", "🧊"] },
  { label: "ACTIVITIES", emojis: ["⚽️", "🏀", "🏈", "⚾️", "🥎", "🎾", "🏐", "🏉", "🥏", "🎱", "🏓", "🏸", "🏒", "🏑", "🥍", "🏏", "🥅", "⛳️", "🪁", "🏹", "🎣", "🤿", "🥊", "🥋", "⛸", "🎿", "🛷", "🥌", "🎯", "🪀", "🪁", "🎮", "🕹", "🎰", "🎲", "🧩", "🧸", "♠️", "♥️", "♦️", "♣️", "♟", "🎭", "🎨", "🧵", "🧶"] },
  { label: "TRAVEL", emojis: ["🚗", "🚕", "🚙", "🚌", "🚎", "🏎", "🚓", "🚑", "🚒", "🚐", "🚚", "🚛", "🚜", "🛵", "🚲", "🛴", "🚏", "🛤", "⛽️", "🚨", "🚥", "🚦", "🛑", "🚧", "⚓️", "⛵️", "🛶", "🚤", "🛳", "⛴", "🛥", "🚢", "✈️", "🛩", "🛫", "🛬", "🪂", "💺", "🚁", "🚟", "🚠", "🚡", "🚀", "🛸", "🪐", "🌠", "🌌", "☀️", "🌤", "⛅️", "🌥", "☁️", "🌦", "🌧", "⛈", "🌩", "🌨", "❄️", "☃️", "⛄️", "🌬", "💨", "🌪", "🌫", "🌊"] },
  { label: "OBJECTS", emojis: ["⌚️", "📱", "📲", "💻", "⌨️", "🖥", "🖨", "🖱", "trackball", "🕹", "🗜", "💽", "💾", "💿", "📀", "📼", "📷", "📸", "📹", "🎥", "📽", "🎞", "📞", "☎️", "📟", "📠", "📺", "📻", "🎙", "🎚", "🎛", "🧭", "⏱", "⏲", "⏰", "🕰", "⌛️", "⏳", "📡", "🔋", "🔌", "💡", "🔦", "🕯", "🪔", "🧯", "🛢", "💸", "💵", "💴", "💶", "💷", "💰", "💳", "💎", "⚖️", "🧰", "🔧", "🔨", "⚒", "🛠", "⛏", "🔩", "⚙️", "🧱", "⛓", "🧲", "🔫", "💣", "🧨", "🪓", "🔪", "🗡", "⚔️", "🛡", "🚬", "⚰️", "⚱️", "🏺", "🔮", "📿", "🧿", "💈", "⚗️", "🔭", "🔬", "🕳", "🩹", "🩺", "💊", "💉", "🩸", "🧬", "🌡", "🧹", "🧺", "🧻", "🚽", "🚰", "🚿", "🛀", "🛁", "🧼", "🪒", "🧽", "🧴", "🛎", "🔑", "🗝", "डोर", "🪑", "🛋", "🛏", "🛌", "🧸", "🖼", "🛍", "🛒", "🎁", "🎈", "🎏", "🎀", "🎊", "🎉", "🎎", "🏮", "🎐", "🧧", "✉️", "📩", "📨", "📧", "💌", "📥", "📤", "📦", "🏷", "📁", "📂", "🗂", "📅", "📆", "🗒", "🗓", "📇", "📈", "📉", "📊", "📋", "📌", "📍", "📎", "🖇", "📏", "📐", "✂️", "🗃", "🗄", "🗑", "🔒", "🔓", "🔏", "🔐", "🔑", "🗝"] },
  { label: "SYMBOLS", emojis: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "☮️", "✝️", "☪️", "🕉", "☸️", "✡️", "🔯", "🕎", "☯️", "☦️", "🛐", "⛎", "♈️", "♉️", "♊️", "♋️", "♌️", "♍️", "♎️", "♏️", "♐️", "♑️", "♒️", "♓️", "🆔", "⚛️", "🉑", "☢️", "☣️", "📴", "📳", "🈶", "🈚️", "🈸", "🈺", "🈷️", "✴️", "🆚", "💮", "🉐", "㊙️", "㊗️", "🈴", "🈵", "🈹", "🈲", "🅰️", "🅱️", "🆑", "🅾️", "🆘", "❌", "⭕️", "🛑", "⛔️", "📛", "🚫", "💯", "💢", "♨️", "🚷", "🚯", "🚳", "🚱", "🔞", "📵", "🚭", "❗️", "❕", "❓", "❔", "‼️", "⁉️", "🔅", "Bright", "〽️", "⚠️", "🚸", "🔱", "⚜️", "🔰", "♻️", "✅", "🈯️", "💹", "❇️", "✳️", "❎", "🌐", "💠", "Ⓜ️", "🌀", "💤", "🏧", "🚾", "♿️", "🅿️", "🈳", "🈂️", "🛂", "🛃", "🛄", "🛅", "🚹", "🚺", "🚼", "⚧", "🚻", "🚮", "🎦", "📶", "🈁", "🔣", "ℹ️", "🔤", "🔡", "🔠", "🆖", "🆗", "🆙", "🆒", "🆕", "🆓", "0️⃣", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟", "🔢", "#️⃣", "*️⃣", "⏏️", "▶️", "⏸", "⏯", "⏹", "⏺", "⏭", "⏮", "⏩", "⏪", "⏫", "⏬", "◀️", "🔼", "🔽", "➡️", "⬅️", "⬆️", "⬇️", "↗️", "↘️", "↙️", "↖️", "↕️", "↔️", "↪️", "↩️", "⤴️", "⤵️", "🔀", "🔁", "🔂", "🔄", "🔃", "🎵", "🎶", "➕", "➖", "➗", "✖️", "♾", "💲", "💱", "™️", "©️", "®️", "👁‍🗨", "🔚", "🔙", "🔛", "🔝", "🔜", "〰️", "➰", "➿", "✔️", "☑️", "🔘", "🔴", "🟠", "🟡", "🟢", "🔵", "🟣", "⚫️", "⚪️", "🟤", "🔺", "🔻", "🔸", "🔹", "🔶", "🔷", "🔳", "🔲", "▪️", "▫️", "◾️", "◽️", "◼️", "◻️", "🟥", "🟧", "🟨", "🟩", "🟦", "🟪", "⬛️", "⬜️", "🟫", "🔈", "🔇", "🔉", "🔊", "🔔", "🔕", "📣", "📢", "💬", "💭", "🗯", "♠️", "♣️", "♥️", "♦️", "🃏", "🎴", "🀄️", "🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚", "🕛", "🕜", "🕝", "🕞", "🕟", "🕠", "🕡", "🕢", "🕣", "🕤", "🕥", "🕦", "🕧"] }
];

// ─── Login Modal ─────────────────────────────────────────────────────────────
const LoginModal = ({ isOpen, onClose }) => {
  const { login } = useAuth();
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-zinc-900 border border-white/10 w-full max-sm rounded-2xl p-8 text-center shadow-2xl">
        <div className="w-16 h-16 bg-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-5">
          <Play size={32} className="text-indigo-500 fill-indigo-500 ml-1" />
        </div>
        <h2 className="text-white text-xl font-bold mb-2">Watch This Video</h2>
        <p className="text-zinc-400 text-sm mb-7 leading-relaxed">Sign in with your Google account to start streaming.</p>
        <button
          onClick={async () => { await login(); onClose(); }}
          className="w-full bg-white text-black h-12 rounded-full font-bold flex items-center justify-center gap-3 hover:bg-zinc-200 transition-all active:scale-95"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/smartlock/google.svg" className="w-5 h-5" alt="google" />
          Continue with Google
        </button>
      </div>
    </div>
  );
};

// ─── Custom Video Player ─────────────────────────
const VideoPlayer = ({ src, subtitles = [], videoId, onViewCounted }) => {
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
  const [isDragging, setIsDragging] = useState(false);
  const [tooltipPos, setTooltipPos] = useState(0);
  const [hoverTime, setHoverTime] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const [seekIndicator, setSeekIndicator] = useState(null);
  const [centerFlash, setCenterFlash] = useState(null);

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

  const syncSubtitles = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = tracks[i].label === currentSub ? 'showing' : 'hidden';
    }
  }, [currentSub]);

  useEffect(() => { syncSubtitles(); }, [currentSub, subtitles, loading, syncSubtitles]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTimeUpdate = () => {
      if (!isDragging) setCurrentTime(video.currentTime);
      if (video.buffered.length > 0) setBuffered(video.buffered.end(video.buffered.length - 1));
      if (!viewCounted.current && video.currentTime > 10) { viewCounted.current = true; onViewCounted?.(); }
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
    return () => video.removeEventListener('timeupdate', onTimeUpdate);
  }, [onViewCounted, isDragging, syncSubtitles]);

  const togglePlay = () => {
    if (isLocked) return;
    if (videoRef.current.paused) { videoRef.current.play(); setCenterFlash('play'); }
    else { videoRef.current.pause(); setCenterFlash('pause'); }
    setTimeout(() => setCenterFlash(null), 500);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
        wrapperRef.current?.requestFullscreen();
    } else {
        document.exitFullscreen();
    }
  };

  const handleSeekShift = (direction) => {
    if (isLocked) return;
    const v = videoRef.current;
    v.currentTime = direction === 'forward' ? Math.min(v.currentTime + 10, v.duration) : Math.max(v.currentTime - 10, 0);
    setSeekIndicator(direction === 'forward' ? 'right' : 'left');
    setTimeout(() => setSeekIndicator(null), 600);
  };

  const getXFromEvent = (e) => (e.touches ? e.touches[0].clientX : e.clientX);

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

  const handleProgressAction = (e, isMoving = false) => {
    if (!progressBarRef.current || !duration || isLocked) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    let x = getXFromEvent(e) - rect.left;
    x = Math.max(0, Math.min(x, rect.width));
    const pct = x / rect.width;
    const time = pct * duration;
    setTooltipPos(x); setHoverTime(time);
    if (isDragging || !isMoving) { setCurrentTime(time); videoRef.current.currentTime = time; }
  };

  useEffect(() => {
    const up = () => { setIsDragging(false); setShowTooltip(false); };
    const move = (e) => {
        if (isDragging) {
            if (e.cancelable) e.preventDefault();
            handleProgressAction(e, true);
        }
    };
    if (isDragging) {
      window.addEventListener('mouseup', up); window.addEventListener('mousemove', move);
      window.addEventListener('touchend', up); window.addEventListener('touchmove', move, { passive: false });
    }
    return () => {
      window.removeEventListener('mouseup', up); window.removeEventListener('mousemove', move);
      window.removeEventListener('touchend', up); window.removeEventListener('touchmove', move);
    };
  }, [isDragging, duration, isLocked]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const isInputFocused = ['input', 'textarea'].includes(document.activeElement.tagName.toLowerCase()) || document.activeElement.isContentEditable;
      if (isInputFocused) return;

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
    <div ref={wrapperRef} className="relative w-full bg-black md:rounded-2xl overflow-hidden group select-none shadow-2xl" style={{ aspectRatio: '16/9' }} 
      onMouseMove={() => {
        setShowControls(true);
        clearTimeout(controlsTimerRef.current);
        controlsTimerRef.current = setTimeout(() => playing && !isDragging && setShowControls(false), 3000);
      }}>
      <style>{`
        video::cue { background: rgba(0,0,0,0.8) !important; color: ${subColor} !important; font-size: ${subSize}px !important; text-shadow: 2px 2px 4px #000; font-family: sans-serif; }
        .vol-slider { -webkit-appearance: none; background: rgba(255,255,255,0.2); height: 3px; border-radius: 5px; outline: none; }
        .vol-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; background: #fff; border-radius: 50%; cursor: pointer; }
        .progress-container { touch-action: none; }
      `}</style>

      <video ref={videoRef} key={src} className={`w-full h-full transition-all duration-300 ${isZoomed ? 'object-cover' : 'object-contain'}`} crossOrigin="anonymous" playsInline >
        {subtitles.map((s, i) => (<track key={i} kind="subtitles" label={s.label} srcLang={s.srcLang} src={s.src} />))}
      </video>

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

      {loading && <div className="absolute inset-0 flex items-center justify-center z-[110] bg-black/20 backdrop-blur-[2px]"><Loader2 className="animate-spin text-indigo-500" size={40}/></div>}

      {!isLocked && (
        <div className={`absolute inset-0 flex flex-col justify-end z-[120] pointer-events-none transition-opacity duration-300 ${showControls || !playing || isDragging ? 'opacity-100' : 'opacity-0'}`} style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 50%)' }}>
          <div className="px-0 pb-1 no-gesture pointer-events-auto relative group/bar progress-container">
            {(showTooltip || isDragging) && (
              <div className="absolute bottom-full mb-3 px-2 py-1 bg-zinc-900 text-white text-[11px] font-bold rounded -translate-x-1/2" style={{ left: `${tooltipPos}px` }}>{fmt(hoverTime)}</div>
            )}
            <div ref={progressBarRef} className="h-[3px] group-hover/bar:h-[5px] w-full bg-white/20 relative cursor-pointer flex items-center transition-all"
              onMouseDown={(e) => { setIsDragging(true); handleProgressAction(e); }} 
              onTouchStart={(e) => { setIsDragging(true); handleProgressAction(e); }}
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
              <button onClick={() => setActiveMenu(activeMenu === 'subs' ? null : 'subs')} className={`no-gesture ${currentSub ? 'text-indigo-400' : 'text-white/60'}`}><Captions size={22}/></button>
              <button onClick={() => setActiveMenu(activeMenu === 'qual' ? null : 'qual')} className="text-[10px] font-bold text-white border border-white/30 px-2 py-1 rounded no-gesture">{currentLevel === -1 ? 'AUTO' : levels[currentLevel]?.label}</button>
              <button onClick={() => setIsZoomed(!isZoomed)} className={`no-gesture ${isZoomed ? 'text-indigo-400' : 'text-white'}`}><Maximize size={18}/></button>
              <button onClick={() => { setIsLocked(true); setShowControls(false); }} className="text-white hover:text-indigo-400 no-gesture"><Lock size={20} /></button>
              <button onClick={toggleFullscreen} className="text-white no-gesture"><Maximize size={22} className="rotate-45"/></button>
            </div>
          </div>
          {activeMenu && (
            <div className="absolute inset-0 flex items-center justify-center z-[200] no-gesture pointer-events-none p-4">
               <div className="absolute inset-0 bg-black/60 pointer-events-auto" onClick={() => setActiveMenu(null)} />
               <div className="relative bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-[280px] p-4 shadow-2xl pointer-events-auto max-h-[80%] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
                  {activeMenu === 'subs' ? (
                    <div className="space-y-4">
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-3 text-center">Subtitles Settings</p>
                      <div className="flex items-center justify-between"><span className="text-xs text-white">Size</span><input type="range" min="16" max="48" value={subSize} onChange={(e) => setSubSize(e.target.value)} className="w-24 accent-indigo-500" /></div>
                      <div className="flex gap-2 justify-center">{['#ffffff', '#ffff00', '#00ff00', '#ff0000'].map(c => <button key={c} onClick={() => setSubColor(c)} className={`w-6 h-6 rounded-full border ${subColor === c ? 'ring-2 ring-white' : 'border-white/20'}`} style={{backgroundColor: c}} />)}</div>
                      <div className="pt-2 border-t border-white/10">
                        <button onClick={() => {setCurrentSub(null); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-2 rounded hover:bg-white/10 ${!currentSub ? 'text-indigo-500 font-bold' : 'text-white/50'}`}>Off</button>
                        {subtitles.map((s, i) => <button key={i} onClick={() => {setCurrentSub(s.label); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-2 rounded hover:bg-white/10 flex justify-between items-center ${currentSub === s.label ? 'text-indigo-400 font-bold bg-white/5' : 'text-white'}`}>{s.label} {currentSub === s.label && <Check size={14}/>}</button>)}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase text-center mb-3">Quality Settings</p>
                      <button onClick={() => {hlsRef.current.currentLevel = -1; setCurrentLevel(-1); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-3 rounded hover:bg-white/10 flex justify-between ${currentLevel === -1 ? 'text-indigo-400 font-bold' : 'text-white'}`}>Auto {currentLevel === -1 && <Check size={14}/>}</button>
                      {levels.map(l => <button key={l.id} onClick={() => {hlsRef.current.currentLevel = l.id; setCurrentLevel(l.id); setActiveMenu(null)}} className={`w-full text-left text-sm py-2 px-3 rounded hover:bg-white/10 flex justify-between ${currentLevel === l.id ? 'text-indigo-400 font-bold' : 'text-white'}`}>{l.label} {currentLevel === l.id && <Check size={14}/>}</button>)}
                    </div>
                  )}
               </div>
            </div>
          )}
        </div>
      )}
      {isLocked && <button onClick={() => setIsLocked(false)} className={`absolute bottom-6 right-6 z-[160] w-12 h-12 bg-indigo-600/40 border border-indigo-500/50 rounded-full flex items-center justify-center shadow-lg transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <Lock size={20} className="text-white animate-pulse shadow-lg"/>
        </button>}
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
  const lpTimer = useRef(null);
  
  // Ref to track the active input area for outside click detection
  const emojiPickerRef = useRef(null);

  useEffect(() => {
    getDocs(query(collection(db, "movies"))).then(snap => setAllMovies(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  useEffect(() => {
    axios.get(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}`).then(res => setVideoData(res.data)).catch(() => setError('වීඩියෝව සොයාගත නොහැක.'));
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
    return onSnapshot(query(collection(db, "comments"), where("videoId", "==", videoId), orderBy("timestamp", "desc")), (snap) => setComments(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [videoId]);

  // Outside click logic - Optimized to check emojiPickerRef
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: videoData?.title || 'Watch this video',
          text: `Check out "${videoData?.title}" on NovaPlay!`,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Sharing failed', err);
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    }
  };

  const handleInteraction = async (type) => {
    if (!user) { setShowLogin(true); return; }
    const prev = interaction;
    setInteraction(interaction === type ? null : type);
    try { await axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/interaction`, { userId: user.uid, type }); } 
    catch (e) { setInteraction(prev); }
  };

  const postComment = async (parentId = null) => {
    if (!commentText.trim() || !user) return;
    await axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/comment`, { 
      userId: user.uid, 
      userName: user.displayName, 
      userImage: user.photoURL, 
      text: commentText, 
      parentId 
    });
    setCommentText(""); setReplyingTo(null); setShowEmojiPicker(false);
  };

  const toggleCommentLike = async (commentId) => {
    if (!user) { setShowLogin(true); return; }
    await axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/comment/${commentId}/like`, { userId: user.uid });
  };

  const reactToComment = async (commentId, emoji) => {
    if (!user) return;
    await axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/comment/${commentId}/react`, { userId: user.uid, emoji });
    setActiveCommentReactionId(null);
  };

  const startCommentLp = (id) => lpTimer.current = setTimeout(() => setActiveCommentReactionId(id), 500);
  const stopCommentLp = (id) => {
    if (lpTimer.current) {
        clearTimeout(lpTimer.current);
        if (!activeCommentReactionId) toggleCommentLike(id);
    }
  };

  const renderCommentInput = (parentId = null) => (
    <div className={`flex gap-3 ${parentId ? 'mt-4 animate-in slide-in-from-top-2 duration-300' : 'mb-10'}`} ref={emojiPickerRef}>
       <div className={`${parentId ? 'w-8 h-8 text-[10px]' : 'w-10 h-10'} bg-indigo-600 rounded-full flex items-center justify-center font-bold text-white shrink-0 shadow-lg overflow-hidden`}>
          {user?.photoURL ? <img src={user.photoURL} alt="" className="w-full h-full object-cover" /> : (user?.displayName?.[0] || "?")}
       </div>
       <div className="flex-1 relative">
          <div className="flex items-center gap-2 border-b border-gray-200 dark:border-white/10 focus-within:border-indigo-500 transition-all">
             <input 
               autoFocus={!!parentId}
               value={commentText} 
               onChange={(e) => setCommentText(e.target.value)} 
               placeholder={parentId ? "Write a reply..." : "Add a comment..."} 
               className="flex-1 bg-transparent py-2 text-white outline-none placeholder:text-zinc-500 text-sm md:text-base" 
             />
             <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="hidden md:block p-2 text-zinc-500 hover:text-indigo-500 transition-colors"><Smile size={20}/></button>
          </div>

          {showEmojiPicker && (
            <div className="absolute bottom-full mb-4 left-0 z-[300] bg-zinc-950/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl w-[280px] md:w-[500px] overflow-hidden animate-in fade-in zoom-in-95 duration-200 ring-1 ring-black/50">
               <div className="flex bg-zinc-900/80 border-b border-white/5 p-1 overflow-x-auto no-scrollbar">
                  {EMOJI_CATEGORIES.map(cat => (
                    <button key={cat.label} onClick={() => setActiveEmojiCat(cat.label)} className={`flex-shrink-0 px-3 py-2 text-[10px] font-black transition-all rounded-lg ${activeEmojiCat === cat.label ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}>{cat.label}</button>
                  ))}
               </div>
               <div className="p-3 grid grid-cols-6 md:grid-cols-7 gap-1 max-h-[200px] md:max-h-[250px] overflow-y-auto bg-zinc-950/50">
                  {EMOJI_CATEGORIES.find(c => c.label === activeEmojiCat)?.emojis.map((emo, idx) => (
                    <button key={`${emo}-${idx}`} onClick={() => setCommentText(commentText + emo)} className="text-xl md:text-2xl p-1.5 hover:bg-white/10 rounded-xl transition-all hover:scale-125 active:scale-90">{emo}</button>
                  ))}
               </div>
               <div className="absolute -bottom-2 left-4 w-4 h-4 bg-zinc-950 rotate-45 border-r border-b border-white/10"></div>
            </div>
          )}

          <div className="flex justify-end mt-3 gap-3">
             {parentId && <button onClick={() => {setReplyingTo(null); setCommentText("");}} className="text-zinc-500 text-sm font-bold">Cancel</button>}
             <button onClick={() => postComment(parentId)} className="bg-indigo-600 text-white px-4 md:px-6 py-2 rounded-full font-bold text-xs md:text-sm shadow-md flex items-center gap-2 active:scale-95 transition-transform"><Send size={14}/> {parentId ? "Reply" : "Comment"}</button>
          </div>
       </div>
    </div>
  );

  if (error) return <Layout searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={allMovies}><div className="h-[60vh] flex flex-col items-center justify-center text-red-500 gap-3"><AlertCircle size={44}/><p className="font-semibold">{error}</p></div></Layout>;
  if (!videoData) return <Layout searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={allMovies}><div className="h-[60vh] flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" size={40}/></div></Layout>;

  return (
    <Layout noPaddingMobile={true} searchQuery={searchTerm} setSearchQuery={setSearchTerm} allMovies={allMovies}>
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row gap-6 lg:p-4 bg-zinc-950">
        <div className="flex-1 min-w-0">
          
          {!user ? (
            <GateScreen title={`Watch "${videoData.title}"`} action={<button onClick={() => setShowLogin(true)} className="bg-indigo-600 text-white px-10 py-3 rounded-full font-bold shadow-lg transition-all active:scale-95">Sign In to Watch</button>} poster={videoData.thumbnail} />
          ) : videoData.isPremium && !user.isPremium ? (
            <Link to="/pricing"> <GateScreen title="Premium Content" action={<button className="bg-yellow-500 text-black px-10 py-3 rounded-full font-bold shadow-lg">Upgrade to VIP</button>} poster={videoData.thumbnail} /> </Link>
          ) : (
            <VideoPlayer src={videoData.videoUrl} subtitles={videoData.subtitles || []} videoId={videoId} onViewCounted={() => axios.post(`https://easyfix.ceyloniq.lk:6070/api/videos/${videoId}/view`)} />
          )}

          <div className="mt-6 px-4 lg:px-0">
            <h1 className="text-xl md:text-2xl font-bold text-white leading-tight">{videoData.title}</h1>
            <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pb-6 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white font-black text-xl shadow-lg">N</div>
                <div><p className="font-bold text-white text-lg">NovaPlay Studios</p><p className="text-sm text-zinc-500 flex items-center gap-1.5"><Eye size={12}/> {videoData.views?.toLocaleString()} views</p></div>
              </div>
              <div className="flex items-center gap-2">
                 <div className="flex bg-zinc-900 rounded-full p-1 border border-white/5">
                   <button onClick={() => handleInteraction('like')} className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all ${interaction === 'like' ? 'bg-indigo-600 text-white shadow-lg' : 'text-white hover:bg-zinc-800'}`}>
                     <ThumbsUp size={16} fill={interaction === 'like' ? 'white' : 'none'}/> Like {videoLikeCount > 0 && videoLikeCount}
                   </button>
                   <div className="w-[1px] h-6 bg-white/10 self-center mx-0.5" />
                   <button onClick={() => handleInteraction('dislike')} className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all ${interaction === 'dislike' ? 'bg-red-600 text-white shadow-lg' : 'text-white hover:bg-zinc-800'}`}>
                     <ThumbsDown size={16} fill={interaction === 'dislike' ? 'white' : 'none'}/>
                   </button>
                 </div>
                 <button onClick={handleShare} className="flex items-center gap-2 bg-zinc-900 text-white px-6 py-2 rounded-full font-bold hover:bg-zinc-800 transition-colors border border-white/5">
                   <Share2 size={16}/> Share
                 </button>
              </div>
            </div>

            <div className="mt-6 p-4 bg-zinc-900/40 rounded-2xl border border-white/5">
               <div className="flex items-center gap-2 text-xs font-black text-zinc-500 uppercase tracking-widest mb-2"><Info size={14}/> Description</div>
               <p className={`text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap ${!descExpanded && videoData.description?.length > 200 ? 'line-clamp-3' : ''}`}>
                 {videoData.description || "මෙම වීඩියෝව සඳහා විස්තරයක් ඇතුළත් කර නොමැත."}
               </p>
               {videoData.description?.length > 200 && (
                 <button onClick={() => setDescExpanded(!descExpanded)} className="mt-2 text-xs font-bold text-indigo-500 hover:text-indigo-400">
                    {descExpanded ? "Show less" : "Show more"}
                 </button>
               )}
            </div>

            <div className="mt-10 pb-10">
              <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-8"><MessageCircle size={22}/> {comments.length} Comments</h3>
              
              {!replyingTo && renderCommentInput(null)}

              <div className="space-y-8">
                {comments.filter(c => !c.parentId).map(comment => (
                  <div key={comment.id} className="flex gap-4 group">
                    <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center font-bold text-indigo-400 shrink-0 border border-white/5 overflow-hidden">
                       {comment.userImage ? <img src={comment.userImage} alt="" className="w-full h-full object-cover" /> : comment.userName?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2"><span className="text-xs font-black text-white uppercase tracking-wide">{comment.userName}</span></div>
                      <p className="text-sm text-zinc-300 mt-1 leading-relaxed break-words">{comment.text}</p>
                      <div className="flex items-center gap-5 mt-3 overflow-x-auto no-scrollbar pb-1">
                         <div className="relative shrink-0">
                            {activeCommentReactionId === comment.id && (
                                <div className="absolute bottom-full mb-2 left-0 bg-zinc-900 border border-white/10 p-2 rounded-full flex gap-3 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-300 z-[200]">
                                    {["❤️", "🔥", "😂", "😢", "😮"].map(emo => (
                                        <button key={emo} onClick={() => reactToComment(comment.id, emo)} className="text-xl hover:scale-125 transition-transform drop-shadow-sm">{emo}</button>
                                    ))}
                                </div>
                            )}
                            <button onMouseDown={() => startCommentLp(comment.id)} onMouseUp={() => stopCommentLp(comment.id)} onTouchStart={() => startCommentLp(comment.id)} onTouchEnd={() => stopCommentLp(comment.id)} className={`flex items-center gap-1.5 text-[11px] font-bold transition-colors ${comment.likes?.[user?.uid] ? 'text-indigo-500' : 'text-zinc-500 hover:text-white'}`}>
                                <ThumbsUp size={14} fill={comment.likes?.[user?.uid] ? 'currentColor' : 'none'}/> {Object.keys(comment.likes || {}).length > 0 && Object.keys(comment.likes).length}
                            </button>
                         </div>
                         <button onClick={() => {setReplyingTo(comment.id); setCommentText("");}} className={`shrink-0 text-[10px] font-black flex items-center gap-1.5 transition-colors uppercase tracking-widest ${replyingTo === comment.id ? 'text-indigo-500' : 'text-zinc-500 hover:text-indigo-500'}`}><Reply size={14}/> Reply</button>
                         <div className="flex gap-1 shrink-0">
                            {Object.entries(comment.reactions || {}).slice(0, 3).map(([uid, emo]) => (<span key={uid} className="text-[10px] bg-white/5 rounded-full px-1">{emo}</span>))}
                            {Object.keys(comment.reactions || {}).length > 0 && <span className="text-[10px] text-zinc-500 font-bold ml-1">{Object.keys(comment.reactions).length}</span>}
                         </div>
                      </div>

                      {replyingTo === comment.id && renderCommentInput(comment.id)}

                      <div className="ml-4 md:ml-6 mt-4 space-y-4 border-l-2 border-white/5 pl-4">
                        {comments.filter(r => r.parentId === comment.id).map(reply => (
                          <div key={reply.id} className="flex gap-3">
                            <div className="w-6 h-6 bg-zinc-900 rounded-full flex items-center justify-center text-[9px] font-black text-indigo-500 border border-white/5 shrink-0 overflow-hidden">
                               {reply.userImage ? <img src={reply.userImage} alt="" className="w-full h-full object-cover" /> : reply.userName?.[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] font-black dark:text-indigo-400 uppercase">{reply.userName}</p>
                              <p className="text-xs text-zinc-400 mt-0.5 break-words">{reply.text}</p>
                              <button onClick={() => toggleCommentLike(reply.id)} className={`flex items-center gap-1 mt-1.5 text-[10px] font-bold transition-colors ${reply.likes?.[user?.uid] ? 'text-indigo-500' : 'text-zinc-500'}`}>
                                <ThumbsUp size={11} fill={reply.likes?.[user?.uid] ? 'currentColor' : 'none'}/> {Object.keys(reply.likes || {}).length > 0 && Object.keys(reply.likes).length}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="lg:w-[380px] shrink-0 px-4 lg:px-0">
            <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-6 flex items-center gap-2"><Info size={14}/> Up Next</h3>
            <div className="space-y-4">{[1,2,3,4,5].map(i => <SidebarCard key={i} index={i}/>)}</div>
        </div>
      </div>
      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </Layout>
  );
};

const GateScreen = ({ title, action, poster }) => (
  <div className="relative w-full aspect-video bg-black flex flex-col items-center justify-center text-center p-8 border border-white/5 shadow-2xl">
    {poster && <img src={poster} className="absolute inset-0 w-full h-full object-cover opacity-20 blur-xl scale-110" alt=""/>}
    <div className="relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="mb-6 flex justify-center p-6 bg-white/5 rounded-3xl border border-white/10 inline-block"><Play size={52} fill="#4F46E5" className="text-indigo-600 ml-2" /></div>
      <h2 className="text-white text-3xl font-black mb-8 leading-tight">{title}</h2>{action}
    </div>
  </div>
);

const SidebarCard = ({ index }) => (
  <div className="flex gap-4 cursor-pointer group p-2 rounded-2xl hover:bg-white/5 transition-all">
    <div className="w-40 h-24 bg-zinc-900 rounded-xl overflow-hidden shrink-0 shadow-lg border border-white/5">
      <img src={`https://picsum.photos/seed/${index+300}/300/180`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt=""/>
    </div>
    <div className="flex flex-col justify-center min-w-0">
      <h4 className="text-sm font-bold text-zinc-100 line-clamp-2 group-hover:text-indigo-500 transition-colors">NovaPlay Original — Season 2 Episode {index}</h4>
      <p className="text-xs text-zinc-500 mt-2 font-medium">NovaPlay Studios</p>
    </div>
  </div>
);

export default Watch;