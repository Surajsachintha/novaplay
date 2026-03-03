import React from 'react';
import { Routes, Route } from 'react-router'; //
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Home from './pages/Home';
import Watch from './pages/Watch';
import Profile from './pages/Profile';
import Pricing from './pages/Pricing';

function App() {
  return (
    <AuthProvider>
      {/* Toast පණිවිඩ පෙන්වන Component එක */}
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