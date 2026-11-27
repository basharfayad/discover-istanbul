import * as THREE from 'three';

import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/controls/OrbitControls.js';

import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.19.0/dist/maplibre-gl.mjs';

const languageBtn = document.getElementById("language-btn");

let currentLanguage = "en";

languageBtn.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "ar" : "en";

    document.documentElement.lang = currentLanguage;
    document.body.dir = currentLanguage === "ar" ? "rtl" : "ltr";

    document.querySelectorAll("[data-en]").forEach(element => {
        element.textContent = element.dataset[currentLanguage];
    });

    languageBtn.textContent = currentLanguage === "en" ? "عربي" : "English";
});


// SCROLL REVEAL ANIMATION

const revealElements = document.querySelectorAll(
    ".intro, .section-label, .place-card, .gallery-heading, .gallery-item"
);

revealElements.forEach((element, index) => {
    element.classList.add("reveal");

    if (element.classList.contains("gallery-item")) {
        element.style.transitionDelay = `${(index % 5) * 0.15}s`;
    }
});

const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("active");
            revealObserver.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.15
});

revealElements.forEach(element => {
    revealObserver.observe(element);
});

// Hero Entrance Animation

window.addEventListener("load", () => {
    document.querySelector(".hero-content").classList.add("hero-loaded");
});


/* =================================
   REALISTIC GALATA TOWER 3D
================================= */

const canvas = document.getElementById("tower-canvas");

