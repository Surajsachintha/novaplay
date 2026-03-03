import React, { useEffect } from 'react';
import { Routes, Route } from 'react-router'; 
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Home from './pages/Home';
import Watch from './pages/Watch';
import Profile from './pages/Profile';
import Pricing from './pages/Pricing';

function App() {
  
  useEffect(() => {
    // index.html එකේ ඇති initial-loader එක ලබා ගැනීම
    const initialLoader = document.getElementById('initial-loader');
    
    if (initialLoader) {
      // පොඩි වෙලාවක් (Delay එකක්) ලබා දී Loader එක අයින් කිරීම (Smooth වෙන්න)
      const timer = setTimeout(() => {
        // ලෝඩර් එක හෙමින් අතුරුදහන් කිරීම (Fade out)
        initialLoader.style.opacity = '0';
        
        // Scroll එක Enable කිරීම (html සහ body දෙකටම)
        document.documentElement.style.overflow = 'unset';
        document.body.style.overflow = 'unset';
        
        // තත්පර 0.5 කට පසු ලෝඩර් එක සම්පූර්ණයෙන්ම Display: none කිරීම
        setTimeout(() => {
          initialLoader.style.display = 'none';
        }, 500);
      }, 1000); // තත්පරයක Loader එකක් පෙන්වන්න

      return () => clearTimeout(timer); // Cleanup timer
    }
  }, []);

  return (
    <AuthProvider>
      <Toaster 
        position="top-center" 
        toastOptions={{
          duration: 3000,
          style: { background: '#18181b', color: '#fff', borderRadius: '12px' }
        }} 
      />
      
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/watch/:videoId" element={<Watch />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/pricing" element={<Pricing />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;