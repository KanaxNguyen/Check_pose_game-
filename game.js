// ===== MAIN GAME CONTROLLER =====

class PoseMatchGame {
    constructor() {
        // Game configuration
        this.NUM_ROUNDS = 5;
        this.TIME_PER_ROUND = 5; // Tăng thời gian lên chút cho dễ chơi
        this.COUNTDOWN_TIME = 3;
        
        // Game state
        this.currentPhase = 'login'; // login, game, end
        this.currentRound = 0;
        this.totalScore = 0;
        this.roundScore = 0;
        this.timeLeft = 0;
        this.gameTimer = null;
        this.countdownTimer = null;
        
        // Player data
        this.playerName = '';
        this.playerEmail = '';
        
        // Pose data
        this.posePools = {
            easy: [],
            medium: [],
            hard: []
        };
        this.currentPose = null;
        this.currentSimilarity = 0;
        
        // Difficulty progression: Round 1,2=Easy, Round 3,4=Medium, Round 5=Hard
        this.ROUND_DIFFICULTIES = ['easy', 'easy', 'medium', 'medium', 'hard'];
        
        // MediaPipe & Camera
        this.poseProcessor = new PoseProcessor();
        this.videoElement = null;
        this.canvas = null;
        this.ctx = null;
        
        // Initialize
        this.initializeElements();
        this.setupEventListeners();
        this.initializeParticles();
    }

   // Initialize DOM elements references
    initializeElements() {
        // Phases
        this.loginPhase = document.getElementById('loginPhase');
        this.gamePhase = document.getElementById('gamePhase');
        this.endPhase = document.getElementById('endPhase');
        
        // Login elements
        this.loginForm = document.getElementById('loginForm');
        this.playerNameInput = document.getElementById('playerName');
        // Đã xóa dòng lấy email input:
        // this.playerEmailInput = document.getElementById('playerEmail'); 
        this.loadingScreen = document.getElementById('loadingScreen');
        
        // Game elements
        this.videoElement = document.getElementById('videoElement');
        this.canvas = document.getElementById('poseCanvas');
        this.ctx = this.canvas?.getContext('2d');
        
        this.currentRoundSpan = document.getElementById('currentRound');
        this.totalRoundsSpan = document.getElementById('totalRounds');
        this.timerText = document.getElementById('timerText');
        this.currentScoreSpan = document.getElementById('currentScore');
        
        this.targetPoseImage = document.getElementById('targetPoseImage');
        this.poseDifficulty = document.getElementById('poseDifficulty');
        this.similarityFill = document.getElementById('similarityFill');
        this.similarityText = document.getElementById('similarityText');
        
        this.scorePopup = document.getElementById('scorePopup');
        
        // End elements
        this.performanceRating = document.getElementById('performanceRating');
        this.leaderboardDisplay = document.getElementById('leaderboardDisplay');
        this.confettiContainer = document.getElementById('confetti');
        this.finalScore = document.getElementById('finalScore');
        // Set total rounds UI
        if (this.totalRoundsSpan) {
            this.totalRoundsSpan.textContent = this.NUM_ROUNDS;
        }
    }

    setupEventListeners() {
        if (this.loginForm) this.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        
        // Nút Chơi lại (Giữ tên cũ)
        if (document.getElementById('playAgainBtn')) {
            document.getElementById('playAgainBtn').addEventListener('click', () => this.restartGame());
        }

        // Nút Người chơi mới (Quay về nhập tên)
        if (document.getElementById('newPlayerBtn')) {
            document.getElementById('newPlayerBtn').addEventListener('click', () => this.backToLogin());
        }
    }

    initializeParticles() {
        // (Giữ nguyên logic particle của bạn hoặc để trống để nhẹ máy)
        const particlesContainer = document.getElementById('particles');
        if (!particlesContainer) return;
        // Simple placeholder code
    }

    async handleLogin(event) {
        event.preventDefault(); // Chặn việc load lại trang
        
        // Chỉ lấy tên, bỏ qua email
        const name = this.playerNameInput.value.trim();
        
        // Kiểm tra xem tên có trống không
        if (!name) {
            alert('Vui lòng nhập tên của bạn!');
            return;
        }
        
        this.playerName = name;
        // this.playerEmail = email; // Đã xóa dòng này để tránh lỗi
        
        // Hiển thị màn hình chờ
        if (this.loadingScreen) {
            this.loadingScreen.classList.add('active');
        }
        
        try {
            await this.initializeGame();
            
            // Chờ 1 chút rồi vào game
            setTimeout(() => {
                this.startGame();
            }, 1000);
            
        } catch (error) {
            console.error('Game initialization failed:', error);
            alert('Lỗi khởi tạo game: ' + error.message);
            if (this.loadingScreen) {
                this.loadingScreen.classList.remove('active');
            }
        }
    }