if (canvas) {

    const container = canvas.parentElement;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        35,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );

    camera.position.set(8, 5.5, 11);

    const renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // LIGHTING

    const ambientLight = new THREE.AmbientLight(0xffe8ce, 1.5);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffd6a0, 3.5);

    mainLight.position.set(6, 10, 8);
    mainLight.castShadow = true;

    mainLight.shadow.mapSize.set(2048, 2048);
    mainLight.shadow.camera.left = -8;
    mainLight.shadow.camera.right = 8;
    mainLight.shadow.camera.top = 10;
    mainLight.shadow.camera.bottom = -5;

    scene.add(mainLight);

    const fillLight = new THREE.PointLight(0x879dc4, 35);
    fillLight.position.set(-5, 4, -5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xffc17d, 18);
    rimLight.position.set(2, 7, -4);
    scene.add(rimLight);

    // TOWER GROUP

    const tower = new THREE.Group();
    scene.add(tower);

    // PROCEDURAL STONE TEXTURE

    function createStoneTexture() {

        const stoneCanvas = document.createElement("canvas");

        stoneCanvas.width = 1024;
        stoneCanvas.height = 1024;

        const ctx = stoneCanvas.getContext("2d");

        ctx.fillStyle = "#ad9272";
        ctx.fillRect(0, 0, 1024, 1024);

        const blockHeight = 65;

        for (let row = 0; row < 16; row++) {

            const offset = row % 2 === 0 ? 0 : -70;

            for (let col = -1; col < 9; col++) {

                const x = col * 140 + offset;
                const y = row * blockHeight;

                const shade = 145 + Math.random() * 45;

                const r = shade;
                const g = shade * 0.86;
                const b = shade * 0.68;

                ctx.fillStyle = `rgb(${r},${g},${b})`;

                ctx.fillRect(
                    x + 2,
                    y + 2,
                    136,
                    blockHeight - 4
                );

                ctx.fillStyle = "rgba(255,235,200,0.10)";

                ctx.fillRect(
                    x + 5,
                    y + 5,
                    125,
                    2
                );

                ctx.fillStyle = "rgba(45,30,20,0.13)";

                ctx.fillRect(
                    x + 3,
                    y + blockHeight - 5,
                    130,
                    3
                );

            }
        }

        // Natural stone grain

        for (let i = 0; i < 16000; i++) {

            const x = Math.random() * 1024;
            const y = Math.random() * 1024;

            ctx.fillStyle = Math.random() > 0.5
                ? "rgba(255,255,255,0.08)"
                : "rgba(35,25,15,0.07)";

            ctx.fillRect(x, y, 2, 2);
        }

        const texture = new THREE.CanvasTexture(stoneCanvas);

        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;

        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        return texture;
    }

    const stoneTexture = createStoneTexture();

    const stone = new THREE.MeshStandardMaterial({
        map: stoneTexture,
        bumpMap: stoneTexture,
        bumpScale: 0.055,
        roughness: 0.94,
        metalness: 0
    });

    const darkStone = new THREE.MeshStandardMaterial({
        color: 0x80694f,
        roughness: 0.9
    });

    const trimStone = new THREE.MeshStandardMaterial({
        color: 0xc1a582,
        roughness: 0.85
    });

    const roofMaterial = new THREE.MeshStandardMaterial({
        color: 0x39332f,
        roughness: 0.7,
        metalness: 0.15
    });

    const windowMaterial = new THREE.MeshStandardMaterial({
        color: 0x241d18,
        roughness: 0.9,
        side: THREE.DoubleSide
    });

    // CYLINDER BUILDER

    function addCylinder(
        radiusTop,
        radiusBottom,
        height,
        y,
        material,
        segments = 96
    ) {

        const geometry = new THREE.CylinderGeometry(
            radiusTop,
            radiusBottom,
            height,
            segments,
            12
        );

        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.y = y;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        tower.add(mesh);

        return mesh;
    }

    // BASE FOUNDATION

    addCylinder(1.38, 1.48, 0.45, 0.22, darkStone);

    addCylinder(1.3, 1.4, 0.15, 0.5, trimStone);

    // MAIN TOWER BODY

    const mainBody = addCylinder(
        1.05,
        1.3,
        3.7,
        2.35,
        stone,
        128
    );

    // ARCH WINDOW SHAPE

    function createArchWindow() {

        const shape = new THREE.Shape();

        const width = 0.19;
        const height = 0.38;
        const archRadius = width / 2;

        shape.moveTo(-width / 2, 0);

        shape.lineTo(-width / 2, height - archRadius);

        shape.absarc(
            0,
            height - archRadius,
            archRadius,
            Math.PI,
            0,
            false
        );

        shape.lineTo(width / 2, 0);

        shape.closePath();

        return new THREE.ShapeGeometry(shape, 16);
    }

    const archGeometry = createArchWindow();

    // MAIN BODY ARCH WINDOWS

    for (let level = 0; level < 4; level++) {

        for (let i = 0; i < 20; i++) {

            const angle = (i / 20) * Math.PI * 2;

            const y = 0.95 + level * 0.82;

            const localY = y - 0.5;

            const radius =
                1.3 - (0.25 * localY / 3.7) + 0.018;

            const arch = new THREE.Mesh(
                archGeometry,
                windowMaterial
            );

            arch.position.set(
                Math.sin(angle) * radius,
                y,
                Math.cos(angle) * radius
            );

            arch.rotation.y = angle;

            tower.add(arch);

        }
    }

    // DECORATIVE STONE CORNICES

    for (let i = 0; i < 5; i++) {

        const radius = 1.3 - i * 0.055;

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(
                radius,
                0.035,
                10,
                128
            ),
            trimStone
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.75 + i * 0.72;

        ring.castShadow = true;

        tower.add(ring);
    }

    // UPPER GALLERY FOUNDATION

    addCylinder(
        1.32,
        1.12,
        0.22,
        4.18,
        darkStone
    );

    addCylinder(
        1.36,
        1.36,
        0.09,
        4.32,
        trimStone
    );

    // UPPER OBSERVATION CHAMBER

    addCylinder(
        1.05,
        1.08,
        0.85,
        4.77,
        stone
    );

    // UPPER WINDOWS

    for (let i = 0; i < 16; i++) {

        const angle = (i / 16) * Math.PI * 2;

        const arch = new THREE.Mesh(
            archGeometry,
            windowMaterial
        );

        const radius = 1.07;

        arch.position.set(
            Math.sin(angle) * radius,
            4.55,
            Math.cos(angle) * radius
        );

        arch.rotation.y = angle;

        tower.add(arch);
    }

    // BALCONY COLUMNS

    const columnMaterial = new THREE.MeshStandardMaterial({
        color: 0xb49a79,
        roughness: 0.85
    });

    for (let i = 0; i < 24; i++) {

        const angle = (i / 24) * Math.PI * 2;

        const radius = 1.32;

        const columnGeometry = new THREE.CylinderGeometry(
            0.035,
            0.045,
            0.55,
            12
        );

        const column = new THREE.Mesh(
            columnGeometry,
            columnMaterial
        );

        column.position.set(
            Math.sin(angle) * radius,
            4.62,
            Math.cos(angle) * radius
        );

        column.castShadow = true;

        tower.add(column);

    }

    // BALCONY RAILING

    const balconyRing = new THREE.Mesh(
        new THREE.TorusGeometry(
            1.34,
            0.045,
            12,
            128
        ),
        trimStone
    );

    balconyRing.rotation.x = Math.PI / 2;
    balconyRing.position.y = 4.92;

    tower.add(balconyRing);

    // BALCONY BASE RING

    const balconyBase = new THREE.Mesh(
        new THREE.TorusGeometry(
            1.34,
            0.06,
            12,
            128
        ),
        darkStone
    );

    balconyBase.rotation.x = Math.PI / 2;
    balconyBase.position.y = 4.32;

    tower.add(balconyBase);

    // CONICAL ROOF

    const roofGeometry = new THREE.ConeGeometry(
        1.18,
        1.75,
        96,
        12
    );

    const roof = new THREE.Mesh(
        roofGeometry,
        roofMaterial
    );

    roof.position.y = 5.9;
    roof.castShadow = true;
    roof.receiveShadow = true;

    tower.add(roof);

    // ROOF DECORATIVE RINGS

    for (let i = 0; i < 3; i++) {

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(
                1.12 - i * 0.28,
                0.025,
                8,
                96
            ),
            darkStone
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.y = 5.12 + i * 0.22;

        tower.add(ring);
    }

    // ROOF FINIAL

    const finial = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.025,
            0.045,
            0.3,
            16
        ),
        roofMaterial
    );

    finial.position.y = 6.92;

    tower.add(finial);

    const finialTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 16, 16),
        trimStone
    );

    finialTip.position.y = 7.08;

    tower.add(finialTip);

    // GROUND PLATFORM

    const ground = new THREE.Mesh(
        new THREE.CylinderGeometry(
            2.2,
            2.2,
            0.15,
            96
        ),
        new THREE.MeshStandardMaterial({
            color: 0x29231d,
            roughness: 1
        })
    );

    ground.position.y = -0.1;
    ground.receiveShadow = true;

    tower.add(ground);

    // POSITION MODEL

    tower.position.y = -0.1;

    // INTERACTIVE CAMERA CONTROLS

    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.045;

    controls.enableZoom = true;
    controls.minDistance = 6.5;
    controls.maxDistance = 18;

    controls.maxPolarAngle = Math.PI / 2;

    controls.target.set(0, 3.2, 0);
    controls.update();

    // RESPONSIVE RENDERING

    function resizeTower() {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
    }

    const resizeObserver = new ResizeObserver(resizeTower);

    resizeObserver.observe(container);

    // ANIMATION

    function animateTower() {

        requestAnimationFrame(animateTower);

        controls.update();

        renderer.render(scene, camera);
    }

    animateTower();

}


