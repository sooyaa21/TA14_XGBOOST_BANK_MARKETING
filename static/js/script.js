
document.addEventListener("DOMContentLoaded", () => {

    const $ = selector => document.querySelector(selector);
    const $$ = selector => document.querySelectorAll(selector);

    let activeCharts = [];
    let scene, camera, renderer;
    let floatingObjects = [];
    let particles;

    // ==========================================
    // LOADING
    // ==========================================

    window.addEventListener("load", () => {
        setTimeout(() => {
            const loader = $("#loading-screen");

            if (loader) {
                loader.style.opacity = "0";
                setTimeout(() => loader.remove(), 750);
            }
        }, 1000);
    });

    // ==========================================
    // 3D BANK ENVIRONMENT
    // ==========================================

    function init3D() {
        const container = $("#scene-container");

        if (!container || typeof THREE === "undefined") return;

        try {
            scene = new THREE.Scene();
            scene.background = new THREE.Color("#07101f");
            scene.fog = new THREE.FogExp2("#07101f", 0.015);

            camera = new THREE.PerspectiveCamera(
                55,
                window.innerWidth / window.innerHeight,
                0.1,
                500
            );

            camera.position.set(0, 5, 17);
            camera.lookAt(0, 2, 0);

            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true
            });

            renderer.setPixelRatio(
                Math.min(window.devicePixelRatio, 2)
            );

            renderer.setSize(
                window.innerWidth,
                window.innerHeight
            );

            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;

            container.appendChild(renderer.domElement);

            // Cahaya utama
            scene.add(
                new THREE.AmbientLight(0x8ba5c9, 1.7)
            );

            const mainLight = new THREE.DirectionalLight(
                0xffffff, 2.5
            );

            mainLight.position.set(5, 12, 8);
            mainLight.castShadow = true;
            scene.add(mainLight);

            const goldLight = new THREE.PointLight(
                0xd9aa55, 35, 35
            );

            goldLight.position.set(-5, 5, 3);
            scene.add(goldLight);

            const blueLight = new THREE.PointLight(
                0x287dff, 30, 35
            );

            blueLight.position.set(6, 4, -3);
            scene.add(blueLight);

            createBuilding();
            createParticleSystem();
            createFloatingObjects();

            animate3D();

        } catch (error) {
            console.error("3D error:", error);
        }
    }

    function createBuilding() {

        const building = new THREE.Group();

        const gold = new THREE.MeshStandardMaterial({
            color: 0xc99b4a,
            metalness: 0.85,
            roughness: 0.25
        });

        const dark = new THREE.MeshStandardMaterial({
            color: 0x101d31,
            metalness: 0.55,
            roughness: 0.35
        });

        const glass = new THREE.MeshPhysicalMaterial({
            color: 0x183d60,
            transparent: true,
            opacity: 0.65,
            metalness: 0.4,
            roughness: 0.1
        });

        // Bangunan utama
        const main = new THREE.Mesh(
            new THREE.BoxGeometry(10, 5, 4),
            dark
        );

        main.position.y = 2.5;
        building.add(main);

        // Kaca depan
        const front = new THREE.Mesh(
            new THREE.BoxGeometry(9.7, 3.8, 0.08),
            glass
        );

        front.position.set(0, 2.4, 2.05);
        building.add(front);

        // Atap
        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(11, 0.3, 5),
            gold
        );

        roof.position.y = 5.15;
        building.add(roof);

        // Pilar
        [-4, -2, 2, 4].forEach(x => {
            const pillar = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.13, 0.2, 4.4, 16
                ),
                gold
            );

            pillar.position.set(x, 2.5, 2.3);
            building.add(pillar);
        });

        // Pintu kaca
        [-0.65, 0.65].forEach(x => {
            const door = new THREE.Mesh(
                new THREE.BoxGeometry(1.2, 2.8, 0.12),
                glass
            );

            door.position.set(x, 1.65, 2.13);
            building.add(door);
        });

        // Tangga
        for (let i = 0; i < 3; i++) {
            const step = new THREE.Mesh(
                new THREE.BoxGeometry(
                    5 - i * 0.5, 0.2, 0.5
                ),
                gold
            );

            step.position.set(
                0,
                0.1 + i * 0.2,
                2.8 + i * 0.5
            );

            building.add(step);
        }

        // Lantai
        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(200, 200),
            new THREE.MeshStandardMaterial({
                color: 0x081426,
                metalness: 0.4,
                roughness: 0.7
            })
        );

        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.02;
        building.add(floor);

        // Garis cahaya lantai
        for (let i = 0; i < 5; i++) {
            const line = new THREE.Mesh(
                new THREE.BoxGeometry(0.035, 0.035, 4),
                new THREE.MeshBasicMaterial({
                    color: 0xd9aa55
                })
            );

            line.position.set(-4 + i * 2, 0.03, 0);
            building.add(line);
        }

        // Ornamen cincin
        for (let i = 0; i < 3; i++) {
            const ring = new THREE.Mesh(
                new THREE.TorusGeometry(
                    1 + i * 0.3, 0.025, 12, 80
                ),
                new THREE.MeshBasicMaterial({
                    color: i === 1 ? 0x368cff : 0xd9aa55
                })
            );

            ring.position.set(
                i % 2 === 0 ? -6 : 6,
                3 + i,
                -2
            );

            ring.rotation.x = Math.PI / 2.5;
            building.add(ring);
            floatingObjects.push(ring);
        }

        scene.add(building);
    }

    function createParticleSystem() {

        const count = 500;
        const positions = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
            positions[i * 3] =
                (Math.random() - 0.5) * 35;

            positions[i * 3 + 1] =
                Math.random() * 15;

            positions[i * 3 + 2] =
                (Math.random() - 0.5) * 30;
        }

        const geometry = new THREE.BufferGeometry();

        geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(positions, 3)
        );

        const material = new THREE.PointsMaterial({
            color: 0xd9aa55,
            size: 0.045,
            transparent: true,
            opacity: 0.7
        });

        particles = new THREE.Points(geometry, material);
        scene.add(particles);
    }

    function createFloatingObjects() {

        const geometry = new THREE.IcosahedronGeometry(
            0.25, 1
        );

        for (let i = 0; i < 14; i++) {

            const material = new THREE.MeshStandardMaterial({
                color: i % 2 === 0 ? 0xc99b4a : 0x287dff,
                metalness: 0.8,
                roughness: 0.2,
                emissive: i % 2 === 0 ? 0x553311 : 0x061c55
            });

            const object = new THREE.Mesh(
                geometry,
                material
            );

            object.position.set(
                (Math.random() - 0.5) * 22,
                Math.random() * 8 + 1,
                (Math.random() - 0.5) * 15
            );

            scene.add(object);
            floatingObjects.push(object);
        }
    }

    function animate3D() {

        if (!renderer || !scene || !camera) return;

        requestAnimationFrame(animate3D);

        const time = Date.now() * 0.001;

        floatingObjects.forEach((object, index) => {
            object.rotation.x += 0.003;
            object.rotation.y += 0.005;

            object.position.y +=
                Math.sin(time + index) * 0.0015;
        });

        if (particles) {
            particles.rotation.y += 0.0004;
        }

        renderer.render(scene, camera);
    }

    window.addEventListener("resize", () => {

        if (!camera || !renderer) return;

        camera.aspect =
            window.innerWidth / window.innerHeight;

        camera.updateProjectionMatrix();

        renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );
    });

    init3D();

    // ==========================================
    // SCREEN NAVIGATION
    // ==========================================

    const screens = $$(".screen");

    function showScreen(id) {

        screens.forEach(screen => {
            screen.classList.remove("active");
        });

        const target = $("#" + id);

        if (!target) return;

        target.classList.add("active");

        if (typeof gsap !== "undefined") {
            gsap.fromTo(
                target,
                {
                    opacity: 0,
                    y: 25
                },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.65,
                    ease: "power3.out"
                }
            );
        }
    }

    $("#enterBank").addEventListener("click", () => {

        showScreen("lobby");

        if (camera && typeof gsap !== "undefined") {
            gsap.to(camera.position, {
                z: 12,
                y: 4,
                duration: 1.5,
                ease: "power3.inOut"
            });
        }
    });

    $("#exploreServices").addEventListener("click", () => {
        showScreen("services");
    });

    // ==========================================
    // ROOM SYSTEM
    // ==========================================

    const roomData = {
        prediction: {
            title: "Prediksi Nasabah",
            subtitle: "Perkirakan kemungkinan nasabah berlangganan deposito."
        },

        analytics: {
            title: "Pusat Data",
            subtitle: "Lihat gambaran data nasabah dan hasil analisis."
        },

        intelligence: {
            title: "Performa AI",
            subtitle: "Kenali kemampuan model dalam melakukan prediksi."
        },

        laboratory: {
            title: "Laboratorium Model",
            subtitle: "Pelajari faktor penting dan hasil pengujian model."
        }
    };

    $$("[data-room]").forEach(button => {

        button.addEventListener("click", () => {
            openRoom(button.dataset.room);
        });

    });

    function openRoom(room) {

        const data = roomData[room];
        const roomContent = $("#room-content");

        if (!data || !roomContent) return;

        // Hapus grafik sebelumnya agar tidak menumpuk
        activeCharts.forEach(chart => chart.destroy());
        activeCharts = [];

        showScreen("room");

        roomContent.innerHTML = `
            <button id="roomBackButton" class="room-back-button">
                ← Kembali ke Menu Layanan
            </button>

            <div class="room-heading">
                <span class="room-label">
                    BANKVERSE / ${room.toUpperCase()}
                </span>

                <h2>${data.title}</h2>
                <p>${data.subtitle}</p>
            </div>

            <div id="room-main-content"></div>
        `;

        $("#roomBackButton").addEventListener("click", () => {
            activeCharts.forEach(chart => chart.destroy());
            activeCharts = [];
            showScreen("services");
        });

        const content = $("#room-main-content");

        if (room === "prediction") renderPrediction(content);
        if (room === "analytics") renderAnalytics(content);
        if (room === "intelligence") renderIntelligence(content);
        if (room === "laboratory") renderLaboratory(content);
    }

    // ==========================================
    // PREDICTION CENTER
    // ==========================================

    function renderPrediction(container) {

        container.innerHTML = `
            <div class="prediction-panel">

                <h3>Data Nasabah</h3>

                <p>
                    Isi informasi berikut untuk mengetahui
                    perkiraan kemungkinan nasabah berlangganan deposito.
                </p>

                <form id="prediction-form">

                    <div class="prediction-grid">

                        <label>Umur
                            <input type="number" name="age"
                                value="35" min="18" required>
                        </label>

                        <label>Pekerjaan
                            <select name="job">
                                <option>admin.</option>
                                <option>blue-collar</option>
                                <option>entrepreneur</option>
                                <option>housemaid</option>
                                <option>management</option>
                                <option>retired</option>
                                <option>self-employed</option>
                                <option>services</option>
                                <option>student</option>
                                <option>technician</option>
                                <option>unemployed</option>
                                <option>unknown</option>
                            </select>
                        </label>

                        <label>Status Pernikahan
                            <select name="marital">
                                <option>married</option>
                                <option>single</option>
                                <option>divorced</option>
                            </select>
                        </label>

                        <label>Pendidikan
                            <select name="education">
                                <option>secondary</option>
                                <option>tertiary</option>
                                <option>primary</option>
                                <option>unknown</option>
                            </select>
                        </label>

                        <label>Memiliki Kredit Bermasalah
                            <select name="default">
                                <option>no</option>
                                <option>yes</option>
                            </select>
                        </label>

                        <label>Saldo Rekening
                            <input type="number" name="balance"
                                value="1500" required>
                        </label>

                        <label>Memiliki Pinjaman Rumah
                            <select name="housing">
                                <option>yes</option>
                                <option>no</option>
                            </select>
                        </label>

                        <label>Memiliki Pinjaman Pribadi
                            <select name="loan">
                                <option>no</option>
                                <option>yes</option>
                            </select>
                        </label>

                        <label>Jenis Kontak
                            <select name="contact">
                                <option>cellular</option>
                                <option>telephone</option>
                                <option>unknown</option>
                            </select>
                        </label>

                        <label>Tanggal Dihubungi
                            <input type="number" name="day"
                                value="15" min="1" max="31" required>
                        </label>

                        <label>Bulan Dihubungi
                            <select name="month">
                                <option>may</option>
                                <option>jan</option>
                                <option>feb</option>
                                <option>mar</option>
                                <option>apr</option>
                                <option>jun</option>
                                <option>jul</option>
                                <option>aug</option>
                                <option>sep</option>
                                <option>oct</option>
                                <option>nov</option>
                                <option>dec</option>
                            </select>
                        </label>

                        <label>Lama Percakapan (detik)
                            <input type="number" name="duration"
                                value="180" min="0" required>
                        </label>

                        <label>Jumlah Kontak pada Kampanye Ini
                            <input type="number" name="campaign"
                                value="2" min="1" required>
                        </label>

                        <label>Jarak Hari dari Kontak Sebelumnya
                            <input type="number" name="pdays"
                                value="-1" required>
                        </label>

                        <label>Jumlah Kontak Sebelumnya
                            <input type="number" name="previous"
                                value="0" min="0" required>
                        </label>

                        <label>Hasil Kontak Sebelumnya
                            <select name="poutcome">
                                <option>unknown</option>
                                <option>success</option>
                                <option>failure</option>
                                <option>other</option>
                            </select>
                        </label>

                    </div>

                    <button type="submit" class="predict-button">
                        ANALISIS DATA NASABAH
                    </button>

                </form>

                <div id="prediction-result"></div>

            </div>
        `;

        $("#prediction-form").addEventListener(
            "submit",
            async event => {

                event.preventDefault();

                const form = event.target;
                const result = $("#prediction-result");
                const button = form.querySelector("button");

                const customer = Object.fromEntries(
                    new FormData(form)
                );

                [
                    "age",
                    "balance",
                    "day",
                    "duration",
                    "campaign",
                    "pdays",
                    "previous"
                ].forEach(key => {
                    customer[key] = Number(customer[key]);
                });

                button.disabled = true;
                button.textContent = "SEDANG MENGANALISIS...";

                result.innerHTML = `
                    <div class="result-card">
                        <p>AI sedang memproses informasi nasabah...</p>
                    </div>
                `;

                try {

                    const response = await fetch("/predict", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(customer)
                    });

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            data.error || "Prediksi gagal."
                        );
                    }

                    const probability = Number(
                        data.probability_yes
                    );

                    if (!Number.isFinite(probability)) {
                        throw new Error(
                            "Hasil probabilitas tidak valid."
                        );
                    }

                    const percentage = Math.max(
                        0,
                        Math.min(100, probability * 100)
                    );

                    const subscribed =
                        data.prediction === "yes";

                    result.innerHTML = `
                        <div class="result-card">

                            <span class="result-label">
                                HASIL ANALISIS AI
                            </span>

                            <h3>
                                ${subscribed
                                    ? "Berpotensi Berlangganan"
                                    : "Belum Diprediksi Berlangganan"}
                            </h3>

                            <p>
                                Perkiraan kemungkinan nasabah
                                berlangganan deposito:
                            </p>

                            <h2>${percentage.toFixed(2)}%</h2>

                            <div class="probability-track">
                                <div class="probability-fill"
                                    style="width:0%">
                                </div>
                            </div>

                            <p class="result-note">
                                Hasil ini merupakan perkiraan berdasarkan
                                pola data yang dipelajari model AI,
                                bukan kepastian keputusan nasabah.
                            </p>

                        </div>
                    `;

                    setTimeout(() => {
                        const fill = $(".probability-fill");
                        if (fill) {
                            fill.style.width = percentage + "%";
                        }
                    }, 100);

                } catch (error) {

                    result.innerHTML = `
                        <div class="result-card">
                            <h3>Prediksi belum berhasil</h3>
                            <p>${error.message}</p>
                        </div>
                    `;

                } finally {

                    button.disabled = false;
                    button.textContent = "ANALISIS DATA NASABAH";

                }

            }
        );
    }

    // ==========================================
    // ANALYTICS CENTER
    // ==========================================

    function renderAnalytics(container) {

        container.innerHTML = `

            <div class="analytics-grid">

                <div class="analytics-card">
                    <span>Seluruh Data Nasabah</span>
                    <h2>45.211</h2>
                    <p>Total data dalam penelitian.</p>
                </div>

                <div class="analytics-card">
                    <span>Berlangganan Deposito</span>
                    <h2>5.289</h2>
                    <p>Sebanyak 11,70% dari seluruh data.</p>
                </div>

                <div class="analytics-card">
                    <span>Tidak Berlangganan</span>
                    <h2>39.922</h2>
                    <p>Sebanyak 88,30% dari seluruh data.</p>
                </div>

                <div class="analytics-card">
                    <span>Jumlah Fitur Setelah Pengolahan</span>
                    <h2>42</h2>
                    <p>Fitur yang digunakan model untuk belajar.</p>
                </div>

            </div>

            <div class="analytics-card chart-panel">
                <h3>Perbandingan Jumlah Nasabah</h3>
                <p>
                    Grafik jumlah nasabah yang berlangganan
                    dan tidak berlangganan deposito.
                </p>
                <div class="chart-container">
                    <canvas id="customerChart"></canvas>
                </div>
            </div>

            <div class="analytics-card chart-panel">
                <h3>Persentase Minat Nasabah</h3>
                <p>
                    Perbandingan persentase kedua kelompok nasabah.
                </p>
                <div class="chart-container">
                    <canvas id="percentageChart"></canvas>
                </div>
            </div>

        `;

        if (typeof Chart === "undefined") {
            $("#customerChart").parentElement.innerHTML =
                "Grafik tidak dapat dimuat. Periksa koneksi internet.";
            return;
        }

        const customerChart = new Chart(
            $("#customerChart"),
            {
                type: "bar",

                data: {
                    labels: [
                        "Berlangganan",
                        "Tidak Berlangganan"
                    ],

                    datasets: [{
                        label: "Jumlah Nasabah",
                        data: [5289, 39922],
                        backgroundColor: [
                            "#d9aa55",
                            "#287dff"
                        ],
                        borderRadius: 12,
                        borderSkipped: false
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,

                    plugins: {
                        legend: {
                            display: false
                        }
                    },

                    scales: {
                        x: {
                            ticks: {
                                color: "#dce5f0"
                            },
                            grid: {
                                display: false
                            }
                        },

                        y: {
                            beginAtZero: true,
                            ticks: {
                                color: "#a8b7ca"
                            },
                            grid: {
                                color: "rgba(255,255,255,.08)"
                            }
                        }
                    }
                }
            }
        );

        const percentageChart = new Chart(
            $("#percentageChart"),
            {
                type: "doughnut",

                data: {
                    labels: [
                        "Berlangganan",
                        "Tidak Berlangganan"
                    ],

                    datasets: [{
                        data: [5289, 39922],
                        backgroundColor: [
                            "#d9aa55",
                            "#287dff"
                        ],
                        borderColor: "#0c1b2f",
                        borderWidth: 4,
                        hoverOffset: 15
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "65%",

                    plugins: {
                        legend: {
                            position: "bottom",

                            labels: {
                                color: "#dce5f0",
                                padding: 20
                            }
                        }
                    }
                }
            }
        );

        activeCharts.push(
            customerChart,
            percentageChart
        );
    }

    // ==========================================
    // AI INTELLIGENCE CENTER
    // ==========================================

    function renderIntelligence(container) {

        container.innerHTML = `

            <div class="analytics-grid">

                <div class="analytics-card">
                    <span>Ketepatan Prediksi</span>
                    <h2>87,76%</h2>
                    <p>
                        Seberapa sering hasil prediksi model
                        sesuai dengan data sebenarnya.
                    </p>
                </div>

                <div class="analytics-card">
                    <span>Ketepatan Prediksi Positif</span>
                    <h2>48,62%</h2>
                    <p>
                        Dari prediksi positif yang dibuat,
                        sebanyak ini yang benar.
                    </p>
                </div>

                <div class="analytics-card">
                    <span>Kemampuan Menemukan Nasabah Positif</span>
                    <h2>81,38%</h2>
                    <p>
                        Kemampuan model menemukan nasabah
                        yang benar-benar berlangganan.
                    </p>
                </div>

                <div class="analytics-card">
                    <span>Nilai F1</span>
                    <h2>60,87%</h2>
                    <p>
                        Nilai keseimbangan antara ketepatan
                        prediksi positif dan kemampuan menemukannya.
                    </p>
                </div>

            </div>

            <div class="analytics-card chart-panel">
                <h3>Gambaran Performa Model</h3>
                <p>
                    Perbandingan hasil pengukuran kemampuan model.
                </p>

                <div class="chart-container">
                    <canvas id="performanceChart"></canvas>
                </div>
            </div>

            <div class="analytics-card">
                <h3>Informasi Model</h3>
                <p>Algoritma yang digunakan: XGBoost Classifier</p>
                <p>Jumlah data latihan: 36.168</p>
                <p>Jumlah data pengujian: 9.043</p>
                <p>Kedalaman pohon terpilih: 7</p>
                <p>ROC-AUC: 92,80%</p>
            </div>

        `;

        const chart = new Chart(
            $("#performanceChart"),
            {
                type: "bar",

                data: {
                    labels: [
                        "Ketepatan",
                        "Ketepatan Positif",
                        "Menemukan Positif",
                        "Nilai F1",
                        "ROC-AUC"
                    ],

                    datasets: [{
                        label: "Persentase",
                        data: [
                            87.76,
                            48.62,
                            81.38,
                            60.87,
                            92.80
                        ],

                        backgroundColor: [
                            "#d9aa55",
                            "#287dff",
                            "#4cae9b",
                            "#a27be4",
                            "#e5bd76"
                        ],

                        borderRadius: 9,
                        borderSkipped: false
                    }]
                },

                options: {
                    indexAxis: "y",
                    responsive: true,
                    maintainAspectRatio: false,

                    plugins: {
                        legend: {
                            display: false
                        }
                    },

                    scales: {
                        x: {
                            min: 0,
                            max: 100,

                            ticks: {
                                color: "#a8b7ca",
                                callback: value => value + "%"
                            },

                            grid: {
                                color: "#ffffff12"
                            }
                        },

                        y: {
                            ticks: {
                                color: "#dce5f0"
                            },

                            grid: {
                                display: false
                            }
                        }
                    }
                }
            }
        );

        activeCharts.push(chart);
    }

    // ==========================================
    // MODEL LABORATORY
    // ==========================================

    function renderLaboratory(container) {

        const features = [
            ["Hasil Kontak Sebelumnya: Berhasil", 17.0180],
            ["Jenis Kontak: Tidak Diketahui", 10.2866],
            ["Lama Percakapan", 6.9617],
            ["Pinjaman Rumah: Ya", 6.3884],
            ["Bulan Maret", 5.3548],
            ["Bulan Oktober", 4.4987],
            ["Bulan Juni", 3.8263],
            ["Bulan Juli", 3.4407],
            ["Bulan September", 2.9337],
            ["Bulan Mei", 2.7165],
            ["Bulan November", 2.7103],
            ["Bulan Agustus", 2.4504],
            ["Bulan Februari", 2.0610],
            ["Pinjaman Pribadi: Ya", 2.0531],
            ["Hari Sejak Kontak Sebelumnya", 1.9284]
        ];

        container.innerHTML = `

            <div class="analytics-card">

                <h3>Faktor yang Paling Berpengaruh</h3>

                <p>
                    Berikut adalah 15 fitur yang memiliki
                    tingkat kepentingan tertinggi dalam model.
                </p>

                <div class="feature-list">

                    ${features.map(([name, value]) => `

                        <div class="feature-row">

                            <div class="feature-info">
                                <span>${name}</span>
                                <strong>${value.toFixed(2)}%</strong>
                            </div>

                            <div class="feature-track">
                                <div style="width:${value / 17.018 * 100}%"></div>
                            </div>

                        </div>

                    `).join("")}

                </div>

            </div>

            <div class="analytics-card chart-panel">

                <h3>Perbandingan Pengujian Model</h3>

                <p>
                    Perbandingan hasil pengujian dengan
                    kedalaman pohon yang berbeda.
                </p>

                <div class="chart-container">
                    <canvas id="depthChart"></canvas>
                </div>

                <div class="table-wrapper">

                    <table class="experiment-table">

                        <thead>
                            <tr>
                                <th>Kedalaman</th>
                                <th>Ketepatan</th>
                                <th>Precision</th>
                                <th>Recall</th>
                                <th>F1</th>
                                <th>ROC-AUC</th>
                            </tr>
                        </thead>

                        <tbody>

                            <tr>
                                <td>3</td>
                                <td>84,56%</td>
                                <td>42,28%</td>
                                <td>87,43%</td>
                                <td>56,99%</td>
                                <td>92,83%</td>
                            </tr>

                            <tr>
                                <td>5</td>
                                <td>86,31%</td>
                                <td>45,55%</td>
                                <td>87,05%</td>
                                <td>59,81%</td>
                                <td>93,09%</td>
                            </tr>

                            <tr class="best-model">
                                <td>7</td>
                                <td>87,76%</td>
                                <td>48,62%</td>
                                <td>81,38%</td>
                                <td>60,87%</td>
                                <td>92,80%</td>
                            </tr>

                        </tbody>

                    </table>

                </div>

                <p class="result-note">
                    Kedalaman 7 dipilih karena menghasilkan
                    nilai F1 tertinggi pada pengujian ini.
                    Sementara itu, kedalaman 5 menghasilkan
                    ROC-AUC tertinggi.
                </p>

            </div>

        `;

        const chart = new Chart(
            $("#depthChart"),
            {
                type: "line",

                data: {
                    labels: [
                        "Kedalaman 3",
                        "Kedalaman 5",
                        "Kedalaman 7"
                    ],

                    datasets: [
                        {
                            label: "Ketepatan",
                            data: [84.56, 86.31, 87.76],
                            borderColor: "#d9aa55",
                            backgroundColor: "#d9aa55",
                            tension: 0.35
                        },
                        {
                            label: "Nilai F1",
                            data: [56.99, 59.81, 60.87],
                            borderColor: "#287dff",
                            backgroundColor: "#287dff",
                            tension: 0.35
                        },
                        {
                            label: "ROC-AUC",
                            data: [92.83, 93.09, 92.80],
                            borderColor: "#4cae9b",
                            backgroundColor: "#4cae9b",
                            tension: 0.35
                        }
                    ]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,

                    plugins: {
                        legend: {
                            labels: {
                                color: "#dce5f0"
                            }
                        }
                    },

                    scales: {
                        x: {
                            ticks: {
                                color: "#a8b7ca"
                            },
                            grid: {
                                color: "#ffffff10"
                            }
                        },

                        y: {
                            min: 0,
                            max: 100,

                            ticks: {
                                color: "#a8b7ca",
                                callback: value => value + "%"
                            },

                            grid: {
                                color: "#ffffff10"
                            }
                        }
                    }
                }
            }
        );

        activeCharts.push(chart);
    }

    console.log("BANKVERSE SYSTEM READY");

});
