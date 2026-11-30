// 主题切换逻辑（使用高对比度内置 SVG 月/日图标，避免字体图标模糊或加载失败）
function initTheme() {
    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (!toggleBtn) return;

    const MOON_SVG = '<svg class="theme-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>';
    const SUN_SVG = '<svg class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/></svg>';

    const renderToggle = (theme) => {
        if (theme === 'dark') {
            toggleBtn.innerHTML = `${SUN_SVG}<span>日间</span>`;
            toggleBtn.title = '切换为浅色日间模式';
            toggleBtn.setAttribute('aria-label', '切换为浅色日间模式');
        } else {
            toggleBtn.innerHTML = `${MOON_SVG}<span>夜间</span>`;
            toggleBtn.title = '切换为深色夜间模式';
            toggleBtn.setAttribute('aria-label', '切换为深色夜间模式');
        }
    };

    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = (savedTheme === 'dark' || (!savedTheme && prefersDark)) ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', initialTheme);
    renderToggle(initialTheme);

    toggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        renderToggle(newTheme);
    });
}

// 平滑滚动
function scrollToId(id) {
    const element = document.getElementById(id);
    if (element) {
        if (typeof window.closeMobileDrawer === 'function') {
            window.closeMobileDrawer();
        }
        const headerOffset = window.innerWidth <= 768 ? 68 : 80;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
            top: offsetPosition,
            behavior: "smooth"
        });

        const links = document.querySelectorAll('.sidebar a');
        links.forEach(a => a.classList.remove('current'));
        const currentLink = document.querySelector(`.sidebar a[href="#${id}"], .sidebar a[onclick*="${id}"]`);
        if (currentLink) currentLink.classList.add('current');
    }
}

/* =========================================
   全新升级 · 卦象 UI 渲染引擎 (支持案例页 & 排盘页复用)
   ========================================= */
const YAO_POS_LABELS = ['上', '五', '四', '三', '二', '初'];

// 解析并美化六神/六亲/五行文本
function formatYaoInfo(infoStr) {
    if (!infoStr) return '';
    let html = infoStr.trim();

    // 匹配开头的六神简称（如 "蛇 财卯木" 或 "龙 财 辰土"）
    const lsMatch = html.match(/^([龙雀勾蛇虎玄])\s+(.+)$/);
    let prefix = '';
    if (lsMatch) {
        prefix = `<span class="ls-badge ls-${lsMatch[1]}">${lsMatch[1]}</span>`;
        html = lsMatch[2];
    }

    // 给五行字加上专属颜色
    html = html.replace(/([木火土金水])/g, '<span class="wx-$1">$1</span>');
    return `${prefix}<span>${html}</span>`;
}

// 解析并美化右侧状态/化爻标签
function formatYaoPills(dizhiStr, isHl, hasBian = false) {
    if (!dizhiStr) return '';
    const parts = dizhiStr.split(/[\/·|]+/).map(s => s.trim()).filter(Boolean);
    const pills = [];

    parts.forEach(p => {
        if (p.startsWith('化')) {
            if (hasBian) {
                // 已有右侧变卦列时，仅提取括号内的关键断语（如 回头克/回头生），避免文字重复拥挤
                const paren = p.match(/[（(]([^）)]+)[）)]/);
                if (paren) {
                    const note = paren[1].trim();
                    const isAlert = /破|空|克|刑|墓|绝/.test(note);
                    pills.push(`<span class="yao-pill${isAlert ? ' alert' : ' move-to'}">${note}</span>`);
                }
            } else {
                pills.push(`<span class="yao-pill move-to">→ ${p}</span>`);
            }
            return;
        }
        const isAlert = isHl || /破|空|克|刑|墓|绝|害/.test(p);
        pills.push(`<span class="yao-pill${isAlert ? ' alert' : ''}">${p}</span>`);
    });

    return pills.join('');
}