/* MOBILE MENU */

const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });

    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("active");
        });
    });
}

/* PLACE DETAILS SYSTEM */

const placesData = {
    hagia: {
        title: ["Hagia Sophia", "آيا صوفيا"],
        category: ["HISTORICAL LANDMARK", "معلم تاريخي"],
        description: [
            "One of Istanbul's most remarkable landmarks, famous for its extraordinary architecture and rich history.",
            "واحد من أبرز معالم إسطنبول، يشتهر بعماراته الاستثنائية وتاريخه العريق."
        ],
        image: "https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?w=1200"
    },
    bosphorus: {
        title: ["Bosphorus", "مضيق البوسفور"],
        category: ["NATURAL BEAUTY", "جمال الطبيعة"],
        description: [
            "Discover the spectacular waterway separating Europe and Asia, with unforgettable views and ferry experiences.",
            "اكتشف المضيق الساحر الذي يفصل بين أوروبا وآسيا، واستمتع بإطلالاته ورحلات العبّارات."
        ],
        image: "https://images.unsplash.com/photo-1527838832700-5059252407fa?w=1200"
    },
    galata: {
        title: ["Galata Tower", "برج غلطة"],
        category: ["ICONIC LANDMARK", "معلم شهير"],
        description: [
            "A historic tower offering beautiful views over Istanbul and the Golden Horn.",
            "برج تاريخي يوفر إطلالات رائعة على إسطنبول والقرن الذهبي."
        ],
        image: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=1200"
    },
    bazaar: {
        title: ["Grand Bazaar", "السوق الكبير"],
        category: ["LOCAL CULTURE", "الثقافة المحلية"],
        description: [
            "Explore one of the world's oldest covered markets, full of traditional shops, crafts and Turkish culture.",
            "استكشف أحد أقدم الأسواق المسقوفة في العالم، المليء بالمحلات التقليدية والحرف والثقافة التركية."
        ],
      image: "https://commons.wikimedia.org/wiki/Special:FilePath/Grand%20Bazaar.jpg"
    }
};

