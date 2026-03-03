import React, { useState, useEffect } from 'react';
import { Link } from 'react-router'; //
import { db } from './firebaseConfig';
import { collection, getDocs } from 'firebase/firestore';
import './App.css';

const Home = () => {
  const [movies, setMovies] = useState([]);

  useEffect(() => {
    const fetchMovies = async () => {
      const querySnapshot = await getDocs(collection(db, "movies"));
      setMovies(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchMovies();
  }, []);

  return (
    <div className="dashboard">
      {/* Sidebar Section */}
      <aside className="side-menu">
        <div className="logo">EASY<span>FIX</span></div>
        <nav>
          <div className="menu-group">
            <span>Menu</span>
            <div className="item active">🏠 Home</div>
            <div className="item">🎬 Movies</div>
            <div className="item">📺 TV Shows</div>
          </div>
          <div className="menu-group">
            <span>Library</span>
            <div className="item">🕒 Recent</div>
            <div className="item">⭐ Top Rated</div>
          </div>
        </nav>
      </aside>

      {/* Main Content Section */}
      <main className="main-content">
        <header className="header">
          <div className="search-bar">
            <input type="text" placeholder="Search for movies..." />
          </div>
          <div className="user-area">
            <div className="notification">🔔</div>
            <div className="avatar">S</div>
          </div>
        </header>

        <section className="hero-banner">
          <div className="hero-text">
            <h1>Altered 2025</h1>
            <p>Sci-Fi • Thriller • 2h 15m</p>
            <button className="btn-play">▶ Play Now</button>
          </div>
        </section>

        <h2 className="title">Continue Watching</h2>
        <div className="movie-grid">
          {movies.map(movie => (
            <Link to={`/watch/${movie.id}`} key={movie.id} className="movie-card">
              <div className="img-container">
                <img src={movie.thumbnail} alt={movie.title} />
                <div className="overlay"><span>Play Now</span></div>
              </div>
              <div className="card-details">
                <h3>{movie.title}</h3>
                <p>{movie.views} views • {movie.category}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Home;