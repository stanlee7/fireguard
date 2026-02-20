// ============================================
// FireGuard - 리포트 생성
// ============================================

const Report = (() => {
    function render() {
        const stats = Store.getStats();
        const exts = Store.getExtinguishers();
        const inspections = Store.getInspections();
        const today = new Date().toISOString().split('T')[0];
        const container = document.getElementById('main-content');

        // 건물별 점검 완료율
        const buildingStats = {};
        exts.forEach(e => {
            const bld = e.building || '미지정';
            if (!buildingStats[bld]) buildingStats[bld] = { total: 0, inspected: 0 };
            buildingStats[bld].total++;
            const hasRecent = inspections.some(ins => {
                const insDate = new Date(ins.date);
                const sixMonthsAgo = new Date();
                sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
                return ins.extinguisherId === e.id && insDate >= sixMonthsAgo;
            });
            if (hasRecent) buildingStats[bld].inspected++;
        });

        // 교체 필요 소화기
        const needReplace = exts.filter(e => {
            const status = Store.getStatus(e);
            return status === 'danger';
        });

        // 수리 필요 소화기 (최근 점검에서 수리필요 판정)
        const needRepair = exts.filter(e => {
            const ins = Store.getInspectionsByExtinguisher(e.id);
            return ins.length > 0 && (ins[0].result === '수리필요' || ins[0].result === '교체필요');
        });

        container.innerHTML = `
      <div class="page-header">
        <h1>📄 점검 리포트</h1>
        <button class="btn btn-primary" onclick="Report.print()">
          🖨️ 인쇄 / PDF 저장
        </button>
      </div>

      <div id="report-content" class="report-content">
        <div class="report-head">
          <div class="report-logo">🔥 FireGuard</div>
          <h2>소화기 관리 현황 리포트</h2>
          <p class="report-date">작성일: ${today}</p>
        </div>

        <div class="report-section">
          <h3>1. 전체 현황 요약</h3>
          <div class="report-stats">
            <div class="report-stat">
              <span class="rs-number">${stats.total}</span>
              <span class="rs-label">전체</span>
            </div>
            <div class="report-stat rs-normal">
              <span class="rs-number">${stats.normal}</span>
              <span class="rs-label">정상</span>
            </div>
            <div class="report-stat rs-warning">
              <span class="rs-number">${stats.warning}</span>
              <span class="rs-label">주의</span>
            </div>
            <div class="report-stat rs-danger">
              <span class="rs-number">${stats.danger}</span>
              <span class="rs-label">위험</span>
            </div>
          </div>
          <p class="report-summary">
            전체 <strong>${stats.total}개</strong> 소화기 중 
            <strong class="text-normal">${stats.normal}개</strong>가 정상, 
            <strong class="text-warning">${stats.warning}개</strong>가 주의(30일 이내 만료), 
            <strong class="text-danger">${stats.danger}개</strong>가 위험(만료됨) 상태입니다.
          </p>
        </div>

        <div class="report-section">
          <h3>2. 건물별 점검 완료율 (최근 6개월)</h3>
          <table class="report-table">
            <thead>
              <tr>
                <th>건물</th>
                <th>전체 수량</th>
                <th>점검 완료</th>
                <th>완료율</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(buildingStats).map(([bld, s]) => {
            const rate = s.total > 0 ? Math.round(s.inspected / s.total * 100) : 0;
            return `
                  <tr>
                    <td><strong>${bld}</strong></td>
                    <td>${s.total}개</td>
                    <td>${s.inspected}개</td>
                    <td>
                      <div class="progress-bar">
                        <div class="progress-fill" style="width:${rate}%"></div>
                        <span class="progress-text">${rate}%</span>
                      </div>
                    </td>
                    <td>${rate >= 80 ? '🟢 양호' : rate >= 50 ? '🟡 보통' : '🔴 미흡'}</td>
                  </tr>
                `;
        }).join('')}
            </tbody>
          </table>
        </div>

        ${needReplace.length > 0 ? `
        <div class="report-section">
          <h3>3. 교체 필요 소화기 (만료)</h3>
          <table class="report-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>종류</th>
                <th>건물/층</th>
                <th>위치</th>
                <th>유통기한</th>
                <th>경과일</th>
              </tr>
            </thead>
            <tbody>
              ${needReplace.map(e => {
            const overDays = Math.abs(Math.ceil((new Date(e.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)));
            return `
                  <tr class="row-danger">
                    <td>${e.id}</td>
                    <td>${e.type}</td>
                    <td>${e.building} ${e.floor}</td>
                    <td>${e.location}</td>
                    <td>${e.expiryDate}</td>
                    <td class="text-danger">${overDays}일 초과</td>
                  </tr>
                `;
        }).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${needRepair.length > 0 ? `
        <div class="report-section">
          <h3>${needReplace.length > 0 ? '4' : '3'}. 수리/교체 권고 소화기</h3>
          <table class="report-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>건물/층</th>
                <th>위치</th>
                <th>최근 점검일</th>
                <th>결과</th>
                <th>비고</th>
              </tr>
            </thead>
            <tbody>
              ${needRepair.map(e => {
            const ins = Store.getInspectionsByExtinguisher(e.id)[0];
            return `
                  <tr class="row-warning">
                    <td>${e.id}</td>
                    <td>${e.building} ${e.floor}</td>
                    <td>${e.location}</td>
                    <td>${ins.date}</td>
                    <td><span class="result-badge-${ins.result === '수리필요' ? 'warn' : 'bad'}">${ins.result}</span></td>
                    <td>${ins.notes}</td>
                  </tr>
                `;
        }).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        <div class="report-section">
          <h3>${needReplace.length > 0 && needRepair.length > 0 ? '5' : needReplace.length > 0 || needRepair.length > 0 ? '4' : '3'}. 종류별 현황</h3>
          <div class="report-type-grid">
            ${Object.entries(stats.typeMap).map(([type, count]) => `
              <div class="type-card">
                <span class="type-icon">${type === 'CO2' ? '🧊' : type === '포말' ? '🫧' : type === '할론' ? '💨' : '🧯'}</span>
                <span class="type-name">${type}</span>
                <span class="type-count">${count}개</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="report-footer">
          <p>FireGuard 소화기 관리 시스템 | 자동 생성 리포트</p>
          <p>본 리포트는 ${today} 기준으로 작성되었습니다.</p>
        </div>
      </div>
    `;
    }

    function print() {
        window.print();
    }

    return { render, print };
})();
