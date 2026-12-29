document.addEventListener('DOMContentLoaded', () => {

    // ─────────────────────────────────────────────
    // 0. 4-Second Intro Loading Screen Lifecycle
    // ─────────────────────────────────────────────
    const initIntroLoader = () => {
        const loader = document.getElementById('intro-loader');
        if (!loader) return;

        const INTRO_DURATION_MS = 4000;
        const FADE_START_MS = 3300;

        setTimeout(() => {
            loader.classList.add('fade-out');
        }, FADE_START_MS);

        setTimeout(() => {
            loader.style.display = 'none';
        }, INTRO_DURATION_MS);
    };

    initIntroLoader();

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
    // 2. Background Music Controller (Fades, State Persistence, Video & Tab Pause)
    // ─────────────────────────────────────────────
    const bgAudio = document.getElementById('bg-audio');
    const musicBtn = document.getElementById('music-toggle');

    if (bgAudio && musicBtn) {
        const TARGET_VOLUME = 1.0; // 100% volume
        const FADE_IN_DURATION_MS = 5000; // 5s fade in (0 -> 100)
        const FADE_OUT_DURATION_MS = 3000; // 3s fade out (100 -> 0)
        let fadeInterval = null;

        // Detect if this page load is a refresh / reload
        const isReload = (() => {
            try {
                const navEntries = performance.getEntriesByType('navigation');
                if (navEntries && navEntries.length > 0) {
                    return navEntries[0].type === 'reload';
                }
                return performance.navigation && performance.navigation.type === 1;
            } catch (e) {
                return false;
            }
        })();

        // On refresh, reset muted state so music toggles on automatically
        if (isReload) {
            try {
                sessionStorage.removeItem('portfolio_music_user_muted');
                sessionStorage.removeItem('portfolio_music_saved_time');
            } catch (e) {}
        }

        // Retrieve persisted mute state & playback time
        let isUserMuted = false;
        let savedMuteTime = 0;
        try {
            const storedMuted = sessionStorage.getItem('portfolio_music_user_muted');
            if (storedMuted === 'true') {
                isUserMuted = true;
            }
            const storedTime = parseFloat(sessionStorage.getItem('portfolio_music_saved_time'));
            if (!isNaN(storedTime) && storedTime > 0) {
                savedMuteTime = storedTime;
            }
        } catch (e) {}

        let isVideoPlaying = false;
        let isTabHidden = document.hidden || false;

        bgAudio.volume = 0;
        bgAudio.loop = true;

        // Apply saved time if present
        if (savedMuteTime > 0) {
            bgAudio.currentTime = savedMuteTime;
        }

        // Cancel any active volume animation
        const cancelFade = () => {
            if (fadeInterval) {
                clearInterval(fadeInterval);
                fadeInterval = null;
            }
        };

        // Fade in volume: from current volume up to 100% (TARGET_VOLUME) over 5 seconds
        const fadeInAudio = (durationMs = FADE_IN_DURATION_MS) => {
            cancelFade();
            const startVol = bgAudio.volume;
            const startTime = performance.now();

            fadeInterval = setInterval(() => {
                const elapsed = performance.now() - startTime;
                const progress = Math.min(1, elapsed / durationMs);
                bgAudio.volume = Math.min(TARGET_VOLUME, startVol + (TARGET_VOLUME - startVol) * progress);
                if (progress >= 1) {
                    bgAudio.volume = TARGET_VOLUME;
                    cancelFade();
                }
            }, 30);
        };

        // Fade out volume: from current volume down to 0 over 3 seconds, then pause audio and store timestamp
        const fadeOutAudioAndPause = (durationMs = FADE_OUT_DURATION_MS) => {
            cancelFade();
            const startVol = bgAudio.volume;
            const startTime = performance.now();

            if (startVol <= 0.01) {
                bgAudio.volume = 0;
                bgAudio.pause();
                savedMuteTime = bgAudio.currentTime;
                try {
                    sessionStorage.setItem('portfolio_music_saved_time', savedMuteTime.toString());
                } catch (e) {}
                return;
            }

            fadeInterval = setInterval(() => {
                const elapsed = performance.now() - startTime;
                const progress = Math.min(1, elapsed / durationMs);
                bgAudio.volume = Math.max(0, startVol * (1 - progress));
                if (progress >= 1) {
                    bgAudio.volume = 0;
                    cancelFade();
                    bgAudio.pause();
                    savedMuteTime = bgAudio.currentTime;
                    try {
                        sessionStorage.setItem('portfolio_music_saved_time', savedMuteTime.toString());
                    } catch (e) {}
                }
            }, 30);
        };

        // Start playback and fade in
        const playMusic = () => {
            if (isUserMuted || isVideoPlaying || isTabHidden) return;

            if (savedMuteTime > 0 && Math.abs(bgAudio.currentTime - savedMuteTime) > 0.5) {
                bgAudio.currentTime = savedMuteTime;
            }

            bgAudio.play().then(() => {
                musicBtn.classList.add('playing');
                fadeInAudio(FADE_IN_DURATION_MS);
            }).catch(err => {
                console.log('Audio autoplay blocked by browser policy, waiting for interaction:', err);
            });
        };

        // Initial setup on page load
        if (isUserMuted) {
            musicBtn.classList.remove('playing');
        } else {
            musicBtn.classList.add('playing');
            playMusic();
        }

        // Music Toggle Button (Click to mute/un-mute)
        musicBtn.addEventListener('click', (e) => {
            e.stopPropagation();

            if (!isUserMuted && (!bgAudio.paused || fadeInterval !== null)) {
                // User mutes: fade out over 3 seconds and pause, remember muted state and time
                isUserMuted = true;
                try {
                    sessionStorage.setItem('portfolio_music_user_muted', 'true');
                } catch (e) {}
                musicBtn.classList.remove('playing');
                fadeOutAudioAndPause(FADE_OUT_DURATION_MS);
            } else {
                // User un-mutes: start from where it was muted, fade in over 5 seconds (0 -> 100)
                isUserMuted = false;
                try {
                    sessionStorage.setItem('portfolio_music_user_muted', 'false');
                } catch (e) {}
                musicBtn.classList.add('playing');

                if (isVideoPlaying) {
                    return;
                }

                cancelFade();
                if (savedMuteTime > 0) {
                    bgAudio.currentTime = savedMuteTime;
                }
                bgAudio.volume = 0;
                bgAudio.play().then(() => {
                    fadeInAudio(FADE_IN_DURATION_MS);
                }).catch(err => {
                    console.log('Audio play error:', err);
                });
            }
        });

        // Fallback: Start playback on first user interaction if browser blocked autoplay
        const handleFirstInteraction = () => {
            if (!isUserMuted && bgAudio.paused && !isVideoPlaying && !isTabHidden) {
                playMusic();
            }
        };
        ['click', 'keydown', 'touchstart'].forEach(evt => {
            document.addEventListener(evt, handleFirstInteraction, { once: true, passive: true });
        });

        // Save currentTime continuously before unloading / navigating
        const persistState = () => {
            if (!bgAudio.paused) {
                savedMuteTime = bgAudio.currentTime;
            }
            try {
                sessionStorage.setItem('portfolio_music_saved_time', (savedMuteTime || bgAudio.currentTime || 0).toString());
                sessionStorage.setItem('portfolio_music_user_muted', isUserMuted ? 'true' : 'false');
            } catch (e) {}
        };
        window.addEventListener('beforeunload', persistState);
        window.addEventListener('pagehide', persistState);

        // ─────────────────────────────────────────────
        // Tab Visibility & Window Minimize Handler
        // ─────────────────────────────────────────────
        document.addEventListener('visibilitychange', () => {
            isTabHidden = document.hidden;
            if (isTabHidden) {
                // User switched tabs or minimized: pause automatically
                cancelFade();
                if (!bgAudio.paused) {
                    savedMuteTime = bgAudio.currentTime;
                    bgAudio.pause();
                    musicBtn.classList.remove('playing');
                }
            } else {
                // User returned to tab: resume with 5s fade-in if not manually muted
                if (!isUserMuted && !isVideoPlaying) {
                    musicBtn.classList.add('playing');
                    bgAudio.volume = 0;
                    if (savedMuteTime > 0) {
                        bgAudio.currentTime = savedMuteTime;
                    }
                    bgAudio.play().then(() => {
                        fadeInAudio(FADE_IN_DURATION_MS);
                    }).catch(err => console.log('Resume playback error:', err));
                }
            }
        });

        // ─────────────────────────────────────────────
        // Video Detection (Database / Local / YouTube)
        // Whenever a video plays, pause background music automatically
        // ─────────────────────────────────────────────
        const isBackgroundMedia = (el) => {
            if (!el) return true;
            return el === bgAudio ||
                el.id === 'v-fwd' ||
                el.id === 'v-rev' ||
                el.classList?.contains('bg-video') ||
                el.classList?.contains('main-left-video');
        };

        const onVideoStarted = () => {
            isVideoPlaying = true;
            cancelFade();
            if (!bgAudio.paused) {
                savedMuteTime = bgAudio.currentTime;
                bgAudio.pause();
                musicBtn.classList.remove('playing');
            }
        };

        const onVideoEndedOrPaused = () => {
            // Check if any other non-background HTML5 video is still playing
            const allVideos = document.querySelectorAll('video');
            let anotherPlaying = false;
            allVideos.forEach(v => {
                if (!isBackgroundMedia(v) && !v.paused && !v.ended) {
                    anotherPlaying = true;
                }
            });

            if (!anotherPlaying) {
                isVideoPlaying = false;
                // Resume background music if user hasn't muted and tab is visible
                if (!isUserMuted && !isTabHidden) {
                    musicBtn.classList.add('playing');
                    bgAudio.volume = 0;
                    if (savedMuteTime > 0) {
                        bgAudio.currentTime = savedMuteTime;
                    }
                    bgAudio.play().then(() => {
                        fadeInAudio(FADE_IN_DURATION_MS);
                    }).catch(err => console.log('Resume audio after video error:', err));
                }
            }
        };

        // Listen for all HTML5 video/audio events on the page
        document.addEventListener('play', (e) => {
            if (e.target && !isBackgroundMedia(e.target) && (e.target.tagName === 'VIDEO' || e.target.tagName === 'AUDIO')) {
                onVideoStarted();
            }
        }, true);

        document.addEventListener('pause', (e) => {
            if (e.target && !isBackgroundMedia(e.target) && (e.target.tagName === 'VIDEO' || e.target.tagName === 'AUDIO')) {
                onVideoEndedOrPaused();
            }
        }, true);

        document.addEventListener('ended', (e) => {
            if (e.target && !isBackgroundMedia(e.target) && (e.target.tagName === 'VIDEO' || e.target.tagName === 'AUDIO')) {
                onVideoEndedOrPaused();
            }
        }, true);

        // YouTube IFrame API PostMessage Detection
        const enableYouTubeApiOnIframe = (iframe) => {
            try {
                let src = iframe.getAttribute('src');
                if (src && (src.includes('youtube.com') || src.includes('youtu.be'))) {
                    if (!src.includes('enablejsapi=1')) {
                        const separator = src.includes('?') ? '&' : '?';
                        iframe.src = src + separator + 'enablejsapi=1';
                    }
                    iframe.contentWindow?.postMessage('{"event":"listening"}', '*');
                }
            } catch (e) {}
        };

        // Prepare existing iframes
        document.querySelectorAll('iframe').forEach(enableYouTubeApiOnIframe);

        // Observer for dynamically added video or YouTube iframes (e.g. modals, database cards)
        const mediaMutationObserver = new MutationObserver((mutations) => {
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1) {
                        if (node.tagName === 'IFRAME') {
                            enableYouTubeApiOnIframe(node);
                        } else if (node.querySelectorAll) {
                            node.querySelectorAll('iframe').forEach(enableYouTubeApiOnIframe);
                        }
                    }
                });
            });
        });
        mediaMutationObserver.observe(document.body, { childList: true, subtree: true });

        // Listen for YouTube postMessage events
        window.addEventListener('message', (event) => {
            try {
                let data = event.data;
                if (typeof data === 'string') {
                    if (data.includes('onStateChange') || data.includes('info')) {
                        data = JSON.parse(data);
                    }
                }
                if (data && data.event === 'onStateChange') {
                    // 1 = YT.PlayerState.PLAYING, 3 = YT.PlayerState.BUFFERING
                    if (data.info === 1 || data.info === 3) {
                        onVideoStarted();
                    }
                    // 0 = YT.PlayerState.ENDED, 2 = YT.PlayerState.PAUSED
                    else if (data.info === 0 || data.info === 2) {
                        onVideoEndedOrPaused();
                    }
                }
            } catch (e) {}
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

    // ─────────────────────────────────────────────
    // ─────────────────────────────────────────────
    // 7. React Bits ProfileCard 3D Tilt Engine
    // ─────────────────────────────────────────────
    const initProfileCardTilt = () => {
        const wrap = document.getElementById('profile-card-wrapper');
        const shell = document.getElementById('profile-card-shell');
        if (!wrap || !shell) return;

        const ANIMATION_CONFIG = {
            INITIAL_DURATION: 1200,
            INITIAL_X_OFFSET: 70,
            INITIAL_Y_OFFSET: 60,
            ENTER_TRANSITION_MS: 180
        };

        const clamp = (v, min = 0, max = 100) => Math.min(Math.max(v, min), max);
        const round = (v, precision = 3) => parseFloat(v.toFixed(precision));
        const adjust = (v, fMin, fMax, tMin, tMax) => round(tMin + ((tMax - tMin) * (v - fMin)) / (fMax - fMin));

        let rafId = null;
        let running = false;
        let lastTs = 0;

        let currentX = 0;
        let currentY = 0;
        let targetX = 0;
        let targetY = 0;

        const DEFAULT_TAU = 0.14;
        const INITIAL_TAU = 0.6;
        let initialUntil = 0;

        let isHovered = false;

        const isVerticalOrMobile = () => {
            return window.innerWidth <= 768 ||
                window.matchMedia('(max-width: 768px), (orientation: portrait) and (max-width: 1024px)').matches ||
                (window.innerHeight > window.innerWidth && window.innerWidth <= 1024);
        };

        const resetToCenter = () => {
            wrap.style.setProperty('--pointer-x', '50%');
            wrap.style.setProperty('--pointer-y', '50%');
            wrap.style.setProperty('--background-x', '50%');
            wrap.style.setProperty('--background-y', '50%');
            wrap.style.setProperty('--pointer-from-center', '0');
            wrap.style.setProperty('--pointer-from-top', '0.5');
            wrap.style.setProperty('--pointer-from-left', '0.5');
            wrap.style.setProperty('--rotate-x', '0deg');
            wrap.style.setProperty('--rotate-y', '0deg');
        };

        const setVarsFromXY = (x, y) => {
            const width = shell.clientWidth || 1;
            const height = shell.clientHeight || 1;

            const percentX = clamp((100 / width) * x);
            const percentY = clamp((100 / height) * y);

            const centerX = percentX - 50;
            const centerY = percentY - 50;

            const properties = {
                '--pointer-x': `${percentX}%`,
                '--pointer-y': `${percentY}%`,
                '--background-x': `${adjust(percentX, 0, 100, 35, 65)}%`,
                '--background-y': `${adjust(percentY, 0, 100, 35, 65)}%`,
                '--pointer-from-center': `${clamp(Math.hypot(percentY - 50, percentX - 50) / 50, 0, 1)}`,
                '--pointer-from-top': `${percentY / 100}`,
                '--pointer-from-left': `${percentX / 100}`,
                '--rotate-x': `${round(-(centerX / 5.5))}deg`,
                '--rotate-y': `${round(centerY / 4.5)}deg`
            };

            for (const [k, v] of Object.entries(properties)) {
                wrap.style.setProperty(k, v);
            }
        };

        const step = (ts) => {
            if (!running || isVerticalOrMobile()) {
                running = false;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
                return;
            }
            if (lastTs === 0) lastTs = ts;
            const dt = (ts - lastTs) / 1000;
            lastTs = ts;

            const tau = ts < initialUntil ? INITIAL_TAU : DEFAULT_TAU;
            const k = 1 - Math.exp(-dt / tau);

            currentX += (targetX - currentX) * k;
            currentY += (targetY - currentY) * k;

            setVarsFromXY(currentX, currentY);

            const stillFar = Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05;

            if (stillFar || isHovered) {
                rafId = requestAnimationFrame(step);
            } else {
                running = false;
                lastTs = 0;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
            }
        };

        const start = () => {
            if (isVerticalOrMobile()) return;
            if (running) return;
            running = true;
            lastTs = 0;
            rafId = requestAnimationFrame(step);
        };

        const setImmediate = (x, y) => {
            if (isVerticalOrMobile()) return;
            currentX = x;
            currentY = y;
            setVarsFromXY(currentX, currentY);
        };

        const setTarget = (x, y) => {
            if (isVerticalOrMobile()) return;
            targetX = x;
            targetY = y;
            start();
        };

        const toCenter = () => {
            setTarget(shell.clientWidth / 2, shell.clientHeight / 2);
        };

        const beginInitial = (durationMs) => {
            if (isVerticalOrMobile()) return;
            initialUntil = performance.now() + durationMs;
            start();
        };

        const getOffsets = (evt, el) => {
            const rect = el.getBoundingClientRect();
            return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
        };

        let enterTimer = null;
        let leaveRaf = null;

        // Desktop Pointer Listeners (ignored on mobile/vertical screens)
        shell.addEventListener('pointerenter', (event) => {
            if (isVerticalOrMobile() || event.pointerType === 'touch') return;
            isHovered = true;
            shell.classList.add('active');
            wrap.classList.add('active');
            shell.classList.add('entering');
            if (enterTimer) clearTimeout(enterTimer);
            enterTimer = setTimeout(() => {
                shell.classList.remove('entering');
            }, ANIMATION_CONFIG.ENTER_TRANSITION_MS);

            const { x, y } = getOffsets(event, shell);
            setTarget(x, y);
        });

        shell.addEventListener('pointermove', (event) => {
            if (isVerticalOrMobile() || event.pointerType === 'touch') return;
            const { x, y } = getOffsets(event, shell);
            setTarget(x, y);
        });

        shell.addEventListener('pointerleave', (event) => {
            if (isVerticalOrMobile() || event.pointerType === 'touch') return;
            isHovered = false;
            toCenter();
            const checkSettle = () => {
                const settled = Math.hypot(targetX - currentX, targetY - currentY) < 0.6;
                if (settled) {
                    shell.classList.remove('active');
                    wrap.classList.remove('active');
                    leaveRaf = null;
                } else {
                    leaveRaf = requestAnimationFrame(checkSettle);
                }
            };
            if (leaveRaf) cancelAnimationFrame(leaveRaf);
            leaveRaf = requestAnimationFrame(checkSettle);
        });

        // Handle viewport resize / orientation change seamlessly
        window.addEventListener('resize', () => {
            if (isVerticalOrMobile()) {
                if (rafId) cancelAnimationFrame(rafId);
                running = false;
                shell.classList.remove('active', 'entering');
                wrap.classList.remove('active');
                resetToCenter();
            }
        });

        // Initial setup
        if (isVerticalOrMobile()) {
            resetToCenter();
        } else {
            const initialX = (shell.clientWidth || 360) - ANIMATION_CONFIG.INITIAL_X_OFFSET;
            const initialY = ANIMATION_CONFIG.INITIAL_Y_OFFSET;
            setImmediate(initialX, initialY);
            toCenter();
            beginInitial(ANIMATION_CONFIG.INITIAL_DURATION);
            start();
        }
    };

    initProfileCardTilt();

    // ─────────────────────────────────────────────
    // 8. Developer/AI Particle System Engine (Exact Reference Match)
    // ─────────────────────────────────────────────
    const initDeveloperAIParticleSystem = () => {
        const canvas = document.getElementById('pc-particle-canvas');
        const card = document.querySelector('.pc-card');
        if (!canvas || !card) return;

        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;

        let width = 0;
        let height = 0;
        let dpr = 1;
        let isMobile = false;

        let symbolParticles = [];
        let portraitParticles = [];

        // Interactive physics state
        let mouseX = -9999;
        let mouseY = -9999;
        let targetMouseX = -9999;
        let targetMouseY = -9999;
        let mouseActive = false;

        // Gravity / Mobile device motion vector
        let gravityX = 0;
        let gravityY = 0;
        let targetGravityX = 0;
        let targetGravityY = 0;

        const checkMobile = () => {
            return window.innerWidth <= 768 ||
                window.matchMedia('(max-width: 768px), (orientation: portrait) and (max-width: 1024px)').matches ||
                (window.innerHeight > window.innerWidth && window.innerWidth <= 1024);
        };

        const resizeCanvas = () => {
            const rect = card.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;
            width = rect.width;
            height = rect.height;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            isMobile = checkMobile();
        };

        // Color palettes per symbol region to match reference image
        const REGION_PALETTES = {
            topLeft: [
                { r: 232, g: 121, b: 249 }, // Magenta #e879f9
                { r: 168, g: 85, b: 247 },  // Violet #a855f7
                { r: 6, g: 182, b: 212 },    // Cyan #06b6d4
                { r: 255, g: 255, b: 255 },  // White #ffffff
                { r: 59, g: 7, b: 100 }      // Dark Purple
            ],
            topRight: [
                { r: 56, g: 189, b: 248 },  // Sky Blue #38bdf8
                { r: 0, g: 240, b: 255 },    // Neon Cyan #00f0ff
                { r: 20, g: 184, b: 166 },  // Teal #14b8a6
                { r: 255, g: 255, b: 255 },  // White #ffffff
                { r: 37, g: 99, b: 235 }     // Blue #2563eb
            ],
            centerFace: [
                { r: 255, g: 255, b: 255 },  // Bright White #ffffff
                { r: 34, g: 211, b: 238 },   // Cyan #22d3ee
                { r: 16, g: 185, b: 129 },   // Sea Green #10b981
                { r: 255, g: 255, b: 255 },  // Extra White for glow
                { r: 147, g: 197, b: 253 }   // Soft Blue #93c5fd
            ],
            bottomLeft: [
                { r: 16, g: 185, b: 129 },   // Sea Green #10b981
                { r: 5, g: 150, b: 105 },    // Emerald #059669
                { r: 6, g: 182, b: 212 },    // Cyan #06b6d4
                { r: 255, g: 255, b: 255 },  // White #ffffff
                { r: 45, g: 212, b: 191 }   // Teal #2dd4bf
            ],
            bottomRight: [
                { r: 37, g: 99, b: 235 },    // Vivid Blue #2563eb
                { r: 56, g: 189, b: 248 },   // Sky Blue #38bdf8
                { r: 139, g: 92, b: 246 },   // Purple #8b5cf6
                { r: 255, g: 255, b: 255 },  // White #ffffff
                { r: 59, g: 7, b: 100 }      // Dark Purple #3b0764
            ],
            topHead: [
                { r: 16, g: 185, b: 129 },   // Sea Green #10b981
                { r: 6, g: 182, b: 212 },    // Cyan #06b6d4
                { r: 255, g: 255, b: 255 }   // White #ffffff
            ]
        };

        // Generate the exact bold, unmistakably defined developer brackets and slashes
        const buildSymbolParticles = () => {
            const offCanvas = document.createElement('canvas');
            const offCtx = offCanvas.getContext('2d');
            const offW = 360;
            const offH = 520;
            offCanvas.width = offW;
            offCanvas.height = offH;

            const symbols = [
                {
                    name: 'topLeft',
                    // Defined </ tag
                    draw: (c) => {
                        c.save();
                        c.translate(offW * 0.19, offH * 0.20);
                        c.lineWidth = 10;
                        c.lineCap = 'round';
                        c.lineJoin = 'miter';
                        c.miterLimit = 4;
                        c.strokeStyle = '#ffffff';
                        
                        // Bracket <
                        c.beginPath();
                        c.moveTo(-2, -24);
                        c.lineTo(-24, 0);
                        c.lineTo(-2, 24);
                        c.stroke();

                        // Slash /
                        c.beginPath();
                        c.moveTo(22, -24);
                        c.lineTo(8, 24);
                        c.stroke();
                        c.restore();
                    }
                },
                {
                    name: 'topRight',
                    // Defined /> tag
                    draw: (c) => {
                        c.save();
                        c.translate(offW * 0.81, offH * 0.20);
                        c.lineWidth = 10;
                        c.lineCap = 'round';
                        c.lineJoin = 'miter';
                        c.miterLimit = 4;
                        c.strokeStyle = '#ffffff';

                        // Slash /
                        c.beginPath();
                        c.moveTo(-8, -24);
                        c.lineTo(-22, 24);
                        c.stroke();

                        // Bracket >
                        c.beginPath();
                        c.moveTo(2, -24);
                        c.lineTo(24, 0);
                        c.lineTo(2, 24);
                        c.stroke();
                        c.restore();
                    }
                },
                {
                    name: 'centerFace',
                    // Highly defined, clean < / > spanning across lower face/chin
                    draw: (c) => {
                        c.save();
                        c.translate(offW * 0.50, offH * 0.49);
                        c.lineWidth = 10;
                        c.lineCap = 'round';
                        c.lineJoin = 'miter';
                        c.miterLimit = 4;
                        c.strokeStyle = '#ffffff';

                        // Left Bracket <
                        c.beginPath();
                        c.moveTo(-24, -22);
                        c.lineTo(-44, 0);
                        c.lineTo(-24, 22);
                        c.stroke();

                        // Center Slash /
                        c.beginPath();
                        c.moveTo(8, -25);
                        c.lineTo(-8, 25);
                        c.stroke();

                        // Right Bracket >
                        c.beginPath();
                        c.moveTo(24, -22);
                        c.lineTo(44, 0);
                        c.lineTo(24, 22);
                        c.stroke();
                        c.restore();
                    }
                },
                {
                    name: 'bottomLeft',
                    // Defined Square / Angle Bracket on Left Shoulder
                    draw: (c) => {
                        c.save();
                        c.translate(offW * 0.18, offH * 0.81);
                        c.lineWidth = 11;
                        c.lineCap = 'round';
                        c.lineJoin = 'miter';
                        c.strokeStyle = '#ffffff';

                        // Square Bracket [
                        c.beginPath();
                        c.moveTo(18, -32);
                        c.lineTo(-20, -32);
                        c.lineTo(-20, 32);
                        c.lineTo(18, 32);
                        c.stroke();

                        // Inner Slash /
                        c.beginPath();
                        c.moveTo(16, -14);
                        c.lineTo(4, 14);
                        c.stroke();
                        c.restore();
                    }
                },
                {
                    name: 'bottomRight',
                    // Defined Square / Angle Bracket on Right Shoulder
                    draw: (c) => {
                        c.save();
                        c.translate(offW * 0.82, offH * 0.81);
                        c.lineWidth = 11;
                        c.lineCap = 'round';
                        c.lineJoin = 'miter';
                        c.strokeStyle = '#ffffff';

                        // Square Bracket ]
                        c.beginPath();
                        c.moveTo(-18, -32);
                        c.lineTo(20, -32);
                        c.lineTo(20, 32);
                        c.lineTo(-18, 32);
                        c.stroke();

                        // Inner Slash /
                        c.beginPath();
                        c.moveTo(-4, -14);
                        c.lineTo(-16, 14);
                        c.stroke();
                        c.restore();
                    }
                },
                {
                    name: 'topHead',
                    draw: (c) => {
                        c.save();
                        c.translate(offW * 0.50, offH * 0.04);
                        c.lineWidth = 8;
                        c.lineCap = 'round';
                        c.strokeStyle = '#ffffff';
                        c.beginPath();
                        c.moveTo(-20, 0);
                        c.lineTo(-5, 0);
                        c.stroke();
                        c.beginPath();
                        c.moveTo(5, 0);
                        c.lineTo(20, 0);
                        c.stroke();
                        c.restore();
                    }
                }
            ];

            symbolParticles = [];

            symbols.forEach(sym => {
                offCtx.clearRect(0, 0, offW, offH);
                sym.draw(offCtx);

                const imgData = offCtx.getImageData(0, 0, offW, offH).data;
                const palette = REGION_PALETTES[sym.name] || REGION_PALETTES.centerFace;
                const step = 1.8;

                for (let y = 0; y < offH; y += step) {
                    for (let x = 0; x < offW; x += step) {
                        const idx = (Math.floor(y) * offW + Math.floor(x)) * 4;
                        const alpha = imgData[idx + 3];

                        if (alpha > 60) {
                            const normX = x / offW;
                            const normY = y / offH;
                            const col = palette[Math.floor(Math.random() * palette.length)];

                            symbolParticles.push({
                                normX: normX,
                                normY: normY,
                                x: normX * width,
                                y: normY * height,
                                vx: 0,
                                vy: 0,
                                size: 1.1 + Math.random() * 1.2,
                                baseAlpha: 0.8 + Math.random() * 0.2,
                                color: col,
                                twinkleSpeed: 0.03 + Math.random() * 0.05,
                                twinklePhase: Math.random() * Math.PI * 2,
                                seedX: Math.random() * 1000,
                                seedY: Math.random() * 1000,
                                region: sym.name
                            });
                        }
                    }
                }
            });
        };

        // Sample Portrait Image pixels for ambient background particles
        const samplePortrait = () => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = 'profile.png';

            const onImgReady = () => {
                const sampleW = 120;
                const sampleH = 170;
                const off = document.createElement('canvas');
                off.width = sampleW;
                off.height = sampleH;
                const octx = off.getContext('2d');
                octx.drawImage(img, 0, 0, sampleW, sampleH);

                let imgData;
                try {
                    imgData = octx.getImageData(0, 0, sampleW, sampleH).data;
                } catch (e) {
                    portraitParticles = [];
                    return;
                }

                portraitParticles = [];
                for (let y = 0; y < sampleH; y += 3) {
                    for (let x = 0; x < sampleW; x += 3) {
                        const idx = (y * sampleW + x) * 4;
                        const r = imgData[idx];
                        const g = imgData[idx + 1];
                        const b = imgData[idx + 2];
                        const a = imgData[idx + 3];

                        if (a > 40) {
                            const brightness = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
                            if (Math.random() < 0.25 * (brightness > 0.2 ? 1 : 0.3)) {
                                const normX = x / sampleW;
                                const normY = y / sampleH;
                                portraitParticles.push({
                                    normX: normX,
                                    normY: normY,
                                    x: normX * width,
                                    y: normY * height,
                                    vx: 0,
                                    vy: 0,
                                    size: 0.9 + Math.random() * 1.0,
                                    baseAlpha: 0.25 + brightness * 0.35,
                                    color: { r: 56, g: 189, b: 248 },
                                    twinkleSpeed: 0.02 + Math.random() * 0.03,
                                    twinklePhase: Math.random() * Math.PI * 2,
                                    seedX: Math.random() * 500,
                                    seedY: Math.random() * 500
                                });
                            }
                        }
                    }
                }
            };

            img.onload = onImgReady;
            if (img.complete) onImgReady();
        };

        // Continuous Vivid Color Wave Interpolator: Sea Green -> Blue -> White -> Dark Purple -> Sea Green
        const VIVID_SPECTRUM = [
            { r: 16, g: 185, b: 129 },    // Sea Green #10b981
            { r: 14, g: 165, b: 233 },    // Sky/Electric Blue #0ea5e9
            { r: 37, g: 99, b: 235 },     // Vivid Blue #2563eb
            { r: 255, g: 255, b: 255 },   // Starlight White #ffffff
            { r: 168, g: 85, b: 247 },    // Violet #a855f7
            { r: 59, g: 7, b: 100 },      // Dark Purple #3b0764
            { r: 16, g: 185, b: 129 }     // Loop back to Sea Green #10b981
        ];

        const getVividColor = (phase) => {
            const p = ((phase % 1) + 1) % 1;
            const numSegments = VIVID_SPECTRUM.length - 1;
            const segment = p * numSegments;
            const idx = Math.floor(segment);
            const frac = segment - idx;
            const c1 = VIVID_SPECTRUM[idx];
            const c2 = VIVID_SPECTRUM[Math.min(idx + 1, VIVID_SPECTRUM.length - 1)];

            return {
                r: Math.round(c1.r + (c2.r - c1.r) * frac),
                g: Math.round(c1.g + (c2.g - c1.g) * frac),
                b: Math.round(c1.b + (c2.b - c1.b) * frac)
            };
        };

        // Desktop mouse tracking & proximity repulsion
        card.addEventListener('pointerenter', (e) => {
            if (e.pointerType === 'touch' || isMobile) return;
            mouseActive = true;
            const rect = card.getBoundingClientRect();
            targetMouseX = e.clientX - rect.left;
            targetMouseY = e.clientY - rect.top;
        });

        card.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch' || isMobile) return;
            mouseActive = true;
            const rect = card.getBoundingClientRect();
            targetMouseX = e.clientX - rect.left;
            targetMouseY = e.clientY - rect.top;
        });

        card.addEventListener('pointerleave', () => {
            mouseActive = false;
            targetMouseX = -9999;
            targetMouseY = -9999;
        });

        // Mobile Device Orientation / Gravity Handling
        window.addEventListener('deviceorientation', (e) => {
            if (!isMobile) return;
            if (e.gamma !== null && e.beta !== null) {
                targetGravityX = (e.gamma / 45) * 1.5;
                targetGravityY = ((e.beta - 45) / 45) * 1.5;
            }
        });

        // Main Animation Loop with Continuous Gentle Color Flow
        let lastTime = 0;
        let isVisible = true;
        let animationFrameId = null;

        const animate = (time) => {
            if (!isVisible) {
                animationFrameId = requestAnimationFrame(animate);
                return;
            }

            if (lastTime === 0) lastTime = time;
            const dt = Math.min((time - lastTime) / 1000, 0.1);
            lastTime = time;

            if (mouseActive) {
                mouseX += (targetMouseX - mouseX) * 0.2;
                mouseY += (targetMouseY - mouseY) * 0.2;
            } else {
                mouseX += (-9999 - mouseX) * 0.1;
                mouseY += (-9999 - mouseY) * 0.1;
            }

            gravityX += (targetGravityX - gravityX) * 0.08;
            gravityY += (targetGravityY - gravityY) * 0.08;

            ctx.clearRect(0, 0, width, height);

            const timeSec = time * 0.001;
            const repulsionRadius = isMobile ? 50 : 75;
            const repulsionRadiusSq = repulsionRadius * repulsionRadius;

            // Gentle continuous color flow speed (approx 12s full gentle cycle)
            const colorSpeed = isMobile ? 0.075 : 0.05;

            // Render Ambient Portrait Particles
            const portLen = portraitParticles.length;
            for (let i = 0; i < portLen; i++) {
                const p = portraitParticles[i];
                const homeX = p.normX * width;
                const homeY = p.normY * height;

                const wobbleX = Math.sin(timeSec * 1.2 + p.seedX) * 1.0;
                const wobbleY = Math.cos(timeSec * 1.0 + p.seedY) * 1.0;

                let targetX = homeX + wobbleX;
                let targetY = homeY + wobbleY;

                if (isMobile) {
                    const waveX = Math.sin(timeSec * 0.8 + p.normY * 3 + p.seedX) * 2.5;
                    const waveY = Math.cos(timeSec * 0.6 + p.normX * 3 + p.seedY) * 2.5;
                    targetX += gravityX * 10 + waveX;
                    targetY += gravityY * 10 + waveY;
                }

                p.vx += (targetX - p.x) * 0.08;
                p.vy += (targetY - p.y) * 0.08;
                p.vx *= 0.8;
                p.vy *= 0.8;
                p.x += p.vx;
                p.y += p.vy;

                const twinkle = Math.sin(timeSec * 3 * p.twinkleSpeed * 50 + p.twinklePhase);
                const alpha = Math.max(0.1, Math.min(0.8, p.baseAlpha + twinkle * 0.25));

                // Dynamic flowing color on mobile/bottom half
                const phase = (timeSec * colorSpeed + p.normY * 1.2 + p.normX * 0.5) % 1.0;
                const dynColor = getVividColor(phase);

                ctx.fillStyle = `rgba(${dynColor.r}, ${dynColor.g}, ${dynColor.b}, ${alpha.toFixed(3)})`;
                ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
            }

            // Render Dense Speckled Developer Symbol Brackets
            const symLen = symbolParticles.length;
            for (let i = 0; i < symLen; i++) {
                const p = symbolParticles[i];
                const homeX = p.normX * width;
                const homeY = p.normY * height;

                // High-frequency micro-jitter + slow organic wave
                const jitterX = Math.sin(timeSec * 3.5 + p.seedX) * 0.8 + (Math.random() - 0.5) * 0.5;
                const jitterY = Math.cos(timeSec * 3.0 + p.seedY) * 0.8 + (Math.random() - 0.5) * 0.5;

                let targetX = homeX + jitterX;
                let targetY = homeY + jitterY;

                if (isMobile) {
                    // Gentle continuous floating motion across the bottom half
                    const floatWaveX = Math.sin(timeSec * 0.9 + p.normY * 3.5) * 3.5;
                    const floatWaveY = Math.cos(timeSec * 0.7 + p.normX * 3.5) * 3.0;
                    targetX += gravityX * 12 + floatWaveX;
                    targetY += gravityY * 12 + floatWaveY;
                }

                // Mouse proximity repulsion (Desktop)
                if (mouseActive) {
                    const dx = p.x - mouseX;
                    const dy = p.y - mouseY;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < repulsionRadiusSq && distSq > 0.1) {
                        const dist = Math.sqrt(distSq);
                        const force = (1 - dist / repulsionRadius) * 24;
                        targetX += (dx / dist) * force;
                        targetY += (dy / dist) * force;
                    }
                }

                p.vx += (targetX - p.x) * 0.1;
                p.vy += (targetY - p.y) * 0.1;
                p.vx *= 0.76;
                p.vy *= 0.76;

                p.x += p.vx;
                p.y += p.vy;

                // Sparkling twinkle
                const twinkle = Math.sin(timeSec * 4 * p.twinkleSpeed * 50 + p.twinklePhase);
                const alpha = Math.max(0.35, Math.min(1.0, p.baseAlpha + twinkle * 0.4));

                // Dynamic chromatic color flow: Sea Green -> Blue -> White -> Dark Purple
                const symbolPhase = (timeSec * colorSpeed + p.normY * 1.5 + p.normX * 0.7 + (p.seedX % 100) * 0.002) % 1.0;
                const dynColor = isMobile ? getVividColor(symbolPhase) : (Math.random() < 0.35 ? getVividColor(symbolPhase) : p.color);

                ctx.fillStyle = `rgba(${dynColor.r}, ${dynColor.g}, ${dynColor.b}, ${alpha.toFixed(3)})`;
                ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
            }

            animationFrameId = requestAnimationFrame(animate);
        };

        document.addEventListener('visibilitychange', () => {
            isVisible = !document.hidden;
        });

        window.addEventListener('resize', () => {
            resizeCanvas();
            symbolParticles.forEach(p => {
                p.x = p.normX * width;
                p.y = p.normY * height;
            });
            portraitParticles.forEach(p => {
                p.x = p.normX * width;
                p.y = p.normY * height;
            });
        });

        resizeCanvas();
        buildSymbolParticles();
        samplePortrait();
        animationFrameId = requestAnimationFrame(animate);
    };

    initDeveloperAIParticleSystem();

    // ─────────────────────────────────────────────
    // 4. Global Liquid Glass Optical Refraction
    // ─────────────────────────────────────────────
    const initLiquidGlass = () => {
        if (!document.getElementById('liquid-glass-lens')) {
            const svgMarkup = `
                <svg width="0" height="0" style="position: absolute; pointer-events: none;" aria-hidden="true">
                    <defs>
                        <filter id="liquid-glass-lens" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
                            <feImage id="liquid-glass-map" x="0" y="0" width="100%" height="100%" result="dispMap" preserveAspectRatio="none" />
                            <feDisplacementMap in="SourceGraphic" in2="dispMap" scale="30" xChannelSelector="R" yChannelSelector="G" result="refracted" />
                            <feColorMatrix in="refracted" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="redCh" />
                            <feOffset in="redCh" dx="1.6" dy="0.4" result="redShift" />
                            <feColorMatrix in="refracted" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="greenCh" />
                            <feColorMatrix in="refracted" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blueCh" />
                            <feOffset in="blueCh" dx="-1.6" dy="-0.4" result="blueShift" />
                            <feBlend in="redShift" in2="greenCh" mode="screen" result="rg" />
                            <feBlend in="rg" in2="blueShift" mode="screen" />
                        </filter>
                    </defs>
                </svg>
            `;
            document.body.insertAdjacentHTML('afterbegin', svgMarkup);
        }

        const mapEl = document.getElementById('liquid-glass-map');
        if (mapEl && !mapEl.getAttribute('href')) {
            const size = 96;
            const c = document.createElement('canvas');
            c.width = size;
            c.height = size;
            const ctx = c.getContext('2d');
            const img = ctx.createImageData(size, size);
            const half = size / 2;

            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const nx = (x - half) / half;
                    const ny = (y - half) / half;
                    const dist = Math.hypot(nx, ny);
                    const idx = (y * size + x) * 4;

                    if (dist <= 1 && dist > 0.001) {
                        // True convex magnifying lens: linear magnification across interior + spherical edge bend
                        const mag = 0.55 * dist + 0.45 * Math.pow(dist, 2.4);
                        const rx = (nx / dist) * mag;
                        const ry = (ny / dist) * mag;
                        img.data[idx] = Math.round(128 - rx * 127);
                        img.data[idx + 1] = Math.round(128 - ry * 127);
                        img.data[idx + 2] = 128;
                        img.data[idx + 3] = 255;
                    } else {
                        img.data[idx] = 128;
                        img.data[idx + 1] = 128;
                        img.data[idx + 2] = 128;
                        img.data[idx + 3] = 255;
                    }
                }
            }
            ctx.putImageData(img, 0, 0);
            const dataUrl = c.toDataURL('image/png');
            mapEl.setAttribute('href', dataUrl);
            mapEl.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', dataUrl);
        }

        const targets = document.querySelectorAll('.music-btn, .nav-back-btn, .folder-card, .home-bottom-bar, .pc-bottom-hub');
        targets.forEach((el) => {
            el.addEventListener('pointermove', (e) => {
                const rect = el.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const px = Math.max(0, Math.min(100, (x / rect.width) * 100));
                const py = Math.max(0, Math.min(100, (y / rect.height) * 100));
                const cx = rect.width / 2;
                const cy = rect.height / 2;
                const dx = ((x - cx) / cx) * 4;
                const dy = ((y - cy) / cy) * 4;
                const angle = Math.atan2(y - cy, x - cx) * (180 / Math.PI);

                el.style.setProperty('--mx', `${px.toFixed(1)}%`);
                el.style.setProperty('--my', `${py.toFixed(1)}%`);
                el.style.setProperty('--mdx', `${dx.toFixed(2)}px`);
                el.style.setProperty('--mdy', `${dy.toFixed(2)}px`);
                el.style.setProperty('--mangle', `${angle.toFixed(1)}deg`);
            });

            el.addEventListener('pointerleave', () => {
                el.style.setProperty('--mx', '32%');
                el.style.setProperty('--my', '28%');
                el.style.setProperty('--mdx', '0px');
                el.style.setProperty('--mdy', '0px');
            });
        });
    };

    initLiquidGlass();

});

