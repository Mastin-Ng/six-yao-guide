// 主题切换逻辑
function initTheme() {
    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (!toggleBtn) return;
    
    const icon = toggleBtn.querySelector('i');
    
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.documentElement.setAttribute('data-theme', 'dark');
        icon.className = 'ri-sun-line';
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        icon.className = 'ri-moon-line';
    }

    toggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        icon.className = newTheme === 'dark' ? 'ri-sun-line' : 'ri-moon-line';
    });
}

// 平滑滚动
function scrollToId(id) {
    const element = document.getElementById(id);
    if (element) {
        const headerOffset = 80;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
            top: offsetPosition,
            behavior: "smooth"
        });
        
        const links = document.querySelectorAll('.sidebar a');
        links.forEach(a => a.classList.remove('current'));
        // 尝试高亮对应的链接
        const currentLink = document.querySelector(`.sidebar a[onclick*="${id}"]`);
        if(currentLink) currentLink.classList.add('current');
    }
}

/* =========================================
   案例渲染引擎 (Cases Engine)
   ========================================= */

function loadCases() {
    const container = document.getElementById('cases-container');
    const menu = document.getElementById('case-menu');
    
    // 检查容器是否存在
    if (!container || !menu) return;

    // 检查数据源是否存在 (来自 cases-data.js)
    if (typeof casesData === 'undefined' || !casesData) {
        container.innerHTML = '<p style="color:red; text-align:center;">错误：找不到案例数据 (casesData)。请检查 cases-data.js 是否正确引入。</p>';
        return;
    }

    container.innerHTML = ''; // 清空内容
    menu.innerHTML = '';      // 清空目录

    // 开始渲染
    casesData.forEach((item, index) => {
        // 1. 生成左侧目录
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = `#${item.id}`;
        link.innerText = item.title.split('：')[0]; // 简略标题
        link.onclick = (e) => {
            e.preventDefault();
            scrollToId(item.id);
        };
        if(index === 0) link.classList.add('current');
        li.appendChild(link);
        menu.appendChild(li);

        // 2. 生成右侧内容
        const article = document.createElement('article');
        article.id = item.id;
        article.className = 'wiki-article';

        // 标题与标签
        let tagsHtml = item.tags.map(t => `<span class="tag">${t}</span>`).join(' ');
        
        // 基础信息
        let metaHtml = `
            <p><strong>求测与背景：</strong> ${item.meta.question}<br>${item.meta.background}</p>
            <div class="gua-panel">
                <div class="gua-meta">
                    <div class="gua-meta-item"><strong>时间：</strong>${item.meta.time}</div>
                    <div class="gua-meta-item"><strong>干支：</strong>${item.meta.ganzhi}</div>
                    <div class="gua-meta-item"><strong>旬空：</strong>${item.meta.kongwang}</div>
                    <div class="gua-meta-item"><strong>神煞：</strong>${item.meta.shensha}</div>
                </div>
                <div class="gua-body">
                    ${renderGuaColumn(item.gua.ben, '本卦')}
                    ${renderGuaColumn(item.gua.bian, '变卦')}
                </div>
            </div>
        `;

        // 深度断卦
        let analysisHtml = item.analysis.map(a => `
            <h4>${a.title}</h4>
            <p>${a.content}</p>
        `).join('');

        // 组合HTML
        article.innerHTML = `
            <h2>${item.title}</h2>
            <div style="margin-bottom:20px;">${tagsHtml}</div>
            <h3>1. 基础信息与排盘</h3>
            ${metaHtml}
            <h3>2. 深度断卦逻辑</h3>
            ${analysisHtml}
            <div class="highlight-box"><strong>大师点拨：</strong><br>${item.tip}</div>
        `;

        container.appendChild(article);
    });
}

// 辅助函数：渲染单列卦象
function renderGuaColumn(guaData, labelPrefix) {
    if (!guaData) return '';
    
    let linesHtml = guaData.lines.map(line => {
        const isYin = line.type === 'yin';
        const barClass = isYin ? 'yin' : 'yang';
        const moveClass = line.moving ? ' moving' : '';
        const shiClass = line.shi ? ' shi' : '';
        const yingClass = line.ying ? ' ying' : '';
        const hlClass = line.hl ? ' hl' : ''; // 高亮地支
        
        return `
        <div class="yao-row">
            <div class="yao-info">${line.info || ''}</div>
            <div class="yao-symbol ${barClass}${moveClass}">
                <div class="bar"></div>
            </div>
            <div class="yao-pos${shiClass}${yingClass}">${line.shi ? '世' : (line.ying ? '应' : '')}</div>
            <div class="yao-dizhi${hlClass}">${line.dizhi || ''}</div>
        </div>`;
    }).join('');

    return `
    <div class="gua-column">
        <div class="gua-col-title">${guaData.name}</div>
        ${linesHtml}
    </div>`;
}

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
});