/**
 * 景言易学 · 五行流转流星特效 & 十二时辰实时罗盘引擎
 */
const SixYaoVisuals = (() => {
    const WX_ELEMENTS = [
        {
            key: '火',
            name: '火',
            dir: '正南',
            shen: '朱雀',
            sheng: '土',
            ke: '金',
            light: '#dc2626',
            dark: '#ff6b6b',
            angle: -90
        },
        {
            key: '土',
            name: '土',
            dir: '中央',
            shen: '勾陈/螣蛇',
            sheng: '金',
            ke: '水',
            light: '#b45309',
            dark: '#f59e0b',
            angle: -18
        },
        {
            key: '金',
            name: '金',
            dir: '正西',
            shen: '白虎',
            sheng: '水',
            ke: '木',
            light: '#d97706',
            dark: '#e2e8f0',
            angle: 54
        },
        {
            key: '水',
            name: '水',
            dir: '正北',
            shen: '玄武',
            sheng: '木',
            ke: '火',
            light: '#1d4ed8',
            dark: '#38bdf8',
            angle: 126
        },
        {
            key: '木',
            name: '木',
            dir: '正东',
            shen: '青龙',
            sheng: '火',
            ke: '土',
            light: '#15803d',
            dark: '#4ade80',
            angle: 198
        }
    ];

    // 相克路径（五角星顺序：木→土→水→火→金→木，对应 WX_ELEMENTS 下标）
    const KE_ORDER = [4, 1, 3, 0, 2];

    const SHICHEN_LIST = [
        { zhi: '子', name: '子时', alias: '夜半', range: '23:00-01:00', shortRange: '23-01', wx: '水', yinyang: '阳', animal: '鼠', chong: '午', he: '丑' },
        { zhi: '丑', name: '丑时', alias: '鸡鸣', range: '01:00-03:00', shortRange: '01-03', wx: '土', yinyang: '阴', animal: '牛', chong: '未', he: '子' },
        { zhi: '寅', name: '寅时', alias: '平旦', range: '03:00-05:00', shortRange: '03-05', wx: '木', yinyang: '阳', animal: '虎', chong: '申', he: '亥' },
        { zhi: '卯', name: '卯时', alias: '日出', range: '05:00-07:00', shortRange: '05-07', wx: '木', yinyang: '阴', animal: '兔', chong: '酉', he: '戌' },
        { zhi: '辰', name: '辰时', alias: '食时', range: '07:00-09:00', shortRange: '07-09', wx: '土', yinyang: '阳', animal: '龙', chong: '戌', he: '酉' },
        { zhi: '巳', name: '巳时', alias: '隅中', range: '09:00-11:00', shortRange: '09-11', wx: '火', yinyang: '阴', animal: '蛇', chong: '亥', he: '申' },
        { zhi: '午', name: '午时', alias: '日中', range: '11:00-13:00', shortRange: '11-13', wx: '火', yinyang: '阳', animal: '马', chong: '子', he: '未' },
        { zhi: '未', name: '未时', alias: '日昳', range: '13:00-15:00', shortRange: '13-15', wx: '土', yinyang: '阴', animal: '羊', chong: '丑', he: '午' },
        { zhi: '申', name: '申时', alias: '哺时', range: '15:00-17:00', shortRange: '15-17', wx: '金', yinyang: '阳', animal: '猴', chong: '寅', he: '巳' },
        { zhi: '酉', name: '酉时', alias: '日入', range: '17:00-19:00', shortRange: '17-19', wx: '金', yinyang: '阴', animal: '鸡', chong: '卯', he: '辰' },
        { zhi: '戌', name: '戌时', alias: '黄昏', range: '19:00-21:00', shortRange: '19-21', wx: '土', yinyang: '阳', animal: '狗', chong: '辰', he: '卯' },
        { zhi: '亥', name: '亥时', alias: '人定', range: '21:00-23:00', shortRange: '21-23', wx: '水', yinyang: '阴', animal: '猪', chong: '巳', he: '寅' }
    ];

    function isDarkTheme() {
        return document.documentElement.getAttribute('data-theme') === 'dark';
    }

    function hexToRgb(hex) {
        const clean = hex.replace('#', '');
        const num = parseInt(clean, 16);
        return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }

    function lerpRgb(c1, c2, t) {
        return [
            Math.round(c1[0] + (c2[0] - c1[0]) * t),
            Math.round(c1[1] + (c2[1] - c1[1]) * t),
            Math.round(c1[2] + (c2[2] - c1[2]) * t)
        ];
    }

    function rgba(rgb, alpha) {
        return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
    }

    function getElementColor(el) {
        return isDarkTheme() ? el.dark : el.light;
    }

    /* =========================================================
       1. 五行流转 · 流星拖尾特效
       ========================================================= */
    function initWuxingMeteor(container) {
        if (!container || container.dataset.initialized === '1') return;
        container.dataset.initialized = '1';

        let mode = 'sheng'; // 'sheng' | 'ke' | 'both'
        let activeIdx = null;
        let lastPulseTime = new Array(5).fill(0);
        let isVisible = true;
        let rafId = null;

        container.classList.add('wx-widget');
        container.innerHTML = `
            <div class="wx-controls" role="tablist" aria-label="五行流转模式">
                <button type="button" class="wx-mode-btn active" data-mode="sheng"><i class="ri-loop-right-line"></i> 相生流转</button>
                <button type="button" class="wx-mode-btn" data-mode="ke"><i class="ri-shining-2-line"></i> 相克制衡</button>
                <button type="button" class="wx-mode-btn" data-mode="both"><i class="ri-sparkling-line"></i> 生克同运</button>
            </div>
            <div class="wx-stage">
                <canvas class="wx-canvas"></canvas>
                <div class="wx-center-badge">
                    <span class="wx-center-title">五行气机</span>
                    <span class="wx-center-sub">顺行相生</span>
                </div>
            </div>
            <div class="wx-caption">点击或悬停任意五行节点，查看生克关系与六神对应</div>
        `;

        const stage = container.querySelector('.wx-stage');
        const canvas = container.querySelector('.wx-canvas');
        const ctx = canvas.getContext('2d');
        const caption = container.querySelector('.wx-caption');
        const centerTitle = container.querySelector('.wx-center-title');
        const centerSub = container.querySelector('.wx-center-sub');

        const nodeButtons = WX_ELEMENTS.map((el, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `wx-node wx-node-${el.key}`;
            btn.dataset.idx = idx;
            btn.innerHTML = `<span class="wx-char">${el.name}</span><span class="wx-dir">${el.dir}</span>`;
            const rad = (el.angle * Math.PI) / 180;
            const leftPct = 50 + 37 * Math.cos(rad);
            const topPct = 50 + 37 * Math.sin(rad);
            btn.style.left = `${leftPct}%`;
            btn.style.top = `${topPct}%`;

            const selectNode = () => {
                activeIdx = idx;
                updateCaption(idx);
                nodeButtons.forEach((b, bIdx) => b.classList.toggle('is-active', bIdx === idx));
            };

            btn.addEventListener('mouseenter', selectNode);
            btn.addEventListener('click', () => {
                if (activeIdx === idx) {
                    activeIdx = null;
                    nodeButtons.forEach(b => b.classList.remove('is-active'));
                    updateCaption(null);
                } else {
                    selectNode();
                }
            });

            stage.appendChild(btn);
            return btn;
        });

        stage.addEventListener('mouseleave', () => {
            // Keep click selection unless none clicked; hover leaves cleanly
        });

        function updateCaption(idx) {
            if (idx === null || idx === undefined) {
                const modeDesc = {
                    sheng: '顺行相生：木生火 → 火生土 → 土生金 → 金生水 → 水生木',
                    ke: '隔位制衡：木克土 → 土克水 → 水克火 → 火克金 → 金克木',
                    both: '外环相生流转，内星相克制衡，生克并行不悖'
                }[mode];
                caption.innerHTML = modeDesc;
                return;
            }
            const el = WX_ELEMENTS[idx];
            caption.innerHTML = `<strong>${el.name}（${el.dir} · ${el.shen}）</strong>：生 <strong>${el.sheng}</strong>，克 <strong>${el.ke}</strong>`;
        }
        updateCaption(null);

        container.querySelectorAll('.wx-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                mode = btn.dataset.mode;
                container.querySelectorAll('.wx-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
                centerSub.textContent = mode === 'sheng' ? '顺行相生' : (mode === 'ke' ? '五芒相克' : '生克同运');
                updateCaption(activeIdx);
            });
        });

        let size = 340;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        function resizeCanvas() {
            const rect = stage.getBoundingClientRect();
            size = Math.max(240, rect.width || 340);
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(size * dpr);
            canvas.height = Math.round(size * dpr);
            canvas.style.width = `${size}px`;
            canvas.style.height = `${size}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        resizeCanvas();
        if (typeof ResizeObserver !== 'undefined') {
            new ResizeObserver(resizeCanvas).observe(stage);
        } else {
            window.addEventListener('resize', resizeCanvas);
        }

        // Particles & ripples state
        const sparks = [];
        const ripples = [];
        let lastShengBucket = [-1, -1];
        let lastKeEdge = -1;
        let lastTs = performance.now();

        function spawnSparks(x, y, rgb, vxBias, vyBias, count = 2) {
            for (let i = 0; i < count; i++) {
                if (sparks.length > 90) sparks.shift();
                sparks.push({
                    x: x + (Math.random() - 0.5) * 4,
                    y: y + (Math.random() - 0.5) * 4,
                    vx: vxBias * 0.25 + (Math.random() - 0.5) * 1.1,
                    vy: vyBias * 0.25 + (Math.random() - 0.5) * 1.1,
                    life: 1,
                    decay: 0.025 + Math.random() * 0.025,
                    r: 1.1 + Math.random() * 1.8,
                    rgb
                });
            }
        }

        function triggerNodePulse(idx, x, y, rgb, now) {
            if (now - lastPulseTime[idx] > 280) {
                lastPulseTime[idx] = now;
                const node = nodeButtons[idx];
                node.classList.remove('wx-hit');
                void node.offsetWidth;
                node.classList.add('wx-hit');
            }
            ripples.push({ x, y, r: 10, maxR: 34, alpha: 0.75, rgb });
        }

        function getShengColorAtAngle(degNorm) {
            // degNorm in [0, 360) starting from -90 (火=0, 土=72, 金=144, 水=216, 木=288)
            const seg = Math.floor(degNorm / 72) % 5;
            const nextSeg = (seg + 1) % 5;
            const frac = (degNorm % 72) / 72;
            const c1 = hexToRgb(getElementColor(WX_ELEMENTS[seg]));
            const c2 = hexToRgb(getElementColor(WX_ELEMENTS[nextSeg]));
            return lerpRgb(c1, c2, frac);
        }

        function drawFrame(now) {
            if (!isVisible || document.hidden) {
                rafId = null;
                return;
            }
            const dt = Math.min((now - lastTs) / 1000, 0.05);
            lastTs = now;

            const dark = isDarkTheme();
            const cx = size / 2;
            const cy = size / 2;
            const r = size * 0.37;

            ctx.clearRect(0, 0, size, size);

            // Calculate vertex coordinates
            const pts = WX_ELEMENTS.map(el => {
                const rad = (el.angle * Math.PI) / 180;
                return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad), rad };
            });

            // Sync node colors with current theme
            WX_ELEMENTS.forEach((el, idx) => {
                const col = getElementColor(el);
                nodeButtons[idx].style.setProperty('--el-color', col);
            });

            // 1. Base outer orbit ring
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(44, 44, 44, 0.12)';
            ctx.lineWidth = mode === 'ke' ? 1 : 1.8;
            ctx.stroke();

            // 2. Inner pentagram chords
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const from = pts[KE_ORDER[i]];
                const to = pts[KE_ORDER[(i + 1) % 5]];
                ctx.moveTo(from.x, from.y);
                ctx.lineTo(to.x, to.y);
            }
            ctx.strokeStyle = mode === 'sheng'
                ? (dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(44, 44, 44, 0.07)')
                : (dark ? 'rgba(255, 160, 120, 0.18)' : 'rgba(178, 34, 34, 0.16)');
            ctx.lineWidth = mode === 'sheng' ? 1 : 1.4;
            ctx.setLineDash(mode === 'sheng' ? [4, 5] : []);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            // Highlight outgoing 生/克 lines for hovered/selected node
            if (activeIdx !== null) {
                const activeEl = WX_ELEMENTS[activeIdx];
                const colRgb = hexToRgb(getElementColor(activeEl));
                const shengIdx = (activeIdx + 1) % 5;
                const keIdx = (activeIdx + 2) % 5;

                // Highlight 生 arc
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, r, pts[activeIdx].rad, pts[activeIdx].rad + (Math.PI * 2) / 5);
                ctx.strokeStyle = rgba(colRgb, 0.55);
                ctx.lineWidth = 3;
                ctx.stroke();

                // Highlight 克 chord
                ctx.beginPath();
                ctx.moveTo(pts[activeIdx].x, pts[activeIdx].y);
                ctx.lineTo(pts[keIdx].x, pts[keIdx].y);
                ctx.strokeStyle = rgba(colRgb, 0.48);
                ctx.lineWidth = 2.2;
                ctx.setLineDash([5, 4]);
                ctx.stroke();
                ctx.restore();

                centerTitle.textContent = `${activeEl.name} · ${activeEl.shen}`;
            } else {
                centerTitle.textContent = '五行气机';
            }

            // 3. 相生流星 (Clockwise along circular orbit)
            if (mode === 'sheng' || mode === 'both') {
                const speedDegPerSec = 52; // ~6.9s per full cycle
                const baseAngle = (now / 1000) * speedDegPerSec;
                const trailSpanDeg = 68;
                const segments = 42;

                for (let m = 0; m < 2; m++) {
                    const headDegNorm = (baseAngle + m * 180) % 360;
                    const headRad = ((headDegNorm - 90) * Math.PI) / 180;
                    const headX = cx + r * Math.cos(headRad);
                    const headY = cy + r * Math.sin(headRad);
                    const headRgb = getShengColorAtAngle(headDegNorm);

                    // Detect vertex crossing
                    const bucket = Math.floor(headDegNorm / 72) % 5;
                    if (lastShengBucket[m] !== -1 && bucket !== lastShengBucket[m]) {
                        const vPt = pts[bucket];
                        triggerNodePulse(bucket, vPt.x, vPt.y, hexToRgb(getElementColor(WX_ELEMENTS[bucket])), now);
                    }
                    lastShengBucket[m] = bucket;

                    // Tapered glowing meteor tail
                    ctx.save();
                    ctx.lineCap = 'round';
                    for (let s = 0; s < segments; s++) {
                        const t0 = s / segments;       // 0 at head, 1 at tail end
                        const t1 = (s + 1) / segments;
                        const a0 = ((headDegNorm - t0 * trailSpanDeg - 90) * Math.PI) / 180;
                        const a1 = ((headDegNorm - t1 * trailSpanDeg - 90) * Math.PI) / 180;
                        const segAngleNorm = ((headDegNorm - t0 * trailSpanDeg) % 360 + 360) % 360;
                        const segRgb = getShengColorAtAngle(segAngleNorm);

                        const x0 = cx + r * Math.cos(a0);
                        const y0 = cy + r * Math.sin(a0);
                        const x1 = cx + r * Math.cos(a1);
                        const y1 = cy + r * Math.sin(a1);

                        const alpha = Math.pow(1 - t0, 1.8) * 0.92;
                        const width = 5.5 * (1 - t0 * 0.88);

                        ctx.beginPath();
                        ctx.moveTo(x0, y0);
                        ctx.lineTo(x1, y1);
                        ctx.strokeStyle = rgba(segRgb, alpha);
                        ctx.lineWidth = width;
                        ctx.stroke();

                        // Soft outer bloom on front half of tail
                        if (s < segments * 0.55) {
                            ctx.beginPath();
                            ctx.moveTo(x0, y0);
                            ctx.lineTo(x1, y1);
                            ctx.strokeStyle = rgba(segRgb, alpha * 0.28);
                            ctx.lineWidth = width + 5;
                            ctx.stroke();
                        }
                    }

                    // Luminous meteor head
                    const glow = ctx.createRadialGradient(headX, headY, 0, headX, headY, 16);
                    glow.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
                    glow.addColorStop(0.28, rgba(headRgb, 0.92));
                    glow.addColorStop(0.65, rgba(headRgb, 0.35));
                    glow.addColorStop(1, rgba(headRgb, 0));
                    ctx.fillStyle = glow;
                    ctx.beginPath();
                    ctx.arc(headX, headY, 16, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(headX, headY, 3.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();

                    // Spawn stardust sparks
                    if (Math.random() < 0.7) {
                        const tx = -Math.sin(headRad);
                        const ty = Math.cos(headRad);
                        spawnSparks(headX, headY, headRgb, -tx * 2, -ty * 2, 1);
                    }
                }
            } else {
                lastShengBucket = [-1, -1];
            }

            // 4. 相克流星 (Pentagram star chords)
            if (mode === 'ke' || mode === 'both') {
                const edgeDuration = 1.25; // seconds per chord
                const totalCycle = edgeDuration * 5;
                const tSec = (now / 1000) % totalCycle;
                const edgeIdx = Math.floor(tSec / edgeDuration);
                const prog = (tSec % edgeDuration) / edgeDuration;

                const fromIdx = KE_ORDER[edgeIdx];
                const toIdx = KE_ORDER[(edgeIdx + 1) % 5];
                const pFrom = pts[fromIdx];
                const pTo = pts[toIdx];

                if (lastKeEdge !== -1 && edgeIdx !== lastKeEdge) {
                    const hitIdx = KE_ORDER[edgeIdx];
                    triggerNodePulse(hitIdx, pFrom.x, pFrom.y, hexToRgb(getElementColor(WX_ELEMENTS[hitIdx])), now);
                }
                lastKeEdge = edgeIdx;

                const fromRgb = hexToRgb(getElementColor(WX_ELEMENTS[fromIdx]));
                const toRgb = hexToRgb(getElementColor(WX_ELEMENTS[toIdx]));
                const headRgb = lerpRgb(fromRgb, toRgb, prog);

                const headX = pFrom.x + (pTo.x - pFrom.x) * prog;
                const headY = pFrom.y + (pTo.y - pFrom.y) * prog;
                const dx = pTo.x - pFrom.x;
                const dy = pTo.y - pFrom.y;
                const chordLen = Math.hypot(dx, dy) || 1;
                const ux = dx / chordLen;
                const uy = dy / chordLen;

                const tailLen = Math.min(chordLen * 0.45, chordLen * prog + 12);
                const segs = 26;

                ctx.save();
                ctx.lineCap = 'round';
                for (let s = 0; s < segs; s++) {
                    const f0 = s / segs;
                    const f1 = (s + 1) / segs;
                    const sx0 = headX - ux * tailLen * f0;
                    const sy0 = headY - uy * tailLen * f0;
                    const sx1 = headX - ux * tailLen * f1;
                    const sy1 = headY - uy * tailLen * f1;
                    const alpha = Math.pow(1 - f0, 1.9) * 0.9;
                    const width = 4.6 * (1 - f0 * 0.85);

                    ctx.beginPath();
                    ctx.moveTo(sx0, sy0);
                    ctx.lineTo(sx1, sy1);
                    ctx.strokeStyle = rgba(headRgb, alpha);
                    ctx.lineWidth = width;
                    ctx.stroke();
                }

                const glow = ctx.createRadialGradient(headX, headY, 0, headX, headY, 14);
                glow.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
                glow.addColorStop(0.3, rgba(headRgb, 0.9));
                glow.addColorStop(1, rgba(headRgb, 0));
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(headX, headY, 14, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(headX, headY, 2.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                if (Math.random() < 0.65) {
                    spawnSparks(headX, headY, headRgb, -ux * 2, -uy * 2, 1);
                }
            } else {
                lastKeEdge = -1;
            }

            // 5. Render & update stardust sparks
            for (let i = sparks.length - 1; i >= 0; i--) {
                const sp = sparks[i];
                sp.x += sp.vx * (dt * 60);
                sp.y += sp.vy * (dt * 60);
                sp.life -= sp.decay * (dt * 60);
                if (sp.life <= 0) {
                    sparks.splice(i, 1);
                    continue;
                }
                ctx.fillStyle = rgba(sp.rgb, sp.life * 0.85);
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
                ctx.fill();
            }

            // 6. Render & update vertex ripples
            for (let i = ripples.length - 1; i >= 0; i--) {
                const rp = ripples[i];
                rp.r += 0.9 * (dt * 60);
                rp.alpha -= 0.024 * (dt * 60);
                if (rp.alpha <= 0 || rp.r >= rp.maxR) {
                    ripples.splice(i, 1);
                    continue;
                }
                ctx.beginPath();
                ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
                ctx.strokeStyle = rgba(rp.rgb, rp.alpha);
                ctx.lineWidth = 1.6;
                ctx.stroke();
            }

            rafId = requestAnimationFrame(drawFrame);
        }

        function startAnim() {
            if (!rafId && isVisible && !document.hidden) {
                lastTs = performance.now();
                rafId = requestAnimationFrame(drawFrame);
            }
        }

        if (typeof IntersectionObserver !== 'undefined') {
            const obs = new IntersectionObserver(entries => {
                isVisible = entries[0].isIntersecting;
                if (isVisible) startAnim();
            }, { threshold: 0.05 });
            obs.observe(container);
        }

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) startAnim();
        });

        startAnim();
    }

    /* =========================================================
       2. 十二地支 · 十二时辰实时点亮罗盘
       ========================================================= */
    function getCurrentShichenInfo(now = new Date()) {
        const h = now.getHours();
        const m = now.getMinutes();
        const s = now.getSeconds();
        const idx = Math.floor(((h + 1) % 24) / 2);
        const minutesIntoShichen = ((h + 1) % 2) * 60 + m + s / 60;
        const progress = Math.min(Math.max(minutesIntoShichen / 120, 0), 1);
        const pad = n => String(n).padStart(2, '0');
        return {
            idx,
            progress,
            clockStr: `${pad(h)}:${pad(m)}:${pad(s)}`,
            data: SHICHEN_LIST[idx]
        };
    }

    function initShichenClock(container) {
        if (!container || container.dataset.initialized === '1') return;
        container.dataset.initialized = '1';

        let previewIdx = null;
        const SVG_NS = 'http://www.w3.org/2000/svg';

        container.classList.add('sc-widget');
        container.innerHTML = `
            <div class="sc-stage">
                <svg class="sc-svg-layer" viewBox="0 0 400 400" aria-hidden="true">
                    <defs>
                        <radialGradient id="sc-beam-grad-${Math.random().toString(36).slice(2, 7)}" class="sc-beam-grad" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="currentColor" stop-opacity="0.22"></stop>
                            <stop offset="100%" stop-color="currentColor" stop-opacity="0"></stop>
                        </radialGradient>
                    </defs>
                    <circle class="sc-ring-outer" cx="200" cy="200" r="162"></circle>
                    <circle class="sc-ring-inner" cx="200" cy="200" r="118"></circle>
                    <g class="sc-ticks"></g>
                    <line class="sc-pointer-beam" x1="200" y1="200" x2="200" y2="360"></line>
                    <circle class="sc-progress-bg" cx="200" cy="200" r="76"></circle>
                    <circle class="sc-progress-arc" cx="200" cy="200" r="76"></circle>
                </svg>
                <div class="sc-center">
                    <div class="sc-live-pill"><span class="sc-dot"></span><span class="sc-pill-text">当前时辰</span></div>
                    <div class="sc-now-name">子时 · 夜半</div>
                    <div class="sc-time-clock">00:00:00</div>
                    <div class="sc-now-range">23:00-01:00</div>
                    <button type="button" class="sc-reset-btn" style="display:none;"><i class="ri-focus-3-line"></i> 回到当前时辰</button>
                </div>
            </div>
            <div class="sc-detail-bar"></div>
        `;

        const stage = container.querySelector('.sc-stage');
        const ticksGroup = container.querySelector('.sc-ticks');
        const beamLine = container.querySelector('.sc-pointer-beam');
        const progressArc = container.querySelector('.sc-progress-arc');
        const pillText = container.querySelector('.sc-pill-text');
        const livePill = container.querySelector('.sc-live-pill');
        const nowNameEl = container.querySelector('.sc-now-name');
        const clockEl = container.querySelector('.sc-time-clock');
        const rangeEl = container.querySelector('.sc-now-range');
        const resetBtn = container.querySelector('.sc-reset-btn');
        const detailBar = container.querySelector('.sc-detail-bar');

        const arcCircumference = 2 * Math.PI * 76;
        progressArc.style.strokeDasharray = `${arcCircumference}`;

        // Build 12 tick marks and 12 interactive branch nodes (午在上-90°, 子在下90°, 顺时针)
        const nodeButtons = SHICHEN_LIST.map((item, i) => {
            const angleDeg = 90 + i * 30;
            const rad = (angleDeg * Math.PI) / 180;

            // Tick line on SVG
            const tx1 = 200 + 118 * Math.cos(rad);
            const ty1 = 200 + 118 * Math.sin(rad);
            const tx2 = 200 + 128 * Math.cos(rad);
            const ty2 = 200 + 128 * Math.sin(rad);
            const tick = document.createElementNS(SVG_NS, 'line');
            tick.setAttribute('x1', tx1.toFixed(1));
            tick.setAttribute('y1', ty1.toFixed(1));
            tick.setAttribute('x2', tx2.toFixed(1));
            tick.setAttribute('y2', ty2.toFixed(1));
            tick.classList.add('sc-tick');
            ticksGroup.appendChild(tick);

            // Interactive DOM node
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `sc-node wx-border-${item.wx}`;
            btn.dataset.idx = i;
            btn.innerHTML = `<span class="sc-zhi">${item.zhi}</span><span class="sc-hour">${item.shortRange}</span>`;
            const leftPct = 50 + 40.5 * Math.cos(rad);
            const topPct = 50 + 40.5 * Math.sin(rad);
            btn.style.left = `${leftPct}%`;
            btn.style.top = `${topPct}%`;

            btn.addEventListener('click', () => {
                const live = getCurrentShichenInfo();
                if (i === live.idx && previewIdx === null) return;
                previewIdx = previewIdx === i ? null : i;
                renderClock();
            });

            stage.appendChild(btn);
            return { btn, angleDeg, rad };
        });

        resetBtn.addEventListener('click', () => {
            previewIdx = null;
            renderClock();
        });

        function renderClock() {
            const info = getCurrentShichenInfo();
            const showIdx = previewIdx !== null ? previewIdx : info.idx;
            const showItem = SHICHEN_LIST[showIdx];
            const isPreview = previewIdx !== null && previewIdx !== info.idx;

            nodeButtons.forEach((n, idx) => {
                n.btn.classList.toggle('is-now', idx === info.idx);
                n.btn.classList.toggle('is-preview', isPreview && idx === previewIdx);
            });

            // Point beam to active or previewed branch
            const targetRad = nodeButtons[showIdx].rad;
            beamLine.setAttribute('x2', (200 + 150 * Math.cos(targetRad)).toFixed(1));
            beamLine.setAttribute('y2', (200 + 150 * Math.sin(targetRad)).toFixed(1));

            // Progress arc for real-time shichen
            const offset = arcCircumference * (1 - info.progress);
            progressArc.style.strokeDashoffset = `${offset.toFixed(1)}`;

            nowNameEl.textContent = `${showItem.name} · ${showItem.alias}`;
            clockEl.textContent = info.clockStr;
            rangeEl.textContent = showItem.range;

            if (isPreview) {
                livePill.classList.add('is-preview');
                pillText.textContent = `预览 · 当前为${info.data.name}`;
                resetBtn.style.display = 'inline-flex';
            } else {
                livePill.classList.remove('is-preview');
                pillText.textContent = '当前时辰';
                resetBtn.style.display = 'none';
            }

            const pct = Math.round(info.progress * 100);
            detailBar.innerHTML = `
                <span><strong class="wx-${showItem.wx}">${showItem.zhi}（${showItem.wx} · ${showItem.yinyang}）</strong></span>
                <span>生肖：<strong>${showItem.animal}</strong></span>
                <span>六冲：<strong>${showItem.zhi}${showItem.chong}冲</strong></span>
                <span>六合：<strong>${showItem.zhi}${showItem.he}合</strong></span>
                <span class="sc-pct">本时辰已过 ${pct}%</span>
            `;
        }

        renderClock();
        setInterval(renderClock, 1000);
    }

    /* =========================================================
       3. 知识库十二地支表格实时同步点亮
       ========================================================= */
    function initShichenTableHighlight() {
        const table = document.getElementById('ganzhi-shichen-table');
        if (!table) return;

        const rows = Array.from(table.querySelectorAll('tr')).slice(1);
        function updateTable() {
            const { data } = getCurrentShichenInfo();
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells.length < 4) return;
                const zhi = cells[0].textContent.trim();
                const isNow = zhi === data.zhi;
                row.classList.toggle('shichen-now-row', isNow);

                const timeCell = cells[3];
                const existingTag = timeCell.querySelector('.shichen-live-tag');
                if (isNow && !existingTag) {
                    const tag = document.createElement('span');
                    tag.className = 'shichen-live-tag';
                    tag.innerHTML = '<span class="sc-dot"></span>当前时辰';
                    timeCell.appendChild(tag);
                } else if (!isNow && existingTag) {
                    existingTag.remove();
                }
            });
        }

        updateTable();
        setInterval(updateTable, 1000);
    }

    /* =========================================================
       4. 十二地支五大关系 · 动态图解引擎 (六冲/六合/三合/相刑/相害)
       ========================================================= */
    function initDizhiRelations(container) {
        if (!container || container.dataset.initialized === '1') return;
        container.dataset.initialized = '1';

        const ZHI_IDX = {};
        SHICHEN_LIST.forEach((item, idx) => { ZHI_IDX[item.zhi] = idx; });

        const CX = 120;
        const CY = 120;
        const R = 86;
        const PTS = SHICHEN_LIST.map((item, i) => {
            const rad = ((90 + i * 30) * Math.PI) / 180;
            return {
                zhi: item.zhi,
                x: +(CX + R * Math.cos(rad)).toFixed(1),
                y: +(CY + R * Math.sin(rad)).toFixed(1)
            };
        });

        const RELATIONS = [
            {
                key: 'chong',
                title: '💥 六冲',
                subtitle: '冲突 / 散伙 · 对角线相冲',
                color: '#dc2626',
                type: 'pair-clash',
                groups: [
                    { label: '子午冲', nodes: ['子', '午'], desc: '水火相激 · 情绪波动、南北奔波' },
                    { label: '丑未冲', nodes: ['丑', '未'], desc: '土土相冲 · 房屋田产变动、固执争执' },
                    { label: '寅申冲', nodes: ['寅', '申'], desc: '金木交战 · 道路驿马奔波、官非损伤' },
                    { label: '卯酉冲', nodes: ['卯', '酉'], desc: '桃花相冲 · 门户变动、感情背信口舌' },
                    { label: '辰戌冲', nodes: ['辰', '戌'], desc: '天罗地网 · 牢狱官非、职场剧烈洗牌' },
                    { label: '巳亥冲', nodes: ['巳', '亥'], desc: '水火驿马 · 多管闲事、反复折腾' }
                ]
            },
            {
                key: 'he',
                title: '🤝 六合',
                subtitle: '和谐 / 绊住 · 横向对称相合',
                color: '#16a34a',
                type: 'pair-bond',
                groups: [
                    { label: '子丑合', nodes: ['子', '丑'], desc: '化土 · 先难后易、稳重踏实（亦带暗克）' },
                    { label: '寅亥合', nodes: ['寅', '亥'], desc: '化木 · 破合为生，得贵人暗中提携' },
                    { label: '卯戌合', nodes: ['卯', '戌'], desc: '化火 · 感情暧昧牵绊、热烈投缘' },
                    { label: '辰酉合', nodes: ['辰', '酉'], desc: '化金 · 契约稳固、暗中交易达成' },
                    { label: '巳申合', nodes: ['巳', '申'], desc: '化水 · 刑中有合、欢喜冤家边吵边好' },
                    { label: '午未合', nodes: ['午', '未'], desc: '日月合明 · 正大光明、婚恋极佳' }
                ]
            },
            {
                key: 'sanhe',
                title: '🔗 三合局',
                subtitle: '聚阵 / 合伙 · 等边三角成局',
                color: '#2563eb',
                type: 'triangle',
                groups: [
                    { label: '申子辰(水)', nodes: ['申', '子', '辰'], badge: '水局', color: '#2563eb', desc: '申生子、子入辰库 · 聚财流动、暗中连横' },
                    { label: '亥卯未(木)', nodes: ['亥', '卯', '未'], badge: '木局', color: '#16a34a', desc: '亥生卯、卯入未库 · 仁义扩张、情感结盟' },
                    { label: '寅午戌(火)', nodes: ['寅', '午', '戌'], badge: '火局', color: '#dc2626', desc: '寅生午、午入戌库 · 声势浩大、文明急躁' },
                    { label: '巳酉丑(金)', nodes: ['巳', '酉', '丑'], badge: '金局', color: '#d97706', desc: '巳生酉、酉入丑库 · 肃杀决断、金融规矩' }
                ]
            },
            {
                key: 'xing',
                title: '⚔️ 相刑',
                subtitle: '折磨 / 内耗 · 关系扭曲',
                color: '#ea580c',
                type: 'xing',
                groups: [
                    { label: '无礼(子卯)', nodes: ['子', '卯'], mode: 'pair', desc: '子卯相刑：没大没小、越界冒犯、色情或母子纠葛' },
                    { label: '无恩(寅巳申)', nodes: ['寅', '巳', '申'], mode: 'tri', desc: '寅巳申三刑：恩将仇报、知交反目、官非车祸' },
                    { label: '持势(丑未戌)', nodes: ['丑', '未', '戌'], mode: 'tri', desc: '丑未戌三刑：仗势欺人、同室操戈、积郁成疾' },
                    { label: '自刑(辰午酉亥)', nodes: ['辰', '午', '酉', '亥'], mode: 'self', desc: '辰午酉亥自刑：自我纠结、钻牛角尖、自己跟自己过不去' }
                ]
            },
            {
                key: 'hai',
                title: '🗡️ 相害 (六穿)',
                subtitle: '暗算 / 小人 · 纵向暗穿破坏',
                color: '#9333ea',
                type: 'pair-pierce',
                groups: [
                    { label: '子未害', nodes: ['子', '未'], desc: '水土互穿 · 亲密关系内部消耗、暗生嫌隙' },
                    { label: '丑午害', nodes: ['丑', '午'], desc: '火土相穿 · 官非阻滞、耐性被消磨' },
                    { label: '寅巳害', nodes: ['寅', '巳'], desc: '木火相穿 · 是非口舌、互相猜忌拆台' },
                    { label: '卯辰害', nodes: ['卯', '辰'], desc: '木克土穿 · 亲友不睦、背后使绊子' },
                    { label: '申亥害', nodes: ['申', '亥'], desc: '金水相穿 · 才华受阻、好事多磨' },
                    { label: '酉戌害', nodes: ['酉', '戌'], desc: '金土相穿 · 口舌毁誉、鸡犬不宁' }
                ]
            }
        ];

        container.classList.add('dz-rel-widget');
        const grid = document.createElement('div');
        grid.className = 'dz-rel-grid';
        container.innerHTML = '';
        container.appendChild(grid);

        let isVisible = true;

        RELATIONS.forEach(rel => {
            const card = document.createElement('div');
            card.className = 'dz-rel-card';
            card.style.setProperty('--rel-color', rel.color);

            let activeIdx = 0;
            let locked = false;
            let hovered = false;

            const chipsHtml = rel.groups.map((g, i) =>
                `<button type="button" class="dz-chip${i === 0 ? ' active' : ''}" data-idx="${i}">${g.label}</button>`
            ).join('');

            card.innerHTML = `
                <div class="dz-rel-head">
                    <div>
                        <h4>${rel.title}</h4>
                        <span class="dz-rel-sub">${rel.subtitle}</span>
                    </div>
                    <button type="button" class="dz-auto-btn" title="点击恢复自动轮播">自动轮播</button>
                </div>
                <svg class="dz-rel-svg" viewBox="0 0 240 240" aria-label="${rel.title}动画图解"></svg>
                <div class="dz-rel-chips">${chipsHtml}</div>
                <div class="dz-rel-note"></div>
            `;

            const svg = card.querySelector('.dz-rel-svg');
            const noteEl = card.querySelector('.dz-rel-note');
            const autoBtn = card.querySelector('.dz-auto-btn');
            const chipEls = Array.from(card.querySelectorAll('.dz-chip'));

            function renderSvg() {
                const g = rel.groups[activeIdx];
                const activeColor = g.color || rel.color;
                card.style.setProperty('--rel-color', activeColor);
                const activeSet = new Set(g.nodes);

                // 1. Faint guide shapes for all groups in this card
                let guidesHtml = `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="var(--border-color)" stroke-width="1" stroke-dasharray="3 3"/>`;
                rel.groups.forEach(item => {
                    if (item.mode === 'self') return;
                    const pts = item.nodes.map(z => PTS[ZHI_IDX[z]]);
                    if (pts.length === 2) {
                        guidesHtml += `<line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[1].x}" y2="${pts[1].y}" stroke="var(--border-color)" stroke-width="1" opacity="0.55"/>`;
                    } else if (pts.length === 3) {
                        guidesHtml += `<polygon points="${pts.map(p => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="var(--border-color)" stroke-width="1" opacity="0.45"/>`;
                    }
                });

                // 2. Active animated highlight layer
                const activePts = g.nodes.map(z => PTS[ZHI_IDX[z]]);
                let activeLayerHtml = '';

                if (rel.type === 'pair-clash' && activePts.length === 2) {
                    const [p1, p2] = activePts;
                    const mx = ((p1.x + p2.x) / 2).toFixed(1);
                    const my = ((p1.y + p2.y) / 2).toFixed(1);
                    activeLayerHtml += `
                        <line class="anim-flow-line" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${activeColor}" stroke-width="2.6"/>
                        <circle class="anim-kong-pulse" cx="${mx}" cy="${my}" r="12" fill="var(--paper-color)" stroke="${activeColor}" stroke-width="1.6"/>
                        <text x="${mx}" y="${Number(my) + 4}" text-anchor="middle" fill="${activeColor}" font-size="11" font-weight="bold">冲</text>
                    `;
                } else if (rel.type === 'pair-bond' && activePts.length === 2) {
                    const [p1, p2] = activePts;
                    const mx = ((p1.x + p2.x) / 2).toFixed(1);
                    const my = ((p1.y + p2.y) / 2).toFixed(1);
                    activeLayerHtml += `
                        <line class="anim-flow-line" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${activeColor}" stroke-width="2.8"/>
                        <circle cx="${mx}" cy="${my}" r="11" fill="var(--paper-color)" stroke="${activeColor}" stroke-width="1.6"/>
                        <text x="${mx}" y="${Number(my) + 4}" text-anchor="middle" fill="${activeColor}" font-size="10.5" font-weight="bold">合</text>
                    `;
                } else if (rel.type === 'pair-pierce' && activePts.length === 2) {
                    const [p1, p2] = activePts;
                    const mx = ((p1.x + p2.x) / 2).toFixed(1);
                    const my = ((p1.y + p2.y) / 2).toFixed(1);
                    activeLayerHtml += `
                        <line class="anim-flow-line" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${activeColor}" stroke-width="2.5"/>
                        <circle class="anim-kong-pulse" cx="${mx}" cy="${my}" r="11" fill="var(--paper-color)" stroke="${activeColor}" stroke-width="1.6"/>
                        <text x="${mx}" y="${Number(my) + 4}" text-anchor="middle" fill="${activeColor}" font-size="10.5" font-weight="bold">害</text>
                    `;
                } else if (rel.type === 'triangle' && activePts.length === 3) {
                    const ptsStr = activePts.map(p => `${p.x},${p.y}`).join(' ');
                    activeLayerHtml += `
                        <polygon points="${ptsStr}" fill="${activeColor}" fill-opacity="0.10" stroke="none"/>
                        <polygon class="anim-flow-line" points="${ptsStr}" fill="none" stroke="${activeColor}" stroke-width="2.6" stroke-linejoin="round"/>
                        <circle cx="${CX}" cy="${CY}" r="22" fill="var(--paper-color)" stroke="${activeColor}" stroke-width="1.8"/>
                        <text x="${CX}" y="${CY + 4}" text-anchor="middle" fill="${activeColor}" font-size="11.5" font-weight="bold">${g.badge}</text>
                    `;
                } else if (rel.type === 'xing') {
                    if (g.mode === 'self') {
                        activePts.forEach(p => {
                            activeLayerHtml += `<circle class="dz-self-ring" cx="${p.x}" cy="${p.y}" r="18" fill="none" stroke="${activeColor}" stroke-width="2" stroke-dasharray="5 3"/>`;
                        });
                        activeLayerHtml += `<text x="${CX}" y="${CY + 4}" text-anchor="middle" fill="${activeColor}" font-size="11.5" font-weight="bold">自刑纠结</text>`;
                    } else if (activePts.length === 2) {
                        const [p1, p2] = activePts;
                        activeLayerHtml += `<line class="anim-flow-line" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${activeColor}" stroke-width="2.6"/>`;
                        activeLayerHtml += `<text x="${CX}" y="${CY + 4}" text-anchor="middle" fill="${activeColor}" font-size="11" font-weight="bold">无礼之刑</text>`;
                    } else if (activePts.length === 3) {
                        const ptsStr = activePts.map(p => `${p.x},${p.y}`).join(' ');
                        activeLayerHtml += `<polygon class="anim-flow-line" points="${ptsStr}" fill="${activeColor}" fill-opacity="0.08" stroke="${activeColor}" stroke-width="2.5"/>`;
                        activeLayerHtml += `<text x="${CX}" y="${CY + 4}" text-anchor="middle" fill="${activeColor}" font-size="11" font-weight="bold">三刑互伤</text>`;
                    }
                }

                // 3. 12 Branch nodes around wheel
                let nodesHtml = '';
                PTS.forEach(p => {
                    const isAct = activeSet.has(p.zhi);
                    if (isAct) {
                        nodesHtml += `
                            <g>
                                <circle class="anim-kong-pulse" cx="${p.x}" cy="${p.y}" r="16" fill="${activeColor}" fill-opacity="0.22"/>
                                <circle cx="${p.x}" cy="${p.y}" r="13" fill="${activeColor}" stroke="var(--paper-color)" stroke-width="1.6"/>
                                <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="bold">${p.zhi}</text>
                            </g>`;
                    } else {
                        nodesHtml += `
                            <g>
                                <circle cx="${p.x}" cy="${p.y}" r="12" fill="var(--paper-color)" stroke="var(--border-color)" stroke-width="1.2"/>
                                <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="var(--text-secondary)" font-size="11">${p.zhi}</text>
                            </g>`;
                    }
                });

                svg.innerHTML = guidesHtml + activeLayerHtml + nodesHtml;
                chipEls.forEach((c, i) => c.classList.toggle('active', i === activeIdx));
                noteEl.innerHTML = `<strong>${g.label}：</strong>${g.desc}`;
                autoBtn.classList.toggle('is-paused', locked);
                autoBtn.textContent = locked ? '点击续播' : '自动轮播';
            }

            chipEls.forEach((chip, i) => {
                chip.addEventListener('click', () => {
                    if (locked && activeIdx === i) {
                        locked = false;
                    } else {
                        activeIdx = i;
                        locked = true;
                    }
                    renderSvg();
                });
            });

            autoBtn.addEventListener('click', () => {
                locked = false;
                activeIdx = (activeIdx + 1) % rel.groups.length;
                renderSvg();
            });

            card.addEventListener('mouseenter', () => { hovered = true; });
            card.addEventListener('mouseleave', () => { hovered = false; });

            renderSvg();
            setInterval(() => {
                if (!locked && !hovered && isVisible && !document.hidden) {
                    activeIdx = (activeIdx + 1) % rel.groups.length;
                    renderSvg();
                }
            }, 2400);

            grid.appendChild(card);
        });

        if (typeof IntersectionObserver !== 'undefined') {
            const obs = new IntersectionObserver(entries => {
                isVisible = entries[0].isIntersecting;
            }, { threshold: 0.05 });
            obs.observe(container);
        }
    }

    /* =========================================================
       5. 飞神与伏神 · 三重动画工坊 (借爻 + 四生克 + 五出伏)
       ========================================================= */
    function initFeiFuDemo(container) {
        if (!container || container.dataset.initialized === '1') return;
        container.dataset.initialized = '1';

        const MODES = [
            {
                key: 'feishengfu',
                label: '飞生伏 · 长生得助',
                color: '#16a34a',
                fei: '父母申金 (飞神)',
                fu: '子孙子水 (伏神)',
                badge: '吉 · 有人罩着',
                desc: '飞神金生伏神水：上面压着的爻反过来滋养伏神，好比后台或领导暗中相助，伏神能量不断充盈。'
            },
            {
                key: 'feikefu',
                label: '飞克伏 · 压制伤身',
                color: '#dc2626',
                fei: '父母未土 (飞神)',
                fu: '子孙子水 (伏神)',
                badge: '凶 · 被死死压住',
                desc: '飞神土克伏神水：上面压着一块克自己的大石头，伏神想出头却被按得死死的，力量大损。'
            },
            {
                key: 'fushengfei',
                label: '伏生飞 · 泄气付出',
                color: '#d97706',
                fei: '妻财卯木 (飞神)',
                fu: '子孙子水 (伏神)',
                badge: '平 · 暗中耗损',
                desc: '伏神水生飞神木：自己在暗地里不断付出能量去滋养飞神，自身反而被吸走元气、精力变弱。'
            },
            {
                key: 'fukefei',
                label: '伏克飞 · 出暴冲破',
                color: '#9333ea',
                fei: '官鬼巳火 (飞神)',
                fu: '子孙子水 (伏神)',
                badge: '暴 · 蓄力冲出',
                desc: '伏神水克飞神火：一旦伏神旺相（或得日月生扶），就会直接把头顶的飞神冲翻掀开，爆发力极强。'
            }
        ];

        const TRIGGERS = [
            {
                key: 'riyue',
                label: '① 日月生扶伏神',
                desc: '月建或日辰直接生助/值临伏神，伏神自身能量暴涨，直接破土而出！',
                lidClass: 'ff-lid-lift',
                fuClass: 'ff-fu-rise',
                tag: '日月强力拉起 → 出伏有用！'
            },
            {
                key: 'feisheng',
                label: '② 飞神回头生伏',
                desc: '头顶的飞神五行恰好生伏神（如申金生子水），盖子变成电梯，主动托举出伏。',
                lidClass: 'ff-lid-good',
                fuClass: 'ff-fu-rise',
                tag: '飞神托举 → 顺利出伏！'
            },
            {
                key: 'dongyao',
                label: '③ 卦中动爻生伏',
                desc: '本卦中另有旺相动爻（或变爻引动）来生合伏神，等于外援伸手拉一把。',
                lidClass: 'ff-lid-lift',
                fuClass: 'ff-fu-rise',
                tag: '动爻外援接引 → 出伏有用！'
            },
            {
                key: 'chongke',
                label: '④ 日月冲克飞神',
                desc: '月建、日辰或动爻直接把头顶压着的飞神冲走/克伤，等于搬开石头！',
                lidClass: 'ff-lid-away',
                fuClass: 'ff-fu-rise',
                tag: '盖子被搬开 → 伏神自由出头！'
            },
            {
                key: 'kongpo',
                label: '⑤ 飞神旬空或月破',
                desc: '飞神自己变成了空壳（旬空/月破），虚而不实挡不住下方，伏神轻松穿过。',
                lidClass: 'ff-lid-hollow',
                fuClass: 'ff-fu-rise',
                tag: '飞神空破成虚 → 伏神穿透而出！'
            }
        ];

        container.classList.add('ff-workshop');
        container.innerHTML = `
            <!-- 动画一：伏神从哪借来的？ -->
            <div class="ff-panel">
                <div class="ff-panel-head">
                    <h5>动画演示 A：用神不上卦时，如何从“本宫首卦”借来伏神？</h5>
                    <span class="ff-hint">以乾宫《风地观》缺“子孙”为例</span>
                </div>
                <svg class="ff-stage-svg" viewBox="0 0 560 155" aria-label="伏神借爻动画">
                    <defs>
                        <marker id="ff-borrow-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-color)"/>
                        </marker>
                    </defs>
                    <!-- 左侧：本宫首卦 乾为天 -->
                    <rect x="16" y="14" width="188" height="126" rx="8" fill="var(--paper-color)" stroke="var(--border-color)"/>
                    <text x="110" y="34" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="bold">乾宫首卦：《乾为天》</text>
                    <text x="110" y="52" text-anchor="middle" fill="var(--text-tertiary)" font-size="10.5">六亲齐全（内藏全部六亲）</text>
                    <rect x="28" y="88" width="164" height="36" rx="6" fill="var(--highlight-bg)" stroke="var(--accent-color)" stroke-width="1.5"/>
                    <text x="110" y="110" text-anchor="middle" fill="var(--accent-color)" font-size="12" font-weight="bold">初爻：子孙子水（借出）</text>

                    <!-- 中间流动光束 -->
                    <path id="ff-borrow-path" d="M 194 106 C 250 106, 290 114, 344 114" fill="none" stroke="var(--accent-color)" stroke-width="2.4" class="anim-flow-line" marker-end="url(#ff-borrow-arr)"/>
                    <circle r="5" fill="#fbbf24" stroke="var(--accent-color)" stroke-width="1.5">
                        <animateMotion dur="2.2s" repeatCount="indefinite">
                            <mpath href="#ff-borrow-path"/>
                        </animateMotion>
                    </circle>
                    <text x="272" y="92" text-anchor="middle" fill="var(--accent-color)" font-size="10.5" font-weight="bold">同位借来作伏神</text>

                    <!-- 右侧：本卦 风地观 -->
                    <rect x="344" y="14" width="200" height="126" rx="8" fill="var(--paper-color)" stroke="var(--border-color)"/>
                    <text x="444" y="34" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="bold">本卦：《风地观》(乾宫)</text>
                    <rect x="356" y="50" width="176" height="32" rx="6" fill="var(--bg-color)" stroke="var(--text-secondary)"/>
                    <text x="444" y="70" text-anchor="middle" fill="var(--text-primary)" font-size="11.5" font-weight="bold">初爻：父母未土（飞神在上）</text>
                    <rect x="356" y="92" width="176" height="34" rx="6" fill="var(--highlight-bg)" stroke="var(--accent-color)" stroke-dasharray="4 3"/>
                    <text x="444" y="113" text-anchor="middle" fill="var(--accent-color)" font-size="11.5" font-weight="bold">伏：子孙子水（藏于其下）</text>
                </svg>
            </div>

            <!-- 动画二：飞伏四大生克动态舞台 -->
            <div class="ff-panel">
                <div class="ff-panel-head">
                    <h5>动画演示 B：飞神与伏神的“四大生克博弈”</h5>
                    <span class="ff-hint">自动轮播 · 点击按钮切换</span>
                </div>
                <div class="ff-tabs" id="ff-mode-tabs"></div>
                <svg class="ff-stage-svg ff-battle-svg" viewBox="0 0 520 165" aria-label="飞伏四大生克动画"></svg>
                <div class="ff-caption" id="ff-mode-caption"></div>
            </div>

            <!-- 动画三：伏神出伏五开关交互演示 -->
            <div class="ff-panel">
                <div class="ff-panel-head">
                    <h5>动画演示 C：什么时候伏神能“出伏有用”？（五大掀盖开关）</h5>
                    <span class="ff-hint">点击下方 5 个条件触发动效</span>
                </div>
                <div class="ff-tabs" id="ff-trigger-tabs"></div>
                <div class="ff-out-stage">
                    <svg class="ff-stage-svg ff-out-svg" viewBox="0 0 520 155" aria-label="伏神出伏五开关动画">
                        <rect x="130" y="24" width="260" height="42" rx="8" class="ff-lid-box" fill="var(--paper-color)" stroke="var(--text-secondary)" stroke-width="1.8"/>
                        <text x="260" y="50" text-anchor="middle" class="ff-lid-text" fill="var(--text-primary)" font-size="13" font-weight="bold">飞神（头顶盖子）</text>
                        <rect x="130" y="88" width="260" height="42" rx="8" class="ff-fu-box" fill="var(--highlight-bg)" stroke="var(--accent-color)" stroke-width="2"/>
                        <text x="260" y="114" text-anchor="middle" class="ff-fu-text" fill="var(--accent-color)" font-size="13" font-weight="bold">伏神（隐藏用神）</text>
                        <text x="260" y="147" text-anchor="middle" class="ff-out-status" fill="var(--accent-color)" font-size="11.5" font-weight="bold"></text>
                    </svg>
                </div>
                <div class="ff-caption" id="ff-trigger-caption"></div>
            </div>
        `;

        // Wire Panel B (4 生克 modes)
        const modeTabsBox = container.querySelector('#ff-mode-tabs');
        const battleSvg = container.querySelector('.ff-battle-svg');
        const modeCap = container.querySelector('#ff-mode-caption');
        let modeIdx = 0;
        let modeLocked = false;
        let modeHovered = false;
        let isVisible = true;

        modeTabsBox.innerHTML = MODES.map((m, i) =>
            `<button type="button" class="ff-tab${i === 0 ? ' active' : ''}" data-idx="${i}">${m.label}</button>`
        ).join('');
        const modeBtns = Array.from(modeTabsBox.querySelectorAll('.ff-tab'));

        function renderBattle() {
            const m = MODES[modeIdx];
            const isDown = m.key === 'feishengfu' || m.key === 'feikefu';
            const isFuke = m.key === 'fukefei';
            const feiClass = isFuke ? 'anim-fanyin' : '';
            const fuClass = m.key === 'feikefu' ? 'anim-fuyin' : (m.key === 'feishengfu' ? 'anim-kong-pulse' : '');
            const arrowPath = isDown ? 'M 190 56 L 190 100' : 'M 190 104 L 190 60';
            const arrowPath2 = isDown ? 'M 330 56 L 330 100' : 'M 330 104 L 330 60';
            const verb = (m.key === 'feishengfu' || m.key === 'fushengfei') ? '相生能量' : '相克冲击';

            battleSvg.innerHTML = `
                <defs>
                    <marker id="ff-b-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="${m.color}"/>
                    </marker>
                </defs>
                <g class="${feiClass}">
                    <rect x="130" y="14" width="260" height="40" rx="8" fill="var(--paper-color)" stroke="${isDown ? m.color : 'var(--text-secondary)'}" stroke-width="1.8"/>
                    <text x="260" y="39" text-anchor="middle" fill="var(--text-primary)" font-size="13" font-weight="bold">${m.fei}</text>
                </g>
                <path class="anim-flow-line" d="${arrowPath}" stroke="${m.color}" stroke-width="2.6" fill="none" marker-end="url(#ff-b-arr)"/>
                <path class="anim-flow-line" d="${arrowPath2}" stroke="${m.color}" stroke-width="2.6" fill="none" marker-end="url(#ff-b-arr)"/>
                <rect x="215" y="68" width="90" height="24" rx="12" fill="var(--paper-color)" stroke="${m.color}" stroke-width="1.2"/>
                <text x="260" y="84" text-anchor="middle" fill="${m.color}" font-size="11" font-weight="bold">${verb}</text>
                <g class="${fuClass}">
                    <rect x="130" y="106" width="260" height="40" rx="8" fill="var(--highlight-bg)" stroke="${m.color}" stroke-width="2"/>
                    <text x="260" y="131" text-anchor="middle" fill="${m.color}" font-size="13" font-weight="bold">${m.fu}</text>
                </g>
                <text x="458" y="85" text-anchor="middle" fill="${m.color}" font-size="12" font-weight="bold">${m.badge}</text>
            `;
            modeBtns.forEach((b, i) => b.classList.toggle('active', i === modeIdx));
            modeCap.innerHTML = `<strong>${m.label}：</strong>${m.desc}`;
        }

        modeBtns.forEach((btn, i) => {
            btn.addEventListener('click', () => {
                if (modeLocked && modeIdx === i) {
                    modeLocked = false;
                } else {
                    modeIdx = i;
                    modeLocked = true;
                }
                renderBattle();
            });
        });

        battleSvg.parentElement.addEventListener('mouseenter', () => { modeHovered = true; });
        battleSvg.parentElement.addEventListener('mouseleave', () => { modeHovered = false; });

        renderBattle();
        setInterval(() => {
            if (!modeLocked && !modeHovered && isVisible && !document.hidden) {
                modeIdx = (modeIdx + 1) % MODES.length;
                renderBattle();
            }
        }, 3000);

        // Wire Panel C (5 出伏 triggers)
        const trigTabsBox = container.querySelector('#ff-trigger-tabs');
        const outSvg = container.querySelector('.ff-out-svg');
        const trigCap = container.querySelector('#ff-trigger-caption');
        const outStatus = outSvg.querySelector('.ff-out-status');
        let trigIdx = 0;

        trigTabsBox.innerHTML = TRIGGERS.map((t, i) =>
            `<button type="button" class="ff-tab${i === 0 ? ' active' : ''}" data-idx="${i}">${t.label}</button>`
        ).join('');
        const trigBtns = Array.from(trigTabsBox.querySelectorAll('.ff-tab'));

        function renderTrigger() {
            const t = TRIGGERS[trigIdx];
            outSvg.className = `ff-stage-svg ff-out-svg ${t.lidClass} ${t.fuClass}`;
            outStatus.textContent = t.tag;
            trigBtns.forEach((b, i) => b.classList.toggle('active', i === trigIdx));
            trigCap.innerHTML = `<strong>${t.label}：</strong>${t.desc}`;
        }

        trigBtns.forEach((btn, i) => {
            btn.addEventListener('click', () => {
                trigIdx = i;
                renderTrigger();
            });
        });
        renderTrigger();

        if (typeof IntersectionObserver !== 'undefined') {
            const obs = new IntersectionObserver(entries => {
                isVisible = entries[0].isIntersecting;
            }, { threshold: 0.05 });
            obs.observe(container);
        }
    }

    function safeRun(fn, el) {
        try {
            fn(el);
        } catch (err) {
            console.error('[SixYaoVisuals]', err);
        }
    }

    function initAll() {
        document.querySelectorAll('[data-widget="wuxing-meteor"]').forEach(el => safeRun(initWuxingMeteor, el));
        document.querySelectorAll('[data-widget="shichen-clock"]').forEach(el => safeRun(initShichenClock, el));
        document.querySelectorAll('[data-widget="dizhi-relations"]').forEach(el => safeRun(initDizhiRelations, el));
        document.querySelectorAll('[data-widget="feifu-demo"]').forEach(el => safeRun(initFeiFuDemo, el));
        safeRun(initShichenTableHighlight);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }

    return { initAll, getCurrentShichenInfo };
})();