const placeModal = document.getElementById("place-modal");
const closeModal = document.getElementById("close-modal");

document.querySelectorAll(".place-card").forEach(card => {
    card.querySelector(".discover-place").addEventListener("click", () => {

        const place = placesData[card.dataset.place];

        if (!place) return;

        const languageIndex = currentLanguage === "ar" ? 1 : 0;

        document.getElementById("modal-image").src = place.image;
        document.getElementById("modal-title").textContent = place.title[languageIndex];
        document.getElementById("modal-category").textContent = place.category[languageIndex];
        document.getElementById("modal-description").textContent = place.description[languageIndex];

        placeModal.classList.add("active");
    });
});

closeModal.addEventListener("click", () => {
    placeModal.classList.remove("active");
});

placeModal.addEventListener("click", (event) => {
    if (event.target === placeModal) {
        placeModal.classList.remove("active");
    }
});


/* =================================
   REAL ISTANBUL 3D MAP
================================= */

const mapCanvas = document.getElementById("istanbul-map-canvas");

if (mapCanvas) {

    const istanbulMap = new maplibregl.Map({

        container: mapCanvas,

       style: "https://styles.maptoolkit.org/street.json",

        center: [28.9784, 41.0082],

        zoom: 14,

        pitch: 65,

        bearing: -25,

        maxPitch: 85,

        canvasContextAttributes: {
    antialias: true
},

        attributionControl: {
            compact: false
        }

    });

    // Navigation controls
    istanbulMap.addControl(
        new maplibregl.NavigationControl(),
        "top-right"
    );

    // Scale control
    istanbulMap.addControl(
        new maplibregl.ScaleControl(),
        "bottom-right"
    );

    // Map loading
    istanbulMap.on("load", () => {

        console.log("Istanbul 3D Map Loaded!");

        istanbulMap.resize();

    });

    // Error handling
    istanbulMap.on("error", (event) => {
        console.error("Map error:", event.error);
    });

    // Responsive
    window.addEventListener("resize", () => {
        istanbulMap.resize();
    });

}

// CINEMATIC GALLERY LIGHTBOX

const galleryItems = document.querySelectorAll(".gallery-item");
const galleryLightbox = document.getElementById("gallery-lightbox");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxTitle = document.getElementById("lightbox-title");
const lightboxCounter = document.getElementById("lightbox-counter");

const galleryClose = document.getElementById("gallery-close");
const galleryPrev = document.getElementById("gallery-prev");
const galleryNext = document.getElementById("gallery-next");

let currentGalleryIndex = 0;

function showGalleryImage(index) {
    currentGalleryIndex = (index + galleryItems.length) % galleryItems.length;

    const item = galleryItems[currentGalleryIndex];
    const image = item.querySelector("img");
    const title = item.querySelector("h3");

    lightboxImage.style.animation = "none";
    lightboxImage.offsetHeight;
    lightboxImage.style.animation = "";

    lightboxImage.src = image.src;
    lightboxImage.alt = image.alt;
    lightboxTitle.textContent = title.textContent;

    lightboxCounter.textContent =
        `${String(currentGalleryIndex + 1).padStart(2, "0")} / ${String(galleryItems.length).padStart(2, "0")}`;
}

function openGallery(index) {
    showGalleryImage(index);
    galleryLightbox.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeGallery() {
    galleryLightbox.classList.remove("active");
    document.body.style.overflow = "";
}

galleryItems.forEach((item, index) => {
    item.addEventListener("click", () => {
        openGallery(index);
    });
});

galleryClose.addEventListener("click", closeGallery);

galleryPrev.addEventListener("click", () => {
    showGalleryImage(currentGalleryIndex - 1);
});

galleryNext.addEventListener("click", () => {
    showGalleryImage(currentGalleryIndex + 1);
});

galleryLightbox.addEventListener("click", (event) => {
    if (event.target === galleryLightbox) {
        closeGallery();
    }
});

document.addEventListener("keydown", (event) => {
    if (!galleryLightbox.classList.contains("active")) return;

    if (event.key === "Escape") {
        closeGallery();
    }

    if (event.key === "ArrowRight") {
        showGalleryImage(currentGalleryIndex + 1);
    }

    if (event.key === "ArrowLeft") {
        showGalleryImage(currentGalleryIndex - 1);
    }
});
// MOBILE GALLERY SWIPE NAVIGATION

let touchStartX = 0;
let touchEndX = 0;

galleryLightbox.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].screenX;
});

