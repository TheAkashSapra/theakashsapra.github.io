document.addEventListener('DOMContentLoaded', () => {

    // ─────────────────────────────────────────────
    // 1. Seamless Background Video Ping-Pong Switcher
    // ─────────────────────────────────────────────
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

    // ─────────────────────────────────────────────
    // 2. Background Music – Autoplay + Tab Visibility
    // ─────────────────────────────────────────────
    const bgAudio = document.getElementById('bg-audio');
    const musicBtn = document.getElementById('music-toggle');

    if (bgAudio && musicBtn) {
        const TARGET_VOLUME = 0.6;
        const FADE_DURATION_MS = 5000;
        let fadeInterval = null;
        // Track whether the user manually paused (so we don't auto-resume in that case)
        let userPaused = false;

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
                console.log('Audio autoplay blocked, waiting for user interaction:', err);
                musicBtn.classList.remove('playing');
            });
        };

        // Try autoplaying immediately on load
        playMusicWithFade();

        // Music Toggle Button – manual play/pause
        musicBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (bgAudio.paused) {
                userPaused = false;
                playMusicWithFade();
            } else {
                userPaused = true;
                if (fadeInterval) clearInterval(fadeInterval);
                bgAudio.pause();
                musicBtn.classList.remove('playing');
            }
        });

        // Fallback: start on first user interaction if browser blocked autoplay
        document.addEventListener('click', () => {
            if (bgAudio.paused && !userPaused) {
                playMusicWithFade();
            }
        }, { once: true });

        // Pause when user leaves the tab; resume when they return (unless manually paused)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Page is hidden – pause music
                if (!bgAudio.paused) {
                    if (fadeInterval) clearInterval(fadeInterval);
                    bgAudio.pause();
                    musicBtn.classList.remove('playing');
                }
            } else {
                // Page is visible again – resume only if user hadn't manually paused
                if (bgAudio.paused && !userPaused) {
                    playMusicWithFade();
                }
            }
        });
    }

    // ─────────────────────────────────────────────
    // 3. Navigation Tabs Active State Handler
    // ─────────────────────────────────────────────
    const navTabs = document.querySelectorAll('.nav-tab');
    if (navTabs.length > 0) {
        navTabs.forEach(tab => {
            tab.addEventListener('click', function () {
                navTabs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');
            });
        });
    }

    // ─────────────────────────────────────────────
    // 4. Pinterest Masonry Image Load & Layout Observer
    // ─────────────────────────────────────────────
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

    // ─────────────────────────────────────────────
    // 5. Mobile Bottom Navigation Controller
    //    Fixes: indicator not moving, active class stuck on Projects
    // ─────────────────────────────────────────────
    const mobileNavItems = document.querySelectorAll('.mobile-nav-item');
    const mobileNavIndicator = document.getElementById('mobileNavIndicator');
    const mobileNavContainer = document.querySelector('.mobile-nav-container');

    if (mobileNavItems.length > 0 && mobileNavIndicator && mobileNavContainer) {

        const updateIndicatorPosition = (targetItem) => {
            if (!targetItem) return;
            const containerRect = mobileNavContainer.getBoundingClientRect();
            const itemRect = targetItem.getBoundingClientRect();
            const indicatorWidth = 64;
            const offsetLeft = (itemRect.left - containerRect.left) + (itemRect.width / 2) - (indicatorWidth / 2);
            mobileNavIndicator.style.transform = `translateX(${offsetLeft}px)`;
        };

        const setActiveNavItem = (targetItem) => {
            mobileNavItems.forEach(item => item.classList.remove('active'));
            targetItem.classList.add('active');
            updateIndicatorPosition(targetItem);
        };

        // Initialize: position indicator on whichever item has 'active' class
        const initialActive = document.querySelector('.mobile-nav-item.active') || mobileNavItems[0];
        if (initialActive) {
            // Delay slightly so layout is complete before measuring positions
            setTimeout(() => updateIndicatorPosition(initialActive), 150);
        }

        // Recalculate on resize / orientation change
        window.addEventListener('resize', () => {
            const currentActive = document.querySelector('.mobile-nav-item.active');
            if (currentActive) updateIndicatorPosition(currentActive);
        });

        // Click handler for ALL nav items (including external links like Home)
        mobileNavItems.forEach(item => {
            item.addEventListener('click', function (e) {
                const href = this.getAttribute('href');

                if (href && href.startsWith('#')) {
                    // Internal section link – smooth scroll and update indicator
                    e.preventDefault();
                    const targetSection = document.querySelector(href);
                    if (targetSection) {
                        setActiveNavItem(this);
                        targetSection.scrollIntoView({ behavior: 'smooth' });
                    }
                } else {
                    // External link (e.g. Home → index.html) – just update indicator visually
                    setActiveNavItem(this);
                    // Allow default navigation to proceed (no preventDefault)
                }
            });
        });

        // IntersectionObserver: auto-update indicator as user scrolls between sections
        const sections = document.querySelectorAll('section[id]');
        if (sections.length > 0 && 'IntersectionObserver' in window) {
            const observerOptions = {
                root: null,
                rootMargin: '-30% 0px -40% 0px',
                threshold: 0
            };

            const sectionObserver = new IntersectionObserver((entries) => {
                const visible = entries.filter(e => e.isIntersecting);
                if (visible.length === 0) return;

                // Pick the section with the highest intersection ratio
                const best = visible.reduce((prev, curr) =>
                    curr.intersectionRatio > (prev?.intersectionRatio || 0) ? curr : prev, null);

                if (best) {
                    const sectionId = best.target.getAttribute('id');
                    const matchingNavItem = document.querySelector(`.mobile-nav-item[href="#${sectionId}"]`);
                    if (matchingNavItem) {
                        setActiveNavItem(matchingNavItem);
                    }
                    document.querySelectorAll('.desktop-nav-link').forEach(link => {
                        if (link.getAttribute('href') === `#${sectionId}`) {
                            link.classList.add('active');
                        } else {
                            link.classList.remove('active');
                        }
                    });
                }
            }, observerOptions);

            sections.forEach(sec => sectionObserver.observe(sec));
        }
    }

    // Desktop Top Navigation Smooth Scroll Handler
    const desktopNavLinks = document.querySelectorAll('.desktop-nav-link');
    desktopNavLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const targetSection = document.querySelector(href);
                if (targetSection) {
                    targetSection.scrollIntoView({ behavior: 'smooth' });
                    desktopNavLinks.forEach(l => l.classList.remove('active'));
                    this.classList.add('active');
                }
            }
        });
    });

    // ─────────────────────────────────────────────
    // 6. Professional Summary Modal
    // ─────────────────────────────────────────────
    const summaryBtn = document.getElementById('summary-btn');
    const modalOverlay = document.getElementById('modal-overlay');
    const closeModalBtn = document.getElementById('close-modal');

    if (summaryBtn && modalOverlay) {
        const openModal = () => {
            modalOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        };

        const closeModal = () => {
            modalOverlay.classList.remove('active');
            document.body.style.overflow = '';
        };

        summaryBtn.addEventListener('click', openModal);

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', closeModal);
        }

        // Close on overlay backdrop click
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) closeModal();
        });

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
                closeModal();
            }
        });
    }

});