    async initializeGame() {
        console.log('🔄 Initializing game systems...');
        
        // 1. Init MediaPipe
        const poseInitialized = await this.poseProcessor.initialize();
        if (!poseInitialized) {
            throw new Error('Không thể tải thư viện AI (MediaPipe). Kiểm tra kết nối mạng!');
        }
        
        // 2. Load Poses
        this.posePools = await this.poseProcessor.loadAllPoseSamples();
        const totalPoses = this.posePools.easy.length + this.posePools.medium.length + this.posePools.hard.length;
        
        if (totalPoses === 0) {
            alert('⚠️ Cảnh báo: Không tìm thấy dữ liệu Pose nào. Vui lòng chạy tool batch_pose_extractor.py trước!');
        }
        
        // 3. Init Camera
        await this.initializeCamera();
        
        // 4. Setup Canvas
        this.setupCanvas();
    }

    async initializeCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 1280, height: 720, facingMode: 'user' }
            });
            this.videoElement.srcObject = stream;
            
            // Chờ video load meta data để lấy kích thước thật
            return new Promise((resolve) => {
                this.videoElement.onloadedmetadata = () => {
                    resolve();
                };
            });
        } catch (error) {
            throw new Error('Không thể truy cập Camera. Hãy cấp quyền!');
        }
    }

    setupCanvas() {
        if (!this.canvas || !this.videoElement) return;
        
        const w = this.videoElement.videoWidth || 1280;
        const h = this.videoElement.videoHeight || 720;
        
        this.canvas.width = w;
        this.canvas.height = h;
        
        // Force style width/height to match to prevent scaling issues
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
    }

    // ================= GAME LOGIC =================

    startGame() {
        this.switchPhase('game');
        this.currentRound = 0;
        this.totalScore = 0;
        this.updateUI();
        this.nextRound();
        
        // Bắt đầu vòng lặp nhận diện AI
        this.runPoseDetectionLoop();
    }

    switchPhase(newPhase) {
        document.querySelectorAll('.phase').forEach(p => p.classList.remove('active'));
        const phaseElement = document.getElementById(newPhase + 'Phase');
        if (phaseElement) phaseElement.classList.add('active');
        this.currentPhase = newPhase;
    }

    nextRound() {
        this.currentRound++;
        
        if (this.currentRound > this.NUM_ROUNDS) {
            this.endGame();
            return;
        }
        
        // 1. Chọn Pose
        this.currentPose = this.selectPoseForRound(this.currentRound);
        
        // 2. Update UI
        this.updateUI();
        this.updatePoseDisplay();
        this.roundScore = 0;
        this.updateSimilarityIndicator(0, "Chuẩn bị...");
        
        // 3. Countdown
        this.startCountdown();
    }

    selectPoseForRound(roundNumber) {
        const difficultyKey = this.ROUND_DIFFICULTIES[roundNumber - 1] || 'medium';
        let pool = this.posePools[difficultyKey];
        
        // === FIX LOGIC: Fallback thông minh ===
        // Nếu pool hiện tại rỗng, tìm pool khác thay thế
        if (!pool || pool.length === 0) {
            console.warn(`⚠️ Pool ${difficultyKey} rỗng. Đang tìm pool thay thế...`);
            if (this.posePools.medium.length > 0) pool = this.posePools.medium;
            else if (this.posePools.easy.length > 0) pool = this.posePools.easy;
            else pool = this.posePools.hard;
        }

        // Nếu vẫn không có pose nào (chưa chạy tool python)
        if (!pool || pool.length === 0) {
            return {
                name: "No Data",
                image: "https://via.placeholder.com/300x400?text=No+Pose+Data",
                angles: [],
                difficulty: "Error"
            };
        }
        
        // Chọn random
        const randomIndex = Math.floor(Math.random() * pool.length);
        return pool[randomIndex];
    }

    startCountdown() {
        let count = this.COUNTDOWN_TIME;
        this.timerText.parentElement.classList.add('urgent');
        
        // Xóa timer cũ nếu có
        if (this.countdownTimer) clearInterval(this.countdownTimer);
        
        this.timerText.textContent = "Ready";
        
        this.countdownTimer = setInterval(() => {
            this.timerText.textContent = count;
            count--;
            
            if (count < 0) {
                clearInterval(this.countdownTimer);
                this.startRoundTimer();
            }
        }, 1000);
    }

    startRoundTimer() {
        this.timerText.parentElement.classList.remove('urgent');
        this.timeLeft = this.TIME_PER_ROUND;
        this.timerText.textContent = this.timeLeft;
        
        if (this.gameTimer) clearInterval(this.gameTimer);
        
        this.gameTimer = setInterval(() => {
            this.timeLeft--;
            this.updateTimer();
            
            if (this.timeLeft <= 3) this.timerText.parentElement.classList.add('urgent');
            
            if (this.timeLeft <= 0) {
                clearInterval(this.gameTimer);
                this.endRound();
            }
        }, 1000);
    }

    endRound() {
        this.totalScore += this.roundScore;
        this.updateUI(); 

        this.showScorePopup(this.roundScore);
        
        // Chờ 2s rồi qua round mới
        setTimeout(() => {
            this.nextRound();
        }, 2000);
    }

    endGame() {
        this.switchPhase('end');
        
        // 1. Hiển thị điểm số
        if (this.finalScore) {
            this.finalScore.textContent = this.totalScore;
        }
        
        // 2. Lưu điểm
        this.saveScore();
        
        // 3. Hiển thị đánh giá sao (MỚI)
        this.showPerformanceRating();
        
        // 4. Hiển thị bảng xếp hạng (MỚI)
        this.renderLeaderboard();
        
        // 5. Bắn pháo giấy nếu điểm cao (MỚI)
        // Ví dụ: trên 50 điểm thì bắn pháo
        if (this.totalScore > 50) {
            this.triggerConfetti();
        }
    }

    runPoseDetectionLoop() {
        const loop = async () => {
            if (this.currentPhase !== 'game') return; // Dừng loop nếu không phải đang chơi

            if (this.videoElement && this.videoElement.readyState >= 2) {
                await this.poseProcessor.pose.send({ image: this.videoElement });
            }
            requestAnimationFrame(loop);
        };
        
        // Setup listener nhận kết quả từ AI
        this.poseProcessor.pose.onResults((results) => {
            if (this.currentPhase !== 'game') return;
            this.handlePoseResults(results);
        });
        
        loop();
    }


    handlePoseResults(results) {
        this.poseProcessor.drawPose(this.canvas, results.poseLandmarks);
        
        // QUAN TRỌNG: Dùng poseWorldLandmarks (3D) để so sánh góc
        if (results.poseWorldLandmarks && this.currentPose) {
            
            const currentAngles = this.poseProcessor.extractPoseAngles(results.poseWorldLandmarks);
            
            if (currentAngles) {
                // 1. Tính độ giống nhau (0-100%)
                const similarity = this.poseProcessor.comparePoseAngles(currentAngles, this.currentPose.angles);
                
                // 2. Hiển thị text feedback
                const feedbackText = this.poseProcessor.getSimilarityText(similarity);
                this.updateSimilarityIndicator(similarity, feedbackText);
                
                // 3. Logic cộng điểm "Dứt khoát"
                // Nếu > 80% thì coi như hoàn thành (+1 điểm lớn)
                if (similarity >= 80) {
                    this.roundScore = 10; // Hoặc 1 điểm tùy bạn hiển thị
                    
                    // Hiệu ứng visual khi đúng
                    if(this.similarityFill) this.similarityFill.style.backgroundColor = '#00ff00';
                } else if (similarity >= 60) {
                    this.roundScore = 5; // Điểm khuyến khích
                    if(this.similarityFill) this.similarityFill.style.backgroundColor = 'orange';
                } else {
                    this.roundScore = 0;
                    if(this.similarityFill) this.similarityFill.style.backgroundColor = '#ff4757';
                }
            }
        }
    }


    updateUI() {
        if (this.currentRoundSpan) this.currentRoundSpan.textContent = this.currentRound;
        if (this.currentScoreSpan) this.currentScoreSpan.textContent = this.totalScore;
    }

    updateTimer() {
        if (this.timerText) this.timerText.textContent = this.timeLeft;
    }

    updatePoseDisplay() {
        if (this.targetPoseImage && this.currentPose) {
            this.targetPoseImage.src = this.currentPose.image;
        }
        if (this.poseDifficulty && this.currentPose) {
            this.poseDifficulty.textContent = this.currentPose.difficulty;
            this.poseDifficulty.className = `pose-difficulty ${this.currentPose.difficulty.toLowerCase()}`;
        }
    }

    updateSimilarityIndicator(percentage, text) {
        if (this.similarityFill) this.similarityFill.style.width = `${percentage}%`;
        if (this.similarityText) this.similarityText.textContent = text;
    }

    showScorePopup(score) {
        if (!this.scorePopup) return;
        const val = this.scorePopup.querySelector('.score-value');
        if (val) val.textContent = `+${score}`;
        
        this.scorePopup.classList.add('show');
        setTimeout(() => this.scorePopup.classList.remove('show'), 1500);
    }

    saveScore() {
        const scores = JSON.parse(localStorage.getItem('poseGameScores') || '[]');
        scores.push({
            name: this.playerName,
            score: this.totalScore,
            date: new Date().toLocaleDateString('vi-VN')
        });
        scores.sort((a, b) => b.score - a.score);
        localStorage.setItem('poseGameScores', JSON.stringify(scores.slice(0, 10)));
    }

    restartGame() {
        // Reset các chỉ số
        this.currentRound = 0;
        this.totalScore = 0;
        
        // Chuyển phase
        this.switchPhase('game');
        
        // Cập nhật lại UI điểm số về 0
        this.updateUI();
        
        // Bắt đầu vòng đầu tiên
        this.nextRound();
    }
    backToLogin() {
        // Cách đơn giản và sạch sẽ nhất để reset toàn bộ game và quay về form nhập tên
        window.location.reload();
    }
    // --- CÁC HÀM MỚI CHO END PHASE ---

    showPerformanceRating() {
        if (!this.performanceRating) return;
        
        const starsEl = this.performanceRating.querySelector('.rating-stars');
        const textEl = this.performanceRating.querySelector('.rating-text');
        
        // Logic tính sao (Giả sử Max điểm là 500 cho 5 vòng)
        // Bạn có thể chỉnh lại logic này tùy theo thang điểm của bạn
        let stars = 1;
        let text = "Cần cố gắng hơn!";
        
        if (this.totalScore >= 400) { stars = 5; text = "Xuất sắc! Đỉnh của chóp! 🏆"; }
        else if (this.totalScore >= 300) { stars = 4; text = "Làm tốt lắm! 🌟"; }
        else if (this.totalScore >= 200) { stars = 3; text = "Khá tốt! 👍"; }
        else if (this.totalScore >= 100) { stars = 2; text = "Tạm được! 🙂"; }
        
        if (starsEl) starsEl.innerHTML = "⭐".repeat(stars);
        if (textEl) textEl.textContent = text;
    }

    renderLeaderboard() {
        if (!this.leaderboardDisplay) return;
        
        // Lấy dữ liệu từ LocalStorage (đã được hàm saveScore lưu)
        const scores = JSON.parse(localStorage.getItem('poseGameScores') || '[]');
        
        // Chỉ lấy top 5
        const top5 = scores.slice(0, 5);
        
        this.leaderboardDisplay.innerHTML = top5.map((entry, index) => `
            <div class="leaderboard-item" style="animation: loginSlideUp 0.5s ease-out ${index * 0.1}s forwards; opacity: 0;">
                <div class="rank-info">
                    <span class="rank-num">#${index + 1}</span>
                    <span class="player-name">${entry.name}</span>
                </div>
                <span class="score-val">${entry.score} đ</span>
            </div>
        `).join('');
        
        if (top5.length === 0) {
            this.leaderboardDisplay.innerHTML = '<div style="text-align:center; padding:10px;">Chưa có dữ liệu</div>';
        }
    }

    triggerConfetti() {
        if (!this.confettiContainer) return;
        this.confettiContainer.innerHTML = ''; // Xóa cũ
        
        const colors = ['#ff6b6b', '#feca57', '#48dbfb', '#ff9f43', '#1dd1a1'];
        
        for (let i = 0; i < 50; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            piece.style.left = Math.random() * 100 + '%';
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.animation = `confettiFall ${Math.random() * 3 + 2}s linear forwards`;
            piece.style.animationDelay = Math.random() * 2 + 's';
            this.confettiContainer.appendChild(piece);
        }
    }
}

// Khởi chạy game
document.addEventListener('DOMContentLoaded', () => {
    window.game = new PoseMatchGame();
});