galleryLightbox.addEventListener("touchend", (event) => {
    touchEndX = event.changedTouches[0].screenX;

    const swipeDistance = touchEndX - touchStartX;

    if (Math.abs(swipeDistance) < 50) return;

    if (swipeDistance < 0) {
        showGalleryImage(currentGalleryIndex + 1);
    } else {
        showGalleryImage(currentGalleryIndex - 1);
    }
});
// MAGNETIC PLACE CARD EFFECT

const magneticCards = document.querySelectorAll(".place-card");

magneticCards.forEach(card => {

    card.addEventListener("mousemove", (event) => {

        const rect = card.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = (centerY - y) / 25;
        const rotateY = (x - centerX) / 25;

        card.style.transform =
            `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`;

    });

    card.addEventListener("mouseleave", () => {

        card.style.transform = "";

    });

});
// GOLDEN CURSOR GLOW MOVEMENT

const cursorGlow = document.querySelector(".cursor-glow");

document.addEventListener("mousemove", (event) => {

    cursorGlow.style.left = `${event.clientX}px`;
    cursorGlow.style.top = `${event.clientY}px`;

});
// SCROLL PROGRESS INDICATOR

const scrollProgress = document.querySelector(".scroll-progress");

window.addEventListener("scroll", () => {

    const scrollTop = window.scrollY;

    const scrollHeight =
        document.documentElement.scrollHeight - window.innerHeight;

    const progress =
        scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;

    scrollProgress.style.width = `${progress}%`;

});
// HERO PARALLAX EFFECT

const hero = document.querySelector(".hero");

if (hero) {
    hero.addEventListener("mousemove", (event) => {

        const rect = hero.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        hero.style.backgroundPosition =
            `${50 + x * 3}% ${50 + y * 3}%`;

    });

    hero.addEventListener("mouseleave", () => {
        hero.style.backgroundPosition = "center";
    });
}
// GALLERY 3D TILT EFFECT

const galleryCards = document.querySelectorAll(".gallery-item");

