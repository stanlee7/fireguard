// ============================================
// FireGuard - 앱 초기화 + 라우팅
// ============================================

const App = (() => {
    let currentPage = 'dashboard';
    let history = [];

    function init() {
        Store.loadSampleData();
        setupNavigation();
        navigate('dashboard');
    }

    function setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const page = item.dataset.page;
                if (page) navigate(page);
            });
        });

        // 모바일 메뉴 토글
        const menuBtn = document.getElementById('menu-toggle');
        if (menuBtn) {
            menuBtn.addEventListener('click', () => {
                document.querySelector('.sidebar').classList.toggle('open');
            });
        }
    }

    function navigate(page, param) {
        history.push({ page: currentPage });
        currentPage = page;

        // 네비게이션 활성화 상태 업데이트
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        // 사이드바 모바일 닫기
        document.querySelector('.sidebar')?.classList.remove('open');

        // 페이지 렌더링
        const mainContent = document.getElementById('main-content');
        mainContent.classList.add('page-exit');

        setTimeout(() => {
            switch (page) {
                case 'dashboard':
                    Dashboard.render();
                    break;
                case 'list':
                    List.render();
                    break;
                case 'form':
                    Form.render(param);
                    break;
                case 'detail':
                    Detail.render(param);
                    break;
                case 'report':
                    Report.render();
                    break;
                default:
                    Dashboard.render();
            }
            mainContent.classList.remove('page-exit');
            mainContent.classList.add('page-enter');
            setTimeout(() => mainContent.classList.remove('page-enter'), 300);
        }, 150);
    }

    function back() {
        const last = history.pop();
        if (last) {
            currentPage = last.page;
            navigate(last.page);
        } else {
            navigate('list');
        }
    }

    return { init, navigate, back };
})();

// 앱 시작
document.addEventListener('DOMContentLoaded', App.init);
