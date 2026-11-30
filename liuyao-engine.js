/**
 * 景言易学 · 京房纳甲六爻排盘引擎
 * 包含：64卦推演、八宫世应、纳甲地支、六亲、六神、干支历与旬空计算
 */

const LiuYaoEngine = (() => {
    const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
    const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

    const DIZHI_WUXING = {
        '子': '水', '丑': '土', '寅': '木', '卯': '木',
        '辰': '土', '巳': '火', '午': '火', '未': '土',
        '申': '金', '酉': '金', '戌': '土', '亥': '水'
    };

    // 五行生克关系：A 对 B
    const WUXING_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
    const WUXING_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };

    // 八经卦定义（二进制：初爻到上爻，1为阳，0为阴）
    const BAGUA = {
        '111': { name: '乾', nature: '天', wuxing: '金', inner: ['子', '寅', '辰'], outer: ['午', '申', '戌'] },
        '110': { name: '兑', nature: '泽', wuxing: '金', inner: ['巳', '卯', '丑'], outer: ['亥', '酉', '未'] },
        '101': { name: '离', nature: '火', wuxing: '火', inner: ['卯', '丑', '亥'], outer: ['酉', '未', '巳'] },
        '100': { name: '震', nature: '雷', wuxing: '木', inner: ['子', '寅', '辰'], outer: ['午', '申', '戌'] },
        '011': { name: '巽', nature: '风', wuxing: '木', inner: ['丑', '亥', '酉'], outer: ['未', '巳', '卯'] },
        '010': { name: '坎', nature: '水', wuxing: '水', inner: ['寅', '辰', '午'], outer: ['申', '戌', '子'] },
        '001': { name: '艮', nature: '山', wuxing: '土', inner: ['辰', '午', '申'], outer: ['戌', '子', '寅'] },
        '000': { name: '坤', nature: '地', wuxing: '土', inner: ['未', '巳', '卯'], outer: ['丑', '亥', '酉'] }
    };

    // 64卦名称表（键为：下卦3位 + 上卦3位，初爻到上爻）
    const HEXAGRAM_NAMES = {
        '111111': '乾为天', '011111': '天风姤', '001111': '天山遁', '000111': '天地否',
        '000011': '风地观', '000001': '山地剥', '000101': '火地晋', '111101': '火天大有',
        '010010': '坎为水', '110010': '水泽节', '100010': '水雷屯', '101010': '水火既济',
        '101110': '泽火革', '101100': '雷火丰', '101000': '地火明夷', '010000': '地水师',
        '001001': '艮为山', '101001': '山火贲', '111001': '山天大畜', '110001': '山泽损',
        '110101': '火泽睽', '110111': '天泽履', '110011': '风泽中孚', '001011': '风山渐',
        '100100': '震为雷', '000100': '雷地豫', '010100': '雷水解', '011100': '雷风恒',
        '011000': '地风升', '011010': '水风井', '011110': '泽风大过', '100110': '泽雷随',
        '011011': '巽为风', '111011': '风天小畜', '101011': '风火家人', '100011': '风雷益',
        '100111': '天雷无妄', '100101': '火雷噬嗑', '100001': '山雷颐', '011001': '山风蛊',
        '101101': '离为火', '001101': '火山旅', '011101': '火风鼎', '010101': '火水未济',
        '010001': '山水蒙', '010011': '风水涣', '010111': '天水讼', '101111': '天火同人',
        '000000': '坤为地', '100000': '地雷复', '110000': '地泽临', '111000': '地天泰',
        '111100': '雷天大壮', '111110': '泽天夬', '111010': '水天需', '000010': '水地比',
        '110110': '兑为泽', '010110': '泽水困', '000110': '泽地萃', '001110': '泽山咸',
        '001010': '水山蹇', '001000': '地山谦', '001100': '雷山小过', '110100': '雷泽归妹'
    };

    // 六合卦列表
    const LIUHE_GUA = new Set(['天地否', '地天泰', '水泽节', '泽水困', '山火贲', '火山旅', '雷地豫', '地雷复']);
    // 六冲卦列表（八纯卦 + 无妄、大壮）
    const LIUCHONG_GUA = new Set(['乾为天', '坤为地', '震为雷', '巽为风', '坎为水', '离为火', '艮为山', '兑为泽', '天雷无妄', '雷天大壮']);

    // 自动构建八宫索引（宫名、五行、世爻、应爻、特殊属性）
    const PALACE_MAP = {};
    const flipBit = (str, idx) => str.slice(0, idx) + (str[idx] === '1' ? '0' : '1') + str.slice(idx + 1);

    Object.entries(BAGUA).forEach(([tri, info]) => {
        const base = tri + tri; // 本宫六爻
        const steps = [
            { code: base, shi: 6, ying: 3, special: '' },
            { code: flipBit(base, 0), shi: 1, ying: 4, special: '' },
            { code: flipBit(flipBit(base, 0), 1), shi: 2, ying: 5, special: '' },
            { code: flipBit(flipBit(flipBit(base, 0), 1), 2), shi: 3, ying: 6, special: '' },
            { code: flipBit(flipBit(flipBit(flipBit(base, 0), 1), 2), 3), shi: 4, ying: 1, special: '' },
            { code: flipBit(flipBit(flipBit(flipBit(flipBit(base, 0), 1), 2), 3), 4), shi: 5, ying: 2, special: '' },
        ];
        const fiveCode = steps[5].code;
        const youhun = flipBit(fiveCode, 3); // 游魂：四爻变回
        const guihun = tri + youhun.slice(3); // 归魂：内卦变回本宫
        steps.push({ code: youhun, shi: 4, ying: 1, special: '游魂' });
        steps.push({ code: guihun, shi: 3, ying: 6, special: '归魂' });

        steps.forEach(s => {
            PALACE_MAP[s.code] = {
                palace: info.name + '宫',
                wuxing: info.wuxing,
                shi: s.shi,
                ying: s.ying,
                special: s.special
            };
        });
    });

    // 计算六亲
    function getLiuQin(palaceWx, yaoWx) {
        if (palaceWx === yaoWx) return '兄弟';
        if (WUXING_SHENG[palaceWx] === yaoWx) return '子孙';
        if (WUXING_SHENG[yaoWx] === palaceWx) return '父母';
        if (WUXING_KE[palaceWx] === yaoWx) return '妻财';
        if (WUXING_KE[yaoWx] === palaceWx) return '官鬼';
        return '兄弟';
    }

    // 根据日干获取六神（从初爻到上爻）
    function getLiuShen(dayGan) {
        const order = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
        const startMap = {
            '甲': 0, '乙': 0,
            '丙': 1, '丁': 1,
            '戊': 2, '己': 3,
            '庚': 4, '辛': 4,
            '壬': 5, '癸': 5
        };
        const start = startMap[dayGan] ?? 0;
        return Array.from({ length: 6 }, (_, i) => order[(start + i) % 6]);
    }

    // 计算旬空
    function getKongWang(ganIdx, zhiIdx) {
        // 旬首地支 = (zhiIdx - ganIdx + 12) % 12，空亡为其前两位
        const xunStart = (zhiIdx - ganIdx + 12) % 12;
        const k1 = DIZHI[(xunStart + 10) % 12];
        const k2 = DIZHI[(xunStart + 11) % 12];
        return k1 + k2;
    }

    // 简易公历转干支历（精确日柱 + 近似月/年/时柱，满足日常起卦需求）
    function getGanZhiDate(date = new Date()) {
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();

        // 1. 年干支（简化以立春2月4日为界）
        const adjYear = (month < 2 || (month === 2 && day < 4)) ? year - 1 : year;
        const yearGanIdx = (adjYear - 4) % 10;
        const yearZhiIdx = (adjYear - 4) % 12;

        // 2. 月干支（简化按节气近似日界）
        const jieqiDays = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];
        let solarMonth = month - 1; // 0=寅月(2月) ...
        if (day < jieqiDays[month - 1]) solarMonth -= 1;
        if (solarMonth < 1) solarMonth += 12;
        // 寅月为1，地支索引 = (solarMonth + 1) % 12
        const monthZhiIdx = (solarMonth + 1) % 12;
        // 五虎遁：甲己之年丙作首
        const monthGanStart = ((yearGanIdx % 5) * 2 + 2) % 10;
        const monthGanIdx = (monthGanStart + (solarMonth - 1)) % 10;

        // 3. 日干支（基准：2000-01-01 为 戊午日，干4 支6）
        const baseUtc = Date.UTC(2000, 0, 1);
        const curUtc = Date.UTC(year, month - 1, day);
        const diffDays = Math.floor((curUtc - baseUtc) / 86400000);
        const dayGanIdx = ((4 + diffDays) % 10 + 10) % 10;
        const dayZhiIdx = ((6 + diffDays) % 12 + 12) % 12;

        // 4. 时干支（五鼠遁）
        const hourZhiIdx = Math.floor(((hour + 1) % 24) / 2);
        const hourGanStart = ((dayGanIdx % 5) * 2) % 10;
        const hourGanIdx = (hourGanStart + hourZhiIdx) % 10;

        const dayGan = TIANGAN[dayGanIdx];
        const dayZhi = DIZHI[dayZhiIdx];
        const monthZhi = DIZHI[monthZhiIdx];
        const kongwang = getKongWang(dayGanIdx, dayZhiIdx);

        // 常用神煞：月破、驿马、桃花
        const yuepo = DIZHI[(monthZhiIdx + 6) % 12];
        const yimaMap = { '申': '寅', '子': '寅', '辰': '寅', '寅': '申', '午': '申', '戌': '申', '亥': '巳', '卯': '巳', '未': '巳', '巳': '亥', '酉': '亥', '丑': '亥' };
        const taohuaMap = { '申': '酉', '子': '酉', '辰': '酉', '寅': '卯', '午': '卯', '戌': '卯', '亥': '子', '卯': '子', '未': '子', '巳': '午', '酉': '午', '丑': '午' };

        const pad = n => String(n).padStart(2, '0');
        return {
            timeStr: `${year}年${pad(month)}月${pad(day)}日 ${pad(hour)}:${pad(date.getMinutes())}`,
            ganzhiStr: `${TIANGAN[yearGanIdx]}${DIZHI[yearZhiIdx]}年 ${TIANGAN[monthGanIdx]}${monthZhi}月 ${dayGan}${dayZhi}日 ${TIANGAN[hourGanIdx]}${DIZHI[hourZhiIdx]}时`,
            dayGan,
            dayZhi,
            monthZhi,
            kongwang,
            yuepo,
            shenshaStr: `月破:${yuepo} | 桃花:${taohuaMap[dayZhi]} | 驿马:${yimaMap[dayZhi]}`
        };
    }

    /**
     * 核心排盘函数
     * @param {number[]} yaoValues 长度6的数组（初爻到上爻）：6=老阴(阴动), 7=少阳(阳静), 8=少阴(阴静), 9=老阳(阳动)
     * @param {Date} date 起卦时间
     */
    function castHexagram(yaoValues, date = new Date()) {
        const gz = getGanZhiDate(date);
        // 本卦与变卦二进制（初爻到上爻）
        const benBits = yaoValues.map(v => (v === 7 || v === 9) ? '1' : '0').join('');
        const bianBits = yaoValues.map(v => {
            if (v === 9) return '0'; // 老阳变阴
            if (v === 6) return '1'; // 老阴变阳
            return v === 7 ? '1' : '0';
        }).join('');

        const hasMoving = yaoValues.some(v => v === 6 || v === 9);
        const benPalace = PALACE_MAP[benBits];
        const bianPalace = PALACE_MAP[bianBits];
        const benName = HEXAGRAM_NAMES[benBits] || '未知卦';
        const bianName = HEXAGRAM_NAMES[bianBits] || '未知卦';

        const benInner = BAGUA[benBits.slice(0, 3)].inner;
        const benOuter = BAGUA[benBits.slice(3, 6)].outer;
        const benZhis = [...benInner, ...benOuter];

        const bianInner = BAGUA[bianBits.slice(0, 3)].inner;
        const bianOuter = BAGUA[bianBits.slice(3, 6)].outer;
        const bianZhis = [...bianInner, ...bianOuter];

        const liushen = getLiuShen(gz.dayGan); // 初爻到上爻

        // 构建本卦与变卦爻列表（输出顺序：上爻[5] -> 初爻[0]）
        const benLines = [];
        const bianLines = [];

        for (let i = 5; i >= 0; i--) {
            const val = yaoValues[i];
            const isYang = val === 7 || val === 9;
            const isMoving = val === 6 || val === 9;
            const zhi = benZhis[i];
            const wx = DIZHI_WUXING[zhi];
            const lq = getLiuQin(benPalace.wuxing, wx);
            const lsShort = liushen[i].slice(0, 1); // 青/朱/勾/螣/白/玄 -> 用常规简称
            const lsAlias = { '青龙': '龙', '朱雀': '雀', '勾陈': '勾', '螣蛇': '蛇', '白虎': '虎', '玄武': '玄' }[liushen[i]];

            const badges = [];
            if (gz.kongwang.includes(zhi)) badges.push('旬空');
            if (zhi === gz.yuepo) badges.push('月破');
            if (zhi === gz.dayZhi) badges.push('临日建');

            const bZhi = bianZhis[i];
            const bWx = DIZHI_WUXING[bZhi];
            const bLq = getLiuQin(benPalace.wuxing, bWx); // 变爻六亲依本卦宫五行定

            let extraNote = badges.join('/');
            if (isMoving) {
                extraNote = `化${bLq}${bZhi}${bWx}` + (extraNote ? ` · ${extraNote}` : '');
            }

            benLines.push({
                pos: i + 1,
                info: `${lsAlias} ${lq.slice(0, 1)} ${zhi}${wx}`,
                liushen: liushen[i],
                liuqin: lq,
                zhi,
                wuxing: wx,
                type: isYang ? 'yang' : 'yin',
                moving: isMoving,
                shi: benPalace.shi === i + 1,
                ying: benPalace.ying === i + 1,
                hl: badges.length > 0,
                dizhi: extraNote
            });

            bianLines.push({
                pos: i + 1,
                info: `${bLq}${bZhi}${bWx}`,
                liuqin: bLq,
                zhi: bZhi,
                wuxing: bWx,
                type: bianBits[i] === '1' ? 'yang' : 'yin',
                moving: isMoving
            });
        }

        const getGuaTags = (name, palaceInfo) => {
            const tags = [palaceInfo.palace];
            if (palaceInfo.special) tags.push(palaceInfo.special);
            if (LIUHE_GUA.has(name)) tags.push('六合');
            if (LIUCHONG_GUA.has(name)) tags.push('六冲');
            return tags.join(' · ');
        };

        return {
            meta: {
                time: gz.timeStr,
                ganzhi: gz.ganzhiStr,
                kongwang: gz.kongwang,
                shensha: gz.shenshaStr
            },
            hasMoving,
            ben: {
                name: `${benName} (${getGuaTags(benName, benPalace)})`,
                rawName: benName,
                lines: benLines
            },
            bian: hasMoving ? {
                name: `变卦：${bianName} (${getGuaTags(bianName, bianPalace)})`,
                rawName: bianName,
                lines: bianLines
            } : null
        };
    }

    return { castHexagram, getGanZhiDate };
})();