galleryCards.forEach(card => {

    card.addEventListener("mousemove", (event) => {

        const rect = card.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = (centerY - y) / 30;
        const rotateY = (x - centerX) / 30;

        card.style.transform =
            `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

    });

    card.addEventListener("mouseleave", () => {
        card.style.transform = "";
    });

});
// ISTANBUL TRIP GENERATOR

const generateTripBtn = document.getElementById("generate-trip");
const tripDaysSelect = document.getElementById("trip-days");
const tripResult = document.getElementById("trip-result");

const tripPlaces = {
   history: [
    {
        name: "Hagia Sophia",
        arabic: "آيا صوفيا",
        description: "Discover centuries of history and architecture.",
        arabicDescription: "اكتشف قرونًا من التاريخ والعمارة.",
        map: "https://www.google.com/maps/search/?api=1&query=Hagia+Sophia+Istanbul"
    },
    {
        name: "Topkapi Palace",
        arabic: "قصر توبكابي",
        description: "Explore the magnificent Ottoman palace.",
        arabicDescription: "استكشف القصر العثماني الرائع.",
        map: "https://www.google.com/maps/search/?api=1&query=Topkapi+Palace+Istanbul"
    },
    {
        name: "Blue Mosque",
        arabic: "الجامع الأزرق",
        description: "Admire one of Istanbul's iconic mosques.",
        arabicDescription: "استمتع بمشاهدة أحد أشهر مساجد إسطنبول.",
        map: "https://www.google.com/maps/search/?api=1&query=Blue+Mosque+Istanbul"
    }
],

nature: [
    {
        name: "Bosphorus",
        arabic: "مضيق البوسفور",
        description: "Enjoy breathtaking views between two continents.",
        arabicDescription: "استمتع بإطلالات خلابة بين قارتين.",
        map: "https://www.google.com/maps/search/?api=1&query=Bosphorus+Istanbul"
    },
    {
        name: "Pierre Loti Hill",
        arabic: "تلة بيير لوتي",
        description: "Experience beautiful panoramic city views.",
        arabicDescription: "استمتع بإطلالة بانورامية جميلة على المدينة.",
        map: "https://www.google.com/maps/search/?api=1&query=Pierre+Loti+Istanbul"
    },
    {
        name: "Princes' Islands",
        arabic: "جزر الأميرات",
        description: "Discover peaceful island scenery.",
        arabicDescription: "اكتشف جمال الجزر وأجواءها الهادئة.",
        map: "https://www.google.com/maps/search/?api=1&query=Princes+Islands+Istanbul"
    }
],

food: [
    {
        name: "Grand Bazaar",
        arabic: "البازار الكبير",
        description: "Explore traditional markets and local treasures.",
        arabicDescription: "اكتشف الأسواق التقليدية والمقتنيات المحلية.",
        map: "https://www.google.com/maps/search/?api=1&query=Grand+Bazaar+Istanbul"
    },
    {
        name: "Spice Bazaar",
        arabic: "سوق التوابل",
        description: "Experience Istanbul's colorful food culture.",
        arabicDescription: "اكتشف ثقافة الطعام وألوان التوابل في إسطنبول.",
        map: "https://www.google.com/maps/search/?api=1&query=Spice+Bazaar+Istanbul"
    },
    {
        name: "Karakoy",
        arabic: "كاراكوي",
        description: "Enjoy cafes, restaurants and street life.",
        arabicDescription: "استمتع بالمقاهي والمطاعم وأجواء الشوارع.",
        map: "https://www.google.com/maps/search/?api=1&query=Karakoy+Istanbul"
    }
]
};

generateTripBtn.addEventListener("click", () => {

    const days = Number(tripDaysSelect.value);

    const selectedInterests = [
        ...document.querySelectorAll(
            '.trip-interests input:checked'
        )
    ].map(input => input.value);

    const isArabic = document.documentElement.lang === "ar";

    if (selectedInterests.length === 0) {

        tripResult.innerHTML = `
            <span>✦</span>
            <h3>${isArabic ? "اختر اهتماماتك أولاً" : "Choose Your Interests"}</h3>
            <p>${isArabic ? "حدد اهتمامًا واحدًا على الأقل لإنشاء رحلتك." : "Select at least one interest to create your itinerary."}</p>
        `;

        return;
    }

    let itinerary = [];

    for (let day = 0; day < days; day++) {

        const interest = selectedInterests[day % selectedInterests.length];

        const places = tripPlaces[interest];

        const place = places[
            Math.floor(day / selectedInterests.length) % places.length
        ];

        itinerary.push({
            day: day + 1,
            ...place
        });

    }

    tripResult.innerHTML = `
        <div class="itinerary-result">

            <span>✦</span>

            <h3>
                ${isArabic ? "رحلتك في إسطنبول" : "Your Istanbul Journey"}
            </h3>

            ${itinerary.map(item => `
                <div class="itinerary-day">

    <span>
        ${isArabic ? "اليوم" : "DAY"} ${item.day}
    </span>

    <h4>
        ${isArabic ? item.arabic : item.name}
    </h4>

    <p>
        ${isArabic ? item.arabicDescription : item.description}
    </p>

    <a
        href="${item.map}"
        target="_blank"
        rel="noopener noreferrer"
        class="explore-map-btn">

        ${isArabic ? "استكشف على الخريطة ↗" : "EXPLORE ON MAP ↗"}

    </a>

</div>
            `).join("")}

        </div>
    `;
    const downloadBtn = document.createElement("button");

    downloadBtn.className = "download-trip-btn";

    downloadBtn.textContent = isArabic
        ? "تحميل برنامج رحلتي ↓"
        : "DOWNLOAD MY ITINERARY ↓";

    tripResult.querySelector(".itinerary-result").appendChild(downloadBtn);

    downloadBtn.addEventListener("click", () => {
        window.print();
    });
    // RESET TRIP BUTTON

const resetTripBtn = document.createElement("button");

resetTripBtn.className = "reset-trip-btn";

resetTripBtn.textContent = isArabic
    ? "إعادة ضبط الرحلة ↻"
    : "RESET MY TRIP ↻";

tripResult.querySelector(".itinerary-result").appendChild(resetTripBtn);

resetTripBtn.addEventListener("click", () => {

    tripDaysSelect.value = "3";

    document.querySelectorAll(".trip-interests input").forEach(input => {
        input.checked = false;
    });

    tripResult.innerHTML = `
        <span>✦</span>
        <h3>${isArabic ? "حكايتك في إسطنبول" : "Your Istanbul Story"}</h3>
        <p>${isArabic ? "اختر تفضيلاتك لإنشاء رحلة جديدة." : "Choose your preferences to create a new journey."}</p>
    `;

});
});