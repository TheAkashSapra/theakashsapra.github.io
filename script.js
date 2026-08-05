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

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (!bgAudio.paused) {
            bgAudio.pause();
            musicBtn.classList.remove('playing');
        }
    } else {
        // Tab is now visible; resume playback with fade-in if it was paused
        if (bgAudio.paused) {
            playMusicWithFade();
        }
    }
});
    if (document.hidden) {
        if (!bgAudio.paused) {
            bgAudio.pause();
            musicBtn.classList.remove('playing');
        }
    }
});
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

    // 5. Mobile-Only Floating Bottom Navigation Controller
    const mobileNavItems = document.querySelectorAll('.mobile-nav-item');
    const mobileNavIndicator = document.getElementById('mobileNavIndicator');
    const mobileNavContainer = document.querySelector('.mobile-nav-container');

    if (mobileNavItems.length > 0 && mobileNavIndicator && mobileNavContainer) {
        const updateIndicatorPosition = (targetItem) => {
            if (!targetItem) return;
            const containerRect = mobileNavContainer.getBoundingClientRect();
            const itemRect = targetItem.getBoundingClientRect();
            const indicatorWidth = 64; // Indicator pill width matching CSS
            const offsetLeft = (itemRect.left - containerRect.left) + (itemRect.width / 2) - (indicatorWidth / 2);
            mobileNavIndicator.style.transform = `translateX(${offsetLeft}px)`;
        };

        const setActiveNavItem = (targetItem) => {
            mobileNavItems.forEach(item => item.classList.remove('active'));
            targetItem.classList.add('active');
            updateIndicatorPosition(targetItem);
        };

        // Initialize indicator position for active item on load
        const initialActive = document.querySelector('.mobile-nav-item.active') || mobileNavItems[0];
        if (initialActive) {
            setTimeout(() => updateIndicatorPosition(initialActive), 100);
        }

        // Recalculate indicator position on window resize or orientation change
        window.addEventListener('resize', () => {
            const currentActive = document.querySelector('.mobile-nav-item.active');
            if (currentActive) updateIndicatorPosition(currentActive);
        });

        // Click event listener on bottom nav items
        mobileNavItems.forEach(item => {
            item.addEventListener('click', function(e) {
                const href = this.getAttribute('href');
                if (href && href.startsWith('#')) {
                    e.preventDefault();
                    const targetSection = document.querySelector(href);
                    if (targetSection) {
                        setActiveNavItem(this);
                        targetSection.scrollIntoView({ behavior: 'smooth' });
                    }
                }
            });
        });

        // Scroll IntersectionObserver to auto-slide indicator to active section while scrolling
        const sections = document.querySelectorAll('section[id]');
        if (sections.length > 0 && 'IntersectionObserver' in window) {
            const observerOptions = {
                root: null,
                rootMargin: '-20% 0px -50% 0px',
                threshold: 0.1
            };

            const sectionObserver = new IntersectionObserver((entries) => {
                const visible = entries.filter(e => e.isIntersecting);
                if (visible.length === 0) return;
                const best = visible.reduce((prev, curr) => (curr.intersectionRatio > (prev?.intersectionRatio || 0) ? curr : prev), null);
                if (best) {
                    const sectionId = best.target.getAttribute('id');
                    const matchingNavItem = document.querySelector(`.mobile-nav-item[href="#${sectionId}"]`);
                    if (matchingNavItem) {
                        setActiveNavItem(matchingNavItem);
                    }
                }
            }, observerOptions);

            sections.forEach(sec => sectionObserver.observe(sec));
        }
    }

