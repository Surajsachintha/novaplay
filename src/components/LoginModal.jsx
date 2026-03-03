import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogIn, X, Crown, PlayCircle } from 'lucide-react';

const LoginModal = ({ isOpen, onClose }) => {
  const { login } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose}></div>
      
      {/* Modal Content */}
      <div className="relative bg-white dark:bg-zinc-900 w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
        <button onClick={onClose} className="absolute top-6 right-6 text-zinc-400 hover:text-zinc-100">
          <X size={24} />
        </button>

        <div className="p-10 text-center">
          <div className="w-20 h-20 bg-red-600/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <PlayCircle size={40} className="text-red-600" />
          </div>
          
          <h2 className="text-2xl font-black tracking-tight mb-2">Login Required</h2>
          <p className="text-zinc-500 text-sm mb-8 leading-relaxed">
            මෙම චිත්‍රපටය නැරඹීමට කරුණාකර ඔබගේ Google ගිණුමෙන් ලොගින් වන්න. 
          </p>

          <button 
            onClick={async () => { await login(); onClose(); }}
            className="w-full bg-zinc-900 dark:bg-white text-white dark:text-black h-14 rounded-2xl font-black flex items-center justify-center gap-3 hover:opacity-90 transition-all active:scale-95 shadow-xl shadow-black/20"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/smartlock/google.svg" className="w-5 h-5" alt="google" />
            Continue with Google
          </button>

          <div className="mt-8 flex items-center justify-center gap-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
            <span className="flex items-center gap-1"><Crown size={12} /> HD Content</span>
            <span>•</span>
            <span>Secure Access</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;