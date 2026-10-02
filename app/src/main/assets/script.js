document.addEventListener('DOMContentLoaded', function() {
    const menuBtn = document.getElementById('menu-btn');
    const closeBtn = document.getElementById('close-menu');
    const sideMenu = document.getElementById('side-menu');
    const overlay = document.getElementById('overlay');

    if (menuBtn && sideMenu && overlay) {
        menuBtn.addEventListener('click', function() {
            sideMenu.classList.add('open');
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden'; // منع التمرير في الخلفية
        });
    }

    function closeMenu() {
        sideMenu.classList.remove('open');
        overlay.classList.remove('active');
        document.body.style.overflow = ''; // استعادة التمرير
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', closeMenu);
    }

    if (overlay) {
        overlay.addEventListener('click', closeMenu);
    }
});