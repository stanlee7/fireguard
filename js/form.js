// ============================================
// FireGuard - 소화기 등록/수정 폼
// ============================================

const Form = (() => {
    let editingId = null;

    function render(id) {
        editingId = id || null;
        const ext = editingId ? Store.getExtinguisher(editingId) : null;
        const isEdit = !!ext;
        const container = document.getElementById('main-content');

        const today = new Date().toISOString().split('T')[0];

        container.innerHTML = `
      <div class="page-header">
        <button class="btn btn-ghost" onclick="App.back()">
          <span class="btn-icon">←</span> 뒤로
        </button>
        <h1>${isEdit ? '소화기 수정' : '소화기 등록'}</h1>
      </div>

      <form class="form-card" id="ext-form" onsubmit="Form.onSubmit(event)">
        <div class="form-section">
          <h3 class="form-section-title">🧯 소화기 정보</h3>
          <div class="form-grid">
            <div class="form-group">
              <label for="ext-type">종류 <span class="required">*</span></label>
              <select id="ext-type" required>
                <option value="분말" ${ext?.type === '분말' ? 'selected' : ''}>분말 소화기</option>
                <option value="CO2" ${ext?.type === 'CO2' ? 'selected' : ''}>CO2 소화기</option>
                <option value="포말" ${ext?.type === '포말' ? 'selected' : ''}>포말 소화기</option>
                <option value="할론" ${ext?.type === '할론' ? 'selected' : ''}>할론 소화기</option>
                <option value="청정" ${ext?.type === '청정' ? 'selected' : ''}>청정 소화기</option>
              </select>
            </div>
            <div class="form-group">
              <label for="ext-capacity">용량</label>
              <input type="text" id="ext-capacity" placeholder="예: 3.3kg" value="${ext?.capacity || ''}">
            </div>
            <div class="form-group">
              <label for="ext-manufacturer">제조사</label>
              <input type="text" id="ext-manufacturer" placeholder="예: 한국소방" value="${ext?.manufacturer || ''}">
            </div>
            <div class="form-group">
              <label for="ext-model">모델명</label>
              <input type="text" id="ext-model" placeholder="예: ABC-3" value="${ext?.model || ''}">
            </div>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section-title">📍 설치 위치</h3>
          <div class="form-grid">
            <div class="form-group">
              <label for="ext-building">건물명 <span class="required">*</span></label>
              <input type="text" id="ext-building" placeholder="예: 본관" value="${ext?.building || ''}" required>
            </div>
            <div class="form-group">
              <label for="ext-floor">층 <span class="required">*</span></label>
              <input type="text" id="ext-floor" placeholder="예: 3F" value="${ext?.floor || ''}" required>
            </div>
            <div class="form-group full-width">
              <label for="ext-location">상세 위치</label>
              <input type="text" id="ext-location" placeholder="예: 복도 우측 소화기함" value="${ext?.location || ''}">
            </div>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section-title">📅 날짜 정보</h3>
          <div class="form-grid">
            <div class="form-group">
              <label for="ext-manufactured">제조일</label>
              <input type="date" id="ext-manufactured" value="${ext?.manufacturedDate || ''}">
            </div>
            <div class="form-group">
              <label for="ext-expiry">유통기한 <span class="required">*</span></label>
              <input type="date" id="ext-expiry" value="${ext?.expiryDate || ''}" required>
            </div>
            <div class="form-group">
              <label for="ext-installed">설치일</label>
              <input type="date" id="ext-installed" value="${ext?.installedDate || today}">
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-ghost" onclick="App.back()">취소</button>
          <button type="submit" class="btn btn-primary btn-lg">
            ${isEdit ? '✏️ 수정 완료' : '＋ 등록하기'}
          </button>
        </div>
      </form>
    `;
    }

    function onSubmit(e) {
        e.preventDefault();

        const data = {
            type: document.getElementById('ext-type').value,
            capacity: document.getElementById('ext-capacity').value,
            manufacturer: document.getElementById('ext-manufacturer').value,
            model: document.getElementById('ext-model').value,
            building: document.getElementById('ext-building').value,
            floor: document.getElementById('ext-floor').value,
            location: document.getElementById('ext-location').value,
            manufacturedDate: document.getElementById('ext-manufactured').value,
            expiryDate: document.getElementById('ext-expiry').value,
            installedDate: document.getElementById('ext-installed').value,
        };

        if (editingId) {
            Store.updateExtinguisher(editingId, data);
            showToast('소화기 정보가 수정되었습니다! ✏️');
        } else {
            Store.addExtinguisher(data);
            showToast('새 소화기가 등록되었습니다! 🧯');
        }

        App.navigate('list');
    }

    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('show'));
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }

    return { render, onSubmit };
})();
