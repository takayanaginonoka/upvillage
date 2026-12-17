document.addEventListener('DOMContentLoaded', () => {
    const hamburger = document.querySelector('.hamburger-overlay');
    const nav = document.querySelector('.nav-overlay');
    const navLinks = document.querySelectorAll('.nav-overlay__link'); // ★ リンク一覧を取得[cite: 26, 27]

    // メニューを閉じる共通処理関数
    const closeMenu = () => {
        hamburger.classList.remove('active');
        nav.classList.remove('active');
        hamburger.setAttribute('aria-expanded', false);
        nav.setAttribute('aria-hidden', true);
        document.body.style.overflow = '';
    };

    // ハンバーガーボタンのクリック切り替え
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        nav.classList.toggle('active');

        const isOpen = hamburger.classList.contains('active');
        hamburger.setAttribute('aria-expanded', isOpen);
        nav.setAttribute('aria-hidden', !isOpen);

        // メニューオープン時に背景スクロールを防止
        document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // ★ ① 背景（オーバーレイ本体）をクリックした時に閉じる
    nav.addEventListener('click', (e) => {
        // クリックされたのがメニューのコンテンツ（文字部分）ではなく背景の場合に閉じる
        if (e.target === nav) {
            closeMenu();
        }
    });

    // ★ ② リンク（.nav-overlay__link）をクリックした時に自動で閉じる
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            closeMenu();
        });
    });

    // ESCキーでメニューを閉じる
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('active')) {
            closeMenu();
        }
    });
});


// ----- カルーセル -----
const imageClickCarouselMainWrap = document.querySelector('.image-click-carousel_main');
const imageClickCarouselButtons = document.querySelectorAll('.image-click-carousel_button');

imageClickCarouselButtons.forEach(function (button) {
    button.addEventListener('click', function () {
        const src = button.dataset.image;
        const alt = button.dataset.alt || '';
        const type = button.dataset.type;

        if (type === 'video') {
            // 動画の場合：右上バッジ要素をセットで挿入
            imageClickCarouselMainWrap.innerHTML = `
                <video class="image-click-carousel_main-image" src="${src}" controls autoplay loop muted playsinline></video>
                <span class="video-speed-badge">300倍速</span>
            `;
        } else {
            // 画像の場合：通常通り画像のみ
            imageClickCarouselMainWrap.innerHTML = `
                <img class="image-click-carousel_main-image" src="${src}" alt="${alt}">
            `;
        }

        imageClickCarouselButtons.forEach(function (item) {
            item.classList.remove('is-active');
        });
        button.classList.add('is-active');
    });
});

// トップへ戻る
const pagetop = document.querySelector('.pagetop');

// トップへ戻るボタンの処理　これだと#で上に移動させないのでurlに#が付かなくて綺麗にできる
pagetop.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    })
})

window.addEventListener('scroll', () => {
    // 300pxスクロールしたら表示させる
    if (window.scrollY > 300) {
        pagetop.classList.add('show');
    } else {
        pagetop.classList.remove('show');
    }
})
