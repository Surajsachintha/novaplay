import React, { useEffect, useRef } from "react";
import videojs from "video.js";
import "video.js/dist/video-js.css";

const MoviePlayer = ({ moviePath }) => {
  const containerRef = useRef(null);
  const playerRef = useRef(null);

  const workerBaseURL = "https://video-proxy.surajlanka98.workers.dev";
  const videoSrc = `${workerBaseURL}/${moviePath}`;

  useEffect(() => {
    if (!containerRef.current) return;

    // 🔥 Create video element manually
    const videoElement = document.createElement("video");
    videoElement.className =
      "video-js vjs-big-play-centered vjs-theme-city";
    videoElement.playsInline = true;

    containerRef.current.appendChild(videoElement);

    const player = (playerRef.current = videojs(videoElement, {
      autoplay: false,
      controls: true,
      responsive: true,
      fluid: true,
      sources: [
        {
          src: videoSrc,
          type: "application/x-mpegURL",
        },
      ],
    }));

    return () => {
      if (player && !player.isDisposed()) {
        player.dispose();
      }
    };
  }, [videoSrc]);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: "1000px",
        margin: "20px auto",
      }}
    >
      <div
        ref={containerRef}
        onContextMenu={(e) => e.preventDefault()}
        data-vjs-player
      />
    </div>
  );
};

export default MoviePlayer;