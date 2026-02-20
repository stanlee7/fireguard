// ============================================
// FireGuard - 소화기 상세 + QR코드 + 점검이력
// ============================================

const Detail = (() => {
  let currentId = null;

  function render(id) {
    currentId = id;
    const ext = Store.getExtinguisher(id);
    if (!ext) {
      App.navigate('list');
      return;
    }

    const status = Store.getStatus(ext);
    const inspections = Store.getInspectionsByExtinguisher(id);
    const daysLeft = ext.expiryDate ? Math.ceil((new Date(ext.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
    const container = document.getElementById('main-content');

    container.innerHTML = `
      <div class="page-header">
        <button class="btn btn-ghost" onclick="App.navigate('list')">
          <span class="btn-icon">←</span> 목록으로
        </button>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="App.navigate('form', '${id}')">✏️ 수정</button>
          <button class="btn btn-danger" onclick="Detail.deleteExt()">🗑️ 삭제</button>
        </div>
      </div>

      <div class="detail-grid">
        <div class="card detail-main">
          <div class="detail-header">
            <div class="detail-status status-${status}">
              <span class="status-dot"></span>
              ${Store.getStatusEmoji(status)} ${Store.getStatusLabel(status)}
              ${daysLeft !== null ? `<span class="days-badge">${daysLeft < 0 ? Math.abs(daysLeft) + '일 초과' : daysLeft + '일 남음'}</span>` : ''}
            </div>
            <h2 class="detail-title">${ext.building} ${ext.floor} - ${ext.location}</h2>
            <span class="detail-id">${ext.id}</span>
          </div>

          <div class="detail-info-grid">
            <div class="info-item">
              <span class="info-label">종류</span>
              <span class="info-value">${ext.type}</span>
            </div>
            <div class="info-item">
              <span class="info-label">용량</span>
              <span class="info-value">${ext.capacity || '-'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">제조사</span>
              <span class="info-value">${ext.manufacturer || '-'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">모델명</span>
              <span class="info-value">${ext.model || '-'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">제조일</span>
              <span class="info-value">${ext.manufacturedDate || '-'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">유통기한</span>
              <span class="info-value expiry-${status}">${ext.expiryDate || '-'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">설치일</span>
              <span class="info-value">${ext.installedDate || '-'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">점검 횟수</span>
              <span class="info-value">${inspections.length}회</span>
            </div>
          </div>
        </div>

        <div class="card qr-card">
          <h3 class="card-title">📱 QR 코드</h3>
          <div id="qr-container" class="qr-container"></div>
          <p class="qr-desc">이 QR코드를 소화기에 부착하세요</p>
          <button class="btn btn-secondary btn-sm" onclick="Detail.printQR()">🖨️ QR코드 인쇄</button>
        </div>
      </div>

      <div class="card inspection-card">
        <div class="inspection-header">
          <h3 class="card-title">📋 점검 이력</h3>
          <button class="btn btn-primary btn-sm" onclick="Detail.showInspectionModal()">＋ 점검 기록 추가</button>
        </div>

        <div class="inspection-timeline">
          ${inspections.length === 0
        ? '<div class="empty-state"><span class="empty-icon">📋</span><p>아직 점검 기록이 없습니다</p></div>'
        : inspections.map(ins => `
                <div class="timeline-item">
                  <div class="timeline-dot result-${ins.result === '정상' ? 'ok' : ins.result === '수리필요' ? 'warn' : 'bad'}"></div>
                  <div class="timeline-content">
                    <div class="timeline-top">
                      <span class="timeline-date">${ins.date}</span>
                      <span class="timeline-type">${ins.type}</span>
                      <span class="timeline-result result-badge-${ins.result === '정상' ? 'ok' : ins.result === '수리필요' ? 'warn' : 'bad'}">${ins.result}</span>
                      <button class="btn-icon-sm btn-delete-sm" onclick="Detail.deleteInspection('${ins.id}')" title="삭제">✕</button>
                    </div>
                    <div class="timeline-body">
                      <span class="timeline-inspector">👤 ${ins.inspector}</span>
                      ${ins.notes ? `<p class="timeline-notes">${ins.notes}</p>` : ''}
                    </div>
                  </div>
                </div>
              `).join('')
      }
        </div>
      </div>

      <!-- 점검 기록 모달 -->
      <div class="modal-overlay" id="inspection-modal" onclick="Detail.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>점검 기록 추가</h3>
            <button class="btn-icon-sm" onclick="Detail.hideInspectionModal()">✕</button>
          </div>
          <form id="inspection-form" onsubmit="Detail.submitInspection(event)">
            <div class="form-group">
              <label>점검일</label>
              <input type="date" id="ins-date" value="${new Date().toISOString().split('T')[0]}" required>
            </div>
            <div class="form-group">
              <label>점검자</label>
              <input type="text" id="ins-inspector" placeholder="이름을 입력하세요" required>
            </div>
            <div class="form-group">
              <label>점검 유형</label>
              <select id="ins-type">
                <option value="정기점검">정기점검</option>
                <option value="외관점검">외관점검</option>
                <option value="기능점검">기능점검</option>
              </select>
            </div>
            <div class="form-group">
              <label>결과</label>
              <select id="ins-result">
                <option value="정상">✅ 정상</option>
                <option value="수리필요">⚠️ 수리필요</option>
                <option value="교체필요">❌ 교체필요</option>
              </select>
            </div>
            <div class="form-group">
              <label>비고</label>
              <textarea id="ins-notes" placeholder="점검 내용을 기록하세요..." rows="3"></textarea>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-ghost" onclick="Detail.hideInspectionModal()">취소</button>
              <button type="submit" class="btn btn-primary">저장</button>
            </div>
          </form>
        </div>
      </div>
    `;

    // QR코드 생성
    setTimeout(() => {
      const qrContainer = document.getElementById('qr-container');
      if (qrContainer && typeof QRCode !== 'undefined') {
        try {
          // QR코드에는 간단한 텍스트만 넣어서 호환성 확보
          const qrText = `FIREGUARD|${ext.id}|${ext.type}|${ext.building} ${ext.floor}|${ext.location}`;
          new QRCode(qrContainer, {
            text: qrText,
            width: 180,
            height: 180,
            colorDark: '#191f28',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.L
          });
        } catch (e) {
          console.error('QR코드 생성 실패:', e);
          qrContainer.innerHTML = '<p style="color:#e63946;padding:20px;">QR코드 생성에 실패했습니다</p>';
        }
      } else {
        const qrContainer2 = document.getElementById('qr-container');
        if (qrContainer2) {
          qrContainer2.innerHTML = '<p style="color:#f4a261;padding:20px;">QR코드 라이브러리를 로드하지 못했습니다.<br>인터넷 연결을 확인해주세요.</p>';
        }
      }
    }, 200);
  }

  function deleteExt() {
    if (confirm('정말 이 소화기를 삭제하시겠습니까?\n관련 점검 기록도 함께 삭제됩니다.')) {
      Store.deleteExtinguisher(currentId);
      App.navigate('list');
    }
  }

  function showInspectionModal() {
    document.getElementById('inspection-modal').classList.add('show');
  }

  function hideInspectionModal() {
    document.getElementById('inspection-modal').classList.remove('show');
  }

  function closeModal(e) {
    if (e.target.classList.contains('modal-overlay')) {
      hideInspectionModal();
    }
  }

  function submitInspection(e) {
    e.preventDefault();
    Store.addInspection({
      extinguisherId: currentId,
      date: document.getElementById('ins-date').value,
      inspector: document.getElementById('ins-inspector').value,
      type: document.getElementById('ins-type').value,
      result: document.getElementById('ins-result').value,
      notes: document.getElementById('ins-notes').value,
    });
    hideInspectionModal();
    render(currentId);
  }

  function deleteInspection(insId) {
    if (confirm('이 점검 기록을 삭제하시겠습니까?')) {
      Store.deleteInspection(insId);
      render(currentId);
    }
  }

  function printQR() {
    const ext = Store.getExtinguisher(currentId);
    const qrCanvas = document.querySelector('#qr-container canvas');
    if (!qrCanvas || !ext) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('팝업이 차단되었습니다. 브라우저 설정에서 팝업을 허용해주세요.');
      return;
    }
    printWindow.document.write(`
      <html><head><title>QR코드 - ${ext.id}</title>
      <style>
        body { display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:100vh; font-family:sans-serif; }
        .qr-label { text-align:center; border:2px solid #333; padding:24px; border-radius:12px; }
        h2 { margin:0 0 8px; } 
        p { margin:4px 0; color:#666; font-size:14px; }
        img { margin:16px 0; }
      </style></head><body>
      <div class="qr-label">
        <h2>🧯 ${ext.building} ${ext.floor}</h2>
        <p>${ext.location}</p>
        <img src="${qrCanvas.toDataURL()}" width="200" height="200">
        <p><strong>${ext.id}</strong></p>
        <p>${ext.type} | ${ext.capacity}</p>
        <p>유통기한: ${ext.expiryDate}</p>
      </div>
      <script>setTimeout(()=>window.print(),300);</script>
      </body></html>
    `);
  }

  return { render, deleteExt, showInspectionModal, hideInspectionModal, closeModal, submitInspection, deleteInspection, printQR };
})();
