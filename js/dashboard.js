// ============================================
// FireGuard - 대시보드
// ============================================

const Dashboard = (() => {
  function render() {
    const stats = Store.getStats();
    const container = document.getElementById('main-content');

    container.innerHTML = `
      <div class="page-header">
        <h1>대시보드</h1>
        <p class="page-desc">소화기 관리 현황을 한눈에 확인하세요</p>
      </div>

      <div class="stats-grid">
        <div class="stat-card stat-total">
          <div class="stat-icon">🧯</div>
          <div class="stat-info">
            <span class="stat-number">${stats.total}</span>
            <span class="stat-label">전체 소화기</span>
          </div>
        </div>
        <div class="stat-card stat-normal">
          <div class="stat-icon">🟢</div>
          <div class="stat-info">
            <span class="stat-number">${stats.normal}</span>
            <span class="stat-label">정상</span>
          </div>
        </div>
        <div class="stat-card stat-warning">
          <div class="stat-icon">🟡</div>
          <div class="stat-info">
            <span class="stat-number">${stats.warning}</span>
            <span class="stat-label">주의</span>
          </div>
        </div>
        <div class="stat-card stat-danger">
          <div class="stat-icon">🔴</div>
          <div class="stat-info">
            <span class="stat-number">${stats.danger}</span>
            <span class="stat-label">위험</span>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="card chart-card">
          <h3 class="card-title">📊 월별 점검 현황</h3>
          <div class="chart-container">
            <canvas id="monthly-chart"></canvas>
          </div>
        </div>

        <div class="card chart-card">
          <h3 class="card-title">🏢 건물별 분포</h3>
          <div class="chart-container">
            <canvas id="building-chart"></canvas>
          </div>
        </div>

        <div class="card alert-card">
          <h3 class="card-title">⚠️ 주의/위험 소화기</h3>
          <div class="alert-list">
            ${stats.expiringSoon.length === 0
        ? '<div class="empty-state"><span class="empty-icon">✅</span><p>모든 소화기가 정상 상태입니다</p></div>'
        : stats.expiringSoon.map(e => {
          const status = Store.getStatus(e);
          const daysLeft = Math.ceil((new Date(e.expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
          return `
                    <div class="alert-item alert-${status}" onclick="App.navigate('detail', '${e.id}')">
                      <div class="alert-badge">${Store.getStatusEmoji(status)}</div>
                      <div class="alert-info">
                        <strong>${e.building} ${e.floor} - ${e.location}</strong>
                        <span class="alert-sub">${e.type} ${e.capacity} | ${e.id}</span>
                      </div>
                      <div class="alert-days ${status}">
                        ${daysLeft < 0 ? `${Math.abs(daysLeft)}일 초과` : `${daysLeft}일 남음`}
                      </div>
                    </div>
                  `;
        }).join('')
      }
          </div>
        </div>

        <div class="card chart-card">
          <h3 class="card-title">🔥 종류별 분포</h3>
          <div class="chart-container">
            <canvas id="type-chart"></canvas>
          </div>
        </div>
      </div>
    `;

    renderCharts(stats);
  }

  function renderCharts(stats) {
    // 월별 점검 차트
    const monthlyCtx = document.getElementById('monthly-chart');
    if (monthlyCtx) {
      new Chart(monthlyCtx, {
        type: 'bar',
        data: {
          labels: Object.keys(stats.monthlyInspections).map(k => {
            const [y, m] = k.split('-');
            return `${m}월`;
          }),
          datasets: [{
            label: '점검 횟수',
            data: Object.values(stats.monthlyInspections),
            backgroundColor: 'rgba(49, 130, 246, 0.65)',
            borderColor: 'rgba(49, 130, 246, 1)',
            borderWidth: 0,
            borderRadius: 8,
            borderSkipped: false,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { color: '#8b95a1', stepSize: 1 },
              grid: { color: '#f2f3f5' }
            },
            x: {
              ticks: { color: '#8b95a1' },
              grid: { display: false }
            }
          }
        }
      });
    }

    // 건물별 분포 차트
    const buildingCtx = document.getElementById('building-chart');
    if (buildingCtx) {
      const colors = ['#3182f6', '#f04452', '#00c471', '#f59f00', '#8b95a1', '#6c5ce7'];
      new Chart(buildingCtx, {
        type: 'doughnut',
        data: {
          labels: Object.keys(stats.buildingMap),
          datasets: [{
            data: Object.values(stats.buildingMap),
            backgroundColor: colors.slice(0, Object.keys(stats.buildingMap).length),
            borderWidth: 0,
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '65%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: '#4e5968', padding: 16, usePointStyle: true }
            }
          }
        }
      });
    }

    // 종류별 분포 차트
    const typeCtx = document.getElementById('type-chart');
    if (typeCtx) {
      const colors = ['#3182f6', '#f04452', '#00c471', '#f59f00'];
      new Chart(typeCtx, {
        type: 'polarArea',
        data: {
          labels: Object.keys(stats.typeMap),
          datasets: [{
            data: Object.values(stats.typeMap),
            backgroundColor: colors.map(c => c + 'aa'),
            borderWidth: 0,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: '#4e5968', padding: 16, usePointStyle: true }
            }
          },
          scales: {
            r: {
              grid: { color: '#f2f3f5' },
              ticks: { display: false }
            }
          }
        }
      });
    }
  }

  return { render };
})();
