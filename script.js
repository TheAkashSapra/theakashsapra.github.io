document.addEventListener('DOMContentLoaded', () => {
    // 1. Seamless Background Video Ping-Pong Switcher
    const vFwd = document.getElementById('v-fwd');
    const vRev = document.getElementById('v-rev');

    if (vFwd && vRev) {
        vFwd.muted = true;
        vRev.muted = true;

        const startForward = () => {
            vFwd.currentTime = 0;
            vFwd.play().then(() => {
                vFwd.style.opacity = '1';
                vRev.style.opacity = '0';
            }).catch(err => console.log('Video autoplay handled:', err));
        };

        startForward();

        vFwd.onended = () => {
            vRev.currentTime = 0;
            vRev.play().then(() => {
                vRev.style.opacity = '1';
                vFwd.style.opacity = '0';
            }).catch(err => console.log('Reverse video play:', err));
        };

        vRev.onended = () => {
            startForward();
        };

        document.addEventListener('click', () => {
            if (vFwd.paused && vRev.paused) startForward();
        }, { once: true });
    }

    // 2. Background Music & 5-Second Fade-In Controller
    const bgAudio = document.getElementById('bg-audio');
    const musicBtn = document.getElementById('music-toggle');

    if (bgAudio && musicBtn) {
        const TARGET_VOLUME = 0.6;
        const FADE_DURATION_MS = 5000; // 5 seconds
        let fadeInterval = null;

        bgAudio.volume = 0;
        bgAudio.loop = true;

        const fadeInAudio = () => {
            if (fadeInterval) clearInterval(fadeInterval);
            bgAudio.volume = 0;
            
            const startTime = Date.now();
            fadeInterval = setInterval(() => {
                const elapsed = Date.now() - startTime;
                if (elapsed >= FADE_DURATION_MS) {
                    bgAudio.volume = TARGET_VOLUME;
                    clearInterval(fadeInterval);
                } else {
                    bgAudio.volume = (elapsed / FADE_DURATION_MS) * TARGET_VOLUME;
                }
            }, 50);
        };

        const playMusicWithFade = () => {
            bgAudio.play().then(() => {
                musicBtn.classList.add('playing');
                fadeInAudio();
            }).catch(err => {
                console.log('Audio autoplay blocked, waiting for user click:', err);
                musicBtn.classList.remove('playing');
            });
        };

        // Try autoplaying on load
        playMusicWithFade();

        // Music Toggle Button Click Handler
        musicBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (bgAudio.paused) {
                playMusicWithFade();
            } else {
                if (fadeInterval) clearInterval(fadeInterval);
                bgAudio.pause();
                musicBtn.classList.remove('playing');
            }
        });

        // Browser Autoplay Fallback: Start audio on first user click if browser blocked autoplay
        const handleInitialClick = () => {
            if (bgAudio.paused) {
                playMusicWithFade();
            }
        };
        document.addEventListener('click', handleInitialClick, { once: true });
    }

    // 3. Navigation Tabs Active State Handler
    const navTabs = document.querySelectorAll('.nav-tab');
    if (navTabs.length > 0) {
        navTabs.forEach(tab => {
            tab.addEventListener('click', function() {
                navTabs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');
            });
        });
    }

    // 4. Pinterest Masonry Image Load & Layout Observer
    const initPinterestMasonry = () => {
        const grid = document.querySelector('.projects-grid');
        if (!grid) return;

        const images = grid.querySelectorAll('.project-thumbnail-img');
        images.forEach(img => {
            if (img.complete) {
                img.style.opacity = '1';
            } else {
                img.style.opacity = '0';
                img.style.transition = 'opacity 0.5s ease, transform 0.4s ease';
                img.addEventListener('load', () => {
                    img.style.opacity = '1';
                });
            }
        });
    };

    initPinterestMasonry();
});