// 渲染完整卦象面板（本变合一 6 行精准对齐，静卦自适应单栏）
function renderGuaPanel(meta, benGua, bianGua) {
    const cleanBenTitle = benGua ? benGua.name : '';
    const cleanBianTitle = bianGua ? bianGua.name.replace(/^变卦[：:]\s*/, '') : '';
    const hasBian = Boolean(bianGua && Array.isArray(bianGua.lines));

    let boardHtml = '';
    if (hasBian) {
        const rowsHtml = benGua.lines.map((line, idx) => {
            const bLine = bianGua.lines[idx] || {};
            const benBarClass = line.type === 'yin' ? 'yin' : 'yang';
            const bianBarClass = bLine.type === 'yin' ? 'yin' : 'yang';
            const rowMoveClass = line.moving ? ' is-moving' : '';
            const shiClass = line.shi ? ' shi' : '';
            const yingClass = line.ying ? ' ying' : '';
            const transSymbol = line.moving ? (line.type === 'yin' ? '×→' : '○→') : '·';

            return `
            <div class="gua-unified-row${rowMoveClass}" data-row-idx="${idx}">
                <div class="yao-index">${YAO_POS_LABELS[idx] || ''}</div>
                <div class="yao-info">${formatYaoInfo(line.info)}</div>
                <div class="yao-symbol ${benBarClass}">
                    <div class="bar"></div>
                </div>
                <div class="yao-pos${shiClass}${yingClass}">${line.shi ? '世' : (line.ying ? '应' : '')}</div>
                <div class="yao-tags">${formatYaoPills(line.dizhi, line.hl, true)}</div>
                <div class="yao-trans${line.moving ? ' active' : ''}">${transSymbol}</div>
                <div class="yao-bian-symbol ${bianBarClass}">
                    <div class="bar"></div>
                </div>
                <div class="yao-bian-info${line.moving ? ' active' : ''}">${formatYaoInfo(bLine.info)}</div>
            </div>`;
        }).join('');

        boardHtml = `
        <div class="gua-board-wrap">
            <div class="gua-scroll-hint"><i class="ri-arrow-left-right-line"></i> 左右滑动查看完整本变卦</div>
            <div class="gua-board-scroll">
                <div class="gua-board has-bian">
                    <div class="gua-board-head">
                        <div class="gua-head-left">
                            <span class="gua-col-badge">本卦</span>
                            <span class="gua-col-title">${cleanBenTitle}</span>
                        </div>
                        <div class="gua-head-right">
                            <span class="gua-col-badge bian">变卦</span>
                            <span class="gua-col-title">${cleanBianTitle}</span>
                        </div>
                    </div>
                    ${rowsHtml}
                </div>
            </div>
        </div>`;
    } else if (benGua) {
        const rowsHtml = benGua.lines.map((line, idx) => {
            const benBarClass = line.type === 'yin' ? 'yin' : 'yang';
            const rowMoveClass = line.moving ? ' is-moving' : '';
            const shiClass = line.shi ? ' shi' : '';
            const yingClass = line.ying ? ' ying' : '';

            return `
            <div class="gua-unified-row is-static-row${rowMoveClass}" data-row-idx="${idx}">
                <div class="yao-index">${YAO_POS_LABELS[idx] || ''}</div>
                <div class="yao-info">${formatYaoInfo(line.info)}</div>
                <div class="yao-symbol ${benBarClass}">
                    <div class="bar"></div>
                </div>
                <div class="yao-pos${shiClass}${yingClass}">${line.shi ? '世' : (line.ying ? '应' : '')}</div>
                <div class="yao-tags">${formatYaoPills(line.dizhi, line.hl, false)}</div>
            </div>`;
        }).join('');

        boardHtml = `
        <div class="gua-board-wrap">
            <div class="gua-board-scroll">
                <div class="gua-board is-static">
                    <div class="gua-board-head is-static-head">
                        <div class="gua-head-left">
                            <span class="gua-col-badge">静卦</span>
                            <span class="gua-col-title">${cleanBenTitle}</span>
                        </div>
                    </div>
                    ${rowsHtml}
                </div>
            </div>
        </div>`;
    }

    return `
    <div class="gua-panel">
        <div class="gua-meta">
            <div class="gua-meta-item"><i class="ri-time-line"></i><strong>时间</strong><span>${meta.time}</span></div>
            <div class="gua-meta-item"><i class="ri-calendar-2-line"></i><strong>干支</strong><span>${meta.ganzhi}</span></div>
            <div class="gua-meta-item"><i class="ri-blur-off-line"></i><strong>旬空</strong><span>${meta.kongwang}</span></div>
            <div class="gua-meta-item"><i class="ri-sparkling-line"></i><strong>神煞</strong><span>${meta.shensha}</span></div>
        </div>
        ${boardHtml}
    </div>`;
}

// 保留兼容性空函数（统一排盘已自带同行联动）
function bindGuaHoverSync() {}

/* =========================================
   案例渲染引擎 (支持搜索 & 标签筛选)
   ========================================= */
let activeCaseTag = '全部';
let activeCaseQuery = '';

function initCaseFilters() {
    const tagBox = document.getElementById('case-tag-filters');
    const searchInput = document.getElementById('case-search-input');
    if (!tagBox || typeof casesData === 'undefined') return;

    const allTags = ['全部', ...new Set(casesData.flatMap(c => c.tags || []))];
    tagBox.innerHTML = allTags.map(tag =>
        `<button class="filter-chip${tag === activeCaseTag ? ' active' : ''}" data-tag="${tag}">${tag}</button>`
    ).join('');

    tagBox.querySelectorAll('.filter-chip').forEach(btn => {
        btn.addEventListener('click', () => {
            activeCaseTag = btn.dataset.tag;
            tagBox.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b === btn));
            loadCases();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            activeCaseQuery = e.target.value.trim().toLowerCase();
            loadCases();
        });
    }
}

function loadCases() {
    const container = document.getElementById('cases-container');
    const menu = document.getElementById('case-menu');
    if (!container || !menu) return;

    if (typeof casesData === 'undefined' || !casesData) {
        container.innerHTML = '<p style="color:red; text-align:center;">错误：找不到案例数据 (casesData)。请检查 cases-data.js 是否正确引入。</p>';
        return;
    }

    const filtered = casesData.filter(item => {
        const matchTag = activeCaseTag === '全部' || (item.tags && item.tags.includes(activeCaseTag));
        const text = `${item.title} ${item.tags.join(' ')} ${item.meta.question} ${item.meta.background} ${item.gua.ben.name}`.toLowerCase();
        const matchQuery = !activeCaseQuery || text.includes(activeCaseQuery);
        return matchTag && matchQuery;
    });

    container.innerHTML = '';
    menu.innerHTML = '';

    if (filtered.length === 0) {
        container.innerHTML = '<div class="wiki-article"><p style="text-align:center; color:var(--text-secondary);">没有找到匹配的实战案例，换个关键词或标签试试吧。</p></div>';
        return;
    }

    filtered.forEach((item, index) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = `#${item.id}`;
        link.innerText = item.title.split('：')[0];
        link.onclick = (e) => {
            e.preventDefault();
            scrollToId(item.id);
        };
        if (index === 0) link.classList.add('current');
        li.appendChild(link);
        menu.appendChild(li);

        const article = document.createElement('article');
        article.id = item.id;
        article.className = 'wiki-article';

        const tagsHtml = item.tags.map(t => `<span class="tag">${t}</span>`).join(' ');
        const guaHtml = renderGuaPanel(item.meta, item.gua.ben, item.gua.bian);
        const analysisHtml = item.analysis.map(a => `<h4>${a.title}</h4><p>${a.content}</p>`).join('');

        article.innerHTML = `
            <h2>${item.title}</h2>
            <div style="margin-bottom:20px;">${tagsHtml}</div>
            <h3>1. 基础信息与排盘</h3>
            <p><strong>求测与背景：</strong> ${item.meta.question}<br>${item.meta.background}</p>
            ${guaHtml}
            <h3>2. 深度断卦逻辑</h3>
            ${analysisHtml}
            <div class="highlight-box"><strong>大师点拨：</strong><br>${item.tip}</div>
        `;

        container.appendChild(article);
    });

    bindGuaHoverSync(container);
    if (typeof wrapWideTables === 'function') wrapWideTables(container);
    if (typeof updateScrollSpy === 'function') updateScrollSpy();
}

