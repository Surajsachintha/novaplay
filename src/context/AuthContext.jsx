import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, googleProvider } from '../firebaseConfig';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const login = async () => {
    try {
      // COOP දෝෂය මඟ හැරීමට Popup එකට පෙර සරල පරීක්ෂාවක්
      const result = await signInWithPopup(auth, googleProvider);
      return result;
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user') {
        toast.error("ලොගින් වීමට නොහැකි විය. නැවත උත්සාහ කරන්න.");
      }
    }
  };

  const logout = () => {
    signOut(auth);
    toast.success("සාර්ථකව ඉවත් විය!");
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          const res = await axios.get(`https://easyfix.ceyloniq.lk:6070/api/auth/status`, {
            headers: { Authorization: `Bearer ${token}` }
          });

          setUser({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            isPremium: res.data.isPremium || false
          });
          toast.success(`ආයුබෝවන්, ${firebaseUser.displayName}!`, { icon: '👋' });
        } catch (error) {
          setUser(firebaseUser); // API එක වැඩ නැතත් Firebase user තබා ගනී
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);