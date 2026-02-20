// ============================================
// FireGuard - 데이터 저장소 (localStorage)
// ============================================

const Store = (() => {
    const KEYS = {
        extinguishers: 'fireguard_extinguishers',
        inspections: 'fireguard_inspections',
        settings: 'fireguard_settings'
    };

    // --- 유틸리티 ---
    function generateId(prefix) {
        const now = new Date();
        const dateStr = now.getFullYear().toString() +
            String(now.getMonth() + 1).padStart(2, '0') +
            String(now.getDate()).padStart(2, '0');
        const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
        return `${prefix}-${dateStr}-${rand}`;
    }

    function load(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : [];
        } catch {
            return [];
        }
    }

    function save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    // --- 소화기 CRUD ---
    function getExtinguishers() {
        return load(KEYS.extinguishers);
    }

    function getExtinguisher(id) {
        return getExtinguishers().find(e => e.id === id) || null;
    }

    function addExtinguisher(data) {
        const list = getExtinguishers();
        const ext = {
            id: generateId('FE'),
            type: data.type || '분말',
            capacity: data.capacity || '',
            manufacturer: data.manufacturer || '',
            model: data.model || '',
            building: data.building || '',
            floor: data.floor || '',
            location: data.location || '',
            manufacturedDate: data.manufacturedDate || '',
            expiryDate: data.expiryDate || '',
            installedDate: data.installedDate || '',
            createdAt: new Date().toISOString()
        };
        list.push(ext);
        save(KEYS.extinguishers, list);
        return ext;
    }

    function updateExtinguisher(id, data) {
        const list = getExtinguishers();
        const idx = list.findIndex(e => e.id === id);
        if (idx === -1) return null;
        list[idx] = { ...list[idx], ...data, id };
        save(KEYS.extinguishers, list);
        return list[idx];
    }

    function deleteExtinguisher(id) {
        let list = getExtinguishers();
        list = list.filter(e => e.id !== id);
        save(KEYS.extinguishers, list);
        // 관련 점검 기록도 삭제
        let inspections = getInspections();
        inspections = inspections.filter(i => i.extinguisherId !== id);
        save(KEYS.inspections, inspections);
    }

    // --- 점검 기록 CRUD ---
    function getInspections() {
        return load(KEYS.inspections);
    }

    function getInspectionsByExtinguisher(extinguisherId) {
        return getInspections()
            .filter(i => i.extinguisherId === extinguisherId)
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    function addInspection(data) {
        const list = getInspections();
        const ins = {
            id: generateId('INS'),
            extinguisherId: data.extinguisherId,
            date: data.date || new Date().toISOString().split('T')[0],
            inspector: data.inspector || '',
            type: data.type || '정기점검',
            result: data.result || '정상',
            notes: data.notes || '',
            createdAt: new Date().toISOString()
        };
        list.push(ins);
        save(KEYS.inspections, list);
        return ins;
    }

    function deleteInspection(id) {
        let list = getInspections();
        list = list.filter(i => i.id !== id);
        save(KEYS.inspections, list);
    }

    // --- 상태 계산 ---
    function getStatus(extinguisher) {
        if (!extinguisher.expiryDate) return 'unknown';
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const expiry = new Date(extinguisher.expiryDate);
        const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return 'danger';
        if (diffDays <= 30) return 'warning';
        return 'normal';
    }

    function getStatusLabel(status) {
        const labels = {
            normal: '정상',
            warning: '주의',
            danger: '위험',
            unknown: '미확인'
        };
        return labels[status] || '미확인';
    }

    function getStatusEmoji(status) {
        const emojis = {
            normal: '🟢',
            warning: '🟡',
            danger: '🔴',
            unknown: '⚪'
        };
        return emojis[status] || '⚪';
    }

    // --- 통계 ---
    function getStats() {
        const exts = getExtinguishers();
        const inspections = getInspections();
        const statuses = exts.map(e => getStatus(e));

        const total = exts.length;
        const normal = statuses.filter(s => s === 'normal').length;
        const warning = statuses.filter(s => s === 'warning').length;
        const danger = statuses.filter(s => s === 'danger').length;

        // 건물별 분포
        const buildingMap = {};
        exts.forEach(e => {
            const key = e.building || '미지정';
            buildingMap[key] = (buildingMap[key] || 0) + 1;
        });

        // 종류별 분포
        const typeMap = {};
        exts.forEach(e => {
            const key = e.type || '미분류';
            typeMap[key] = (typeMap[key] || 0) + 1;
        });

        // 월별 점검 수 (최근 6개월)
        const monthlyInspections = {};
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            monthlyInspections[key] = 0;
        }
        inspections.forEach(ins => {
            const key = ins.date.substring(0, 7);
            if (monthlyInspections.hasOwnProperty(key)) {
                monthlyInspections[key]++;
            }
        });

        // 곧 만료되는 소화기 (30일 이내)
        const expiringSoon = exts
            .filter(e => {
                const s = getStatus(e);
                return s === 'warning' || s === 'danger';
            })
            .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));

        return {
            total, normal, warning, danger,
            buildingMap, typeMap, monthlyInspections,
            expiringSoon, inspectionCount: inspections.length
        };
    }

    // --- 샘플 데이터 ---
    function loadSampleData() {
        if (getExtinguishers().length > 0) return;

        const samples = [
            { type: '분말', capacity: '3.3kg', manufacturer: '한국소방', model: 'ABC-3', building: '본관', floor: '1F', location: '로비 좌측', manufacturedDate: '2023-06-15', expiryDate: '2026-06-15', installedDate: '2023-07-01' },
            { type: '분말', capacity: '3.3kg', manufacturer: '한국소방', model: 'ABC-3', building: '본관', floor: '2F', location: '복도 중앙', manufacturedDate: '2023-06-15', expiryDate: '2026-06-15', installedDate: '2023-07-01' },
            { type: 'CO2', capacity: '5kg', manufacturer: '세이프코리아', model: 'CO2-5', building: '본관', floor: '3F', location: '서버실 입구', manufacturedDate: '2024-01-10', expiryDate: '2027-01-10', installedDate: '2024-02-01' },
            { type: '분말', capacity: '3.3kg', manufacturer: '한국소방', model: 'ABC-3', building: '별관', floor: '1F', location: '주차장 출입구', manufacturedDate: '2022-03-20', expiryDate: '2025-03-20', installedDate: '2022-04-01' },
            { type: '포말', capacity: '6L', manufacturer: '대한소방', model: 'FOAM-6', building: '별관', floor: '2F', location: '식당 옆', manufacturedDate: '2024-05-01', expiryDate: '2027-05-01', installedDate: '2024-05-15' },
            { type: '분말', capacity: '3.3kg', manufacturer: '한국소방', model: 'ABC-3', building: '별관', floor: '3F', location: '회의실 앞', manufacturedDate: '2023-11-01', expiryDate: '2026-03-01', installedDate: '2023-12-01' },
            { type: 'CO2', capacity: '3kg', manufacturer: '세이프코리아', model: 'CO2-3', building: '기숙사', floor: '1F', location: '현관 우측', manufacturedDate: '2024-08-01', expiryDate: '2027-08-01', installedDate: '2024-08-15' },
            { type: '분말', capacity: '3.3kg', manufacturer: '한국소방', model: 'ABC-3', building: '기숙사', floor: '2F', location: '계단 옆', manufacturedDate: '2023-04-10', expiryDate: '2026-04-10', installedDate: '2023-05-01' },
        ];

        const extIds = [];
        samples.forEach(s => {
            const ext = addExtinguisher(s);
            extIds.push(ext.id);
        });

        // 샘플 점검 기록
        const inspectionSamples = [
            { extinguisherId: extIds[0], date: '2025-07-15', inspector: '김철수', type: '정기점검', result: '정상', notes: '압력게이지 정상, 외관 양호' },
            { extinguisherId: extIds[0], date: '2026-01-20', inspector: '이영희', type: '정기점검', result: '정상', notes: '정상 작동 확인' },
            { extinguisherId: extIds[1], date: '2025-12-10', inspector: '김철수', type: '외관점검', result: '정상', notes: '외관 이상 없음' },
            { extinguisherId: extIds[2], date: '2026-01-05', inspector: '박민수', type: '기능점검', result: '정상', notes: 'CO2 충전량 적정' },
            { extinguisherId: extIds[3], date: '2025-06-01', inspector: '김철수', type: '정기점검', result: '교체필요', notes: '유통기한 임박, 교체 권고' },
            { extinguisherId: extIds[4], date: '2026-02-01', inspector: '이영희', type: '정기점검', result: '정상', notes: '포말액 상태 양호' },
            { extinguisherId: extIds[5], date: '2025-11-15', inspector: '박민수', type: '정기점검', result: '수리필요', notes: '안전핀 헐거움, 수리 필요' },
            { extinguisherId: extIds[6], date: '2026-02-10', inspector: '김철수', type: '정기점검', result: '정상', notes: '정상' },
        ];

        inspectionSamples.forEach(s => addInspection(s));
    }

    return {
        getExtinguishers, getExtinguisher, addExtinguisher, updateExtinguisher, deleteExtinguisher,
        getInspections, getInspectionsByExtinguisher, addInspection, deleteInspection,
        getStatus, getStatusLabel, getStatusEmoji, getStats, loadSampleData, generateId
    };
})();