// 滚动监听：侧边栏目录实时同步高亮 + 顶部阅读进度条
let lastActiveSpyId = null;
function updateScrollSpy() {
    const sidebar = document.querySelector('.sidebar');
    const progressBar = document.getElementById('reading-progress-bar');

    // 更新顶部阅读进度条
    if (progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
        progressBar.style.width = `${pct.toFixed(1)}%`;
    }

    if (!sidebar) return;
    const articles = Array.from(document.querySelectorAll('.wiki-article')).filter(a => a.style.display !== 'none');
    if (articles.length === 0) return;

    let activeId = articles[0].id;
    const threshold = 135;
    for (const art of articles) {
        if (art.getBoundingClientRect().top <= threshold) {
            activeId = art.id;
        }
    }

    // 滚动到底部时强制高亮最后一个可见章节
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        activeId = articles[articles.length - 1].id;
    }

    if (activeId !== lastActiveSpyId) {
        lastActiveSpyId = activeId;
        const links = sidebar.querySelectorAll('a');
        links.forEach(a => a.classList.remove('current'));
        const activeLink = sidebar.querySelector(`a[href="#${activeId}"]`);
        if (activeLink) {
            activeLink.classList.add('current');
            activeLink.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }
}

function initScrollSpy() {
    if (!document.querySelector('.sidebar') && !document.getElementById('reading-progress-bar')) return;
    let ticking = false;
    const onScroll = () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                updateScrollSpy();
                ticking = false;
            });
            ticking = true;
        }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScrollSpy();
}

// 知识库目录与内容联动快速过滤
function initWikiSearch() {
    const input = document.getElementById('wiki-search-input');
    if (!input) return;
    const wikiContent = document.querySelector('.wiki-content');

    input.addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        const visibleIds = new Set();
        let visibleCount = 0;

        document.querySelectorAll('.wiki-article').forEach(art => {
            const match = !q || art.innerText.toLowerCase().includes(q);
            art.style.display = match ? '' : 'none';
            if (match) {
                visibleIds.add(art.id);
                visibleCount++;
            }
        });

        // 同步过滤侧边栏对应章节链接
        document.querySelectorAll('.sidebar li').forEach(li => {
            const link = li.querySelector('a[href^="#"]');
            if (!link) return;
            const targetId = link.getAttribute('href').slice(1);
            const matchLink = !q || visibleIds.has(targetId) || link.innerText.toLowerCase().includes(q);
            li.style.display = matchLink ? '' : 'none';
        });

        // 无匹配时给出友好提示
        if (wikiContent) {
            let emptyEl = document.getElementById('wiki-search-empty');
            if (visibleCount === 0) {
                if (!emptyEl) {
                    emptyEl = document.createElement('div');
                    emptyEl.id = 'wiki-search-empty';
                    emptyEl.className = 'wiki-search-empty';
                    emptyEl.textContent = '没有找到匹配的知识点，换个关键词试试（如：纳甲、空亡、用神、伏神、六亲）。';
                    wikiContent.appendChild(emptyEl);
                }
                emptyEl.style.display = '';
            } else if (emptyEl) {
                emptyEl.style.display = 'none';
            }
        }
        lastActiveSpyId = null;
        updateScrollSpy();
    });
}

// 宽表格自动包裹横向滚动容器（移动端防撑破）
function wrapWideTables(scope = document) {
    scope.querySelectorAll('.wiki-content table, .case-content table, .wiki-article table').forEach(tbl => {
        if (tbl.closest('.table-scroll-wrap')) return;
        const wrap = document.createElement('div');
        wrap.className = 'table-scroll-wrap';
        tbl.parentNode.insertBefore(wrap, tbl);
        wrap.appendChild(tbl);
    });
}

