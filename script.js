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
            DEVICE_BETA_OFFSET: 20,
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
        let isTouching = false;
        let autoAngle = 0;

        const isVerticalOrTouchScreen = () => {
            return window.innerWidth <= 768 || window.matchMedia('(pointer: coarse)').matches || (window.innerHeight > window.innerWidth);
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
            if (!running) return;
            if (lastTs === 0) lastTs = ts;
            const dt = (ts - lastTs) / 1000;
            lastTs = ts;

            // Automatic slow ambient motion on vertical/mobile screens when not touched/hovered
            const onVertical = isVerticalOrTouchScreen();
            if (onVertical && !isHovered && !isTouching) {
                autoAngle += dt * 0.7; // slow, organic, continuous sweep
                const w = shell.clientWidth || 340;
                const h = shell.clientHeight || 500;
                const radX = w * 0.26;
                const radY = h * 0.2;
                targetX = (w / 2) + Math.sin(autoAngle) * radX;
                targetY = (h / 2) + Math.cos(autoAngle * 0.8) * radY;
            }

            const tau = ts < initialUntil ? INITIAL_TAU : DEFAULT_TAU;
            const k = 1 - Math.exp(-dt / tau);

            currentX += (targetX - currentX) * k;
            currentY += (targetY - currentY) * k;

            setVarsFromXY(currentX, currentY);

            const stillFar = Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05;

            if (onVertical || stillFar || isHovered || document.hasFocus()) {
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
            if (running) return;
            running = true;
            lastTs = 0;
            rafId = requestAnimationFrame(step);
        };

        const setImmediate = (x, y) => {
            currentX = x;
            currentY = y;
            setVarsFromXY(currentX, currentY);
        };

        const setTarget = (x, y) => {
            targetX = x;
            targetY = y;
            start();
        };

        const toCenter = () => {
            setTarget(shell.clientWidth / 2, shell.clientHeight / 2);
        };

        const beginInitial = (durationMs) => {
            initialUntil = performance.now() + durationMs;
            start();
        };

        const getOffsets = (evt, el) => {
            const rect = el.getBoundingClientRect();
            return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
        };

        let enterTimer = null;
        let leaveRaf = null;

        shell.addEventListener('pointerenter', (event) => {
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
            const { x, y } = getOffsets(event, shell);
            setTarget(x, y);
        });

        shell.addEventListener('pointerleave', () => {
            isHovered = false;
            if (!isVerticalOrTouchScreen()) {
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
            } else {
                start();
            }
        });

        // Touch event handlers
        shell.addEventListener('touchstart', (e) => {
            isTouching = true;
            if (e.touches && e.touches[0]) {
                const rect = shell.getBoundingClientRect();
                setTarget(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
            }
        }, { passive: true });

        shell.addEventListener('touchmove', (e) => {
            if (e.touches && e.touches[0]) {
                const rect = shell.getBoundingClientRect();
                setTarget(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
            }
        }, { passive: true });

        shell.addEventListener('touchend', () => {
            isTouching = false;
            start();
        }, { passive: true });

        // Gyroscope tilt on mobile
        const mobileTiltSensitivity = 4;
        window.addEventListener('deviceorientation', (event) => {
            const { beta, gamma } = event;
            if (beta == null || gamma == null) return;
            const centerX = shell.clientWidth / 2;
            const centerY = shell.clientHeight / 2;
            const x = clamp(centerX + gamma * mobileTiltSensitivity, 0, shell.clientWidth);
            const y = clamp(centerY + (beta - ANIMATION_CONFIG.DEVICE_BETA_OFFSET) * mobileTiltSensitivity, 0, shell.clientHeight);
            setTarget(x, y);
        });

        // Initial entrance motion & start automatic ambient loop
        const initialX = (shell.clientWidth || 360) - ANIMATION_CONFIG.INITIAL_X_OFFSET;
        const initialY = ANIMATION_CONFIG.INITIAL_Y_OFFSET;
        setImmediate(initialX, initialY);
        toCenter();
        beginInitial(ANIMATION_CONFIG.INITIAL_DURATION);
        start();
    };

    initProfileCardTilt();

});

