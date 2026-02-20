// ============================================
// FireGuard - 소화기 목록
// ============================================

const List = (() => {
  let currentFilter = 'all';
  let currentSearch = '';
  let currentBuilding = 'all';

  function render() {
    const exts = Store.getExtinguishers();
    const buildings = [...new Set(exts.map(e => e.building).filter(Boolean))];
    const container = document.getElementById('main-content');

    container.innerHTML = `
      <div class="page-header">
        <h1>소화기 목록</h1>
        <button class="btn btn-primary" onclick="App.navigate('form')">
          <span class="btn-icon">＋</span> 소화기 등록
        </button>
      </div>

      <div class="filter-bar">
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input type="text" id="search-input" placeholder="ID, 위치, 건물명으로 검색..." value="${currentSearch}" oninput="List.onSearch(this.value)">
        </div>
        <div class="filter-group">
          <select id="building-filter" class="filter-select" onchange="List.onBuildingFilter(this.value)">
            <option value="all">전체 건물</option>
            ${buildings.map(b => `<option value="${b}" ${currentBuilding === b ? 'selected' : ''}>${b}</option>`).join('')}
          </select>
          <div class="status-filters">
            <button class="filter-btn ${currentFilter === 'all' ? 'active' : ''}" onclick="List.onStatusFilter('all')">전체</button>
            <button class="filter-btn ${currentFilter === 'normal' ? 'active' : ''}" onclick="List.onStatusFilter('normal')">🟢 정상</button>
            <button class="filter-btn ${currentFilter === 'warning' ? 'active' : ''}" onclick="List.onStatusFilter('warning')">🟡 주의</button>
            <button class="filter-btn ${currentFilter === 'danger' ? 'active' : ''}" onclick="List.onStatusFilter('danger')">🔴 위험</button>
          </div>
        </div>
      </div>

      <div class="table-wrapper">
        <table class="data-table" id="ext-table">
          <thead>
            <tr>
              <th>상태</th>
              <th>ID</th>
              <th>종류</th>
              <th>용량</th>
              <th>건물</th>
              <th>층</th>
              <th>위치</th>
              <th>유통기한</th>
              <th>관리</th>
            </tr>
          </thead>
          <tbody id="ext-tbody">
          </tbody>
        </table>
      </div>

      <div class="list-footer" id="list-footer"></div>
    `;

    renderTable();
  }

  function getFilteredList() {
    let exts = Store.getExtinguishers();

    // 상태 필터
    if (currentFilter !== 'all') {
      exts = exts.filter(e => Store.getStatus(e) === currentFilter);
    }

    // 건물 필터
    if (currentBuilding !== 'all') {
      exts = exts.filter(e => e.building === currentBuilding);
    }

    // 검색
    if (currentSearch) {
      const q = currentSearch.toLowerCase();
      exts = exts.filter(e =>
        e.id.toLowerCase().includes(q) ||
        e.building.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        e.floor.toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q)
      );
    }

    return exts;
  }

  function renderTable() {
    const exts = getFilteredList();
    const tbody = document.getElementById('ext-tbody');
    const footer = document.getElementById('list-footer');

    if (!tbody) return;

    if (exts.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" class="empty-table">
            <div class="empty-state">
              <span class="empty-icon">🧯</span>
              <p>등록된 소화기가 없습니다</p>
              <button class="btn btn-primary btn-sm" onclick="App.navigate('form')">소화기 등록하기</button>
            </div>
          </td>
        </tr>
      `;
      footer.innerHTML = '';
      return;
    }

    tbody.innerHTML = exts.map(e => {
      const status = Store.getStatus(e);
      const daysLeft = e.expiryDate ? Math.ceil((new Date(e.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
      return `
        <tr class="table-row status-row-${status}" onclick="App.navigate('detail', '${e.id}')">
          <td><span class="status-badge status-${status}">${Store.getStatusEmoji(status)} ${Store.getStatusLabel(status)}</span></td>
          <td class="id-cell">${e.id}</td>
          <td>${e.type}</td>
          <td>${e.capacity}</td>
          <td>${e.building}</td>
          <td>${e.floor}</td>
          <td>${e.location}</td>
          <td>
            <span class="expiry-date">${e.expiryDate || '-'}</span>
            ${daysLeft !== null ? `<span class="days-left ${status}">${daysLeft < 0 ? Math.abs(daysLeft) + '일 초과' : daysLeft + '일 남음'}</span>` : ''}
          </td>
          <td class="action-cell" onclick="event.stopPropagation()">
            <button class="btn-icon-sm" onclick="App.navigate('form', '${e.id}')" title="수정">✏️</button>
            <button class="btn-icon-sm btn-delete" onclick="List.deleteItem('${e.id}')" title="삭제">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');

    footer.innerHTML = `<span class="result-count">총 <strong>${exts.length}</strong>개 결과</span>`;
  }

  function onSearch(value) {
    currentSearch = value;
    renderTable();
  }

  function onStatusFilter(status) {
    currentFilter = status;
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.textContent.includes(
        status === 'all' ? '전체' : status === 'normal' ? '정상' : status === 'warning' ? '주의' : '위험'
      ));
    });
    renderTable();
  }

  function onBuildingFilter(value) {
    currentBuilding = value;
    renderTable();
  }

  function deleteItem(id) {
    if (confirm('정말 이 소화기를 삭제하시겠습니까?\n관련 점검 기록도 함께 삭제됩니다.')) {
      Store.deleteExtinguisher(id);
      renderTable();
    }
  }

  return { render, onSearch, onStatusFilter, onBuildingFilter, deleteItem };
})();