// 手机端底部固定导航栏 + 侧边栏目录抽屉
function initMobileUI() {
    wrapWideTables(document);

    // 1. 底部 4-Tab 导航栏
    if (!document.querySelector('.mobile-bottom-nav')) {
        const path = (window.location.pathname || '').split('/').pop() || 'index.html';
        const tabs = [
            { href: 'index.html', icon: 'ri-home-4-line', activeIcon: 'ri-home-4-fill', label: '首页' },
            { href: 'wiki.html', icon: 'ri-book-open-line', activeIcon: 'ri-book-open-fill', label: '知识库' },
            { href: 'cases.html', icon: 'ri-file-list-3-line', activeIcon: 'ri-file-list-3-fill', label: '案例' },
            { href: 'paipan.html', icon: 'ri-compass-3-line', activeIcon: 'ri-compass-3-fill', label: '排盘' }
        ];
        const nav = document.createElement('nav');
        nav.className = 'mobile-bottom-nav';
        nav.setAttribute('aria-label', '移动端主导航');
        nav.innerHTML = tabs.map(t => {
            const isActive = path === t.href || (path === '' && t.href === 'index.html');
            return `<a href="${t.href}" class="mobile-tab${isActive ? ' active' : ''}"><i class="${isActive ? t.activeIcon : t.icon}"></i><span>${t.label}</span></a>`;
        }).join('');
        document.body.appendChild(nav);
    }

    // 2. 知识库 / 案例侧边栏抽屉化
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'mobile-drawer-backdrop';
    document.body.appendChild(backdrop);

    if (!sidebar.querySelector('.mobile-drawer-head')) {
        const drawerTitle = document.getElementById('case-menu') ? '案例目录' : '知识库目录';
        const head = document.createElement('div');
        head.className = 'mobile-drawer-head';
        head.innerHTML = `<span>${drawerTitle}</span><button type="button" class="mobile-drawer-close" aria-label="关闭目录"><i class="ri-close-line"></i></button>`;
        sidebar.insertBefore(head, sidebar.firstChild);
    }

    // 顶栏右侧注入「目录」按钮（紧邻主题切换按钮）
    const navUl = document.querySelector('header nav ul');
    if (navUl && !document.querySelector('.mobile-toc-btn')) {
        const li = document.createElement('li');
        li.className = 'mobile-toc-li';
        li.innerHTML = `<button type="button" class="mobile-toc-btn" aria-label="打开目录"><i class="ri-menu-2-line"></i><span>目录</span></button>`;
        navUl.insertBefore(li, navUl.firstChild);
    }

    // 右下角悬浮快捷「目录」按钮
    let fab = document.querySelector('.mobile-toc-fab');
    if (!fab) {
        fab = document.createElement('button');
        fab.type = 'button';
        fab.className = 'mobile-toc-fab';
        fab.setAttribute('aria-label', '打开目录');
        fab.innerHTML = `<i class="ri-list-check-2"></i><span>目录</span>`;
        document.body.appendChild(fab);
    }

    const openDrawer = () => {
        sidebar.classList.add('is-open');
        backdrop.classList.add('is-open');
        document.body.classList.add('drawer-open');
    };
    const closeDrawer = () => {
        sidebar.classList.remove('is-open');
        backdrop.classList.remove('is-open');
        document.body.classList.remove('drawer-open');
    };
    window.closeMobileDrawer = closeDrawer;

    document.querySelectorAll('.mobile-toc-btn, .mobile-toc-fab').forEach(btn => {
        btn.addEventListener('click', openDrawer);
    });
    backdrop.addEventListener('click', closeDrawer);
    sidebar.querySelector('.mobile-drawer-close')?.addEventListener('click', closeDrawer);
    sidebar.addEventListener('click', (e) => {
        if (e.target.closest('a')) {
            closeDrawer();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sidebar.classList.contains('is-open')) {
            closeDrawer();
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initMobileUI();
    initWikiSearch();
    initScrollSpy();
});
