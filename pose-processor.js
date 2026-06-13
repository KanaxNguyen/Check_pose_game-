class PoseProcessor {
    constructor() {
        this.mpPose = null;
        this.pose = null;
        this.isInitialized = false;

        // TRỌNG SỐ QUAN TRỌNG (WEIGHTS) - Đã đồng bộ với Python
        // Tổng = 10.0 (để dễ chia)
        this.ANGLE_WEIGHTS = [
            1.2, 1.2,  // Khuỷu tay (Rất quan trọng)
            1.0, 1.0,  // Nách (Quan trọng)
            1.2, 1.2,  // Gối (Rất quan trọng)
            1.0, 1.0,  // Hông mở (Quan trọng)
            0.8, 0.8,  // Nghiêng mình (Vừa)
            0.6        // Đầu/Cổ (Ít quan trọng, dễ bị sai do tóc/kính)
        ];
    }

    async initialize() {
        if (!window.Pose) return false;
        try {
            this.mpPose = window.Pose;
            this.pose = new this.mpPose({
                locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
            });
            this.pose.setOptions({
                modelComplexity: 1,
                smoothLandmarks: true,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5
            });
            this.isInitialized = true;
            return true;
        } catch (e) { console.error(e); return false; }
    }

    // Tính góc 3D chuẩn
    calculateAngle(a, b, c) {
        if (!a || !b || !c) return 0;
        
        // Vector
        const v1 = {x: a.x - b.x, y: a.y - b.y, z: a.z - b.z};
        const v2 = {x: c.x - b.x, y: c.y - b.y, z: c.z - b.z};

        // Độ dài
        const mag1 = Math.sqrt(v1.x*v1.x + v1.y*v1.y + v1.z*v1.z);
        const mag2 = Math.sqrt(v2.x*v2.x + v2.y*v2.y + v2.z*v2.z);

        if (mag1 * mag2 === 0) return 0;

        // Dot product
        const dot = v1.x*v2.x + v1.y*v2.y + v1.z*v2.z;
        const angleRad = Math.acos(Math.max(-1, Math.min(1, dot / (mag1 * mag2))));
        return angleRad * (180.0 / Math.PI);
    }

    extractPoseAngles(landmarks) {
        if (!landmarks) return null;
        const lm = landmarks; // Đã là array landmark objects

        // Danh sách góc KHỚP 100% với Python
        return [
            this.calculateAngle(lm[11], lm[13], lm[15]), // 0
            this.calculateAngle(lm[12], lm[14], lm[16]), // 1
            this.calculateAngle(lm[23], lm[11], lm[13]), // 2
            this.calculateAngle(lm[24], lm[12], lm[14]), // 3
            this.calculateAngle(lm[23], lm[25], lm[27]), // 4
            this.calculateAngle(lm[24], lm[26], lm[28]), // 5
            this.calculateAngle(lm[25], lm[23], lm[11]), // 6
            this.calculateAngle(lm[26], lm[24], lm[12]), // 7
            this.calculateAngle(lm[11], lm[23], lm[25]), // 8
            this.calculateAngle(lm[12], lm[24], lm[26]), // 9
            this.calculateAngle(lm[11], lm[0], lm[12])   // 10
        ];
    }

    comparePoseAngles(currentAngles, targetAngles) {
        if (!currentAngles || !targetAngles || currentAngles.length !== targetAngles.length) return 0;

        let totalWeightedDiff = 0;
        let totalWeight = 0;

        for (let i = 0; i < currentAngles.length; i++) {
            let diff = Math.abs(currentAngles[i] - targetAngles[i]);
            const weight = this.ANGLE_WEIGHTS[i];

            // === CƠ CHẾ DUNG SAI THÔNG MINH ===
            // Góc khó (tay/chân) cho phép lệch 25 độ
            // Góc dễ (đầu) cho phép lệch 35 độ
            let tolerance = 25; 
            if (i === 10) tolerance = 35; 

            if (diff <= tolerance) {
                diff = 0; // Coi như đúng tuyệt đối
            } else {
                diff = diff - tolerance; // Chỉ tính phần sai thừa ra
            }

            totalWeightedDiff += diff * weight;
            totalWeight += weight;
        }

        // Tính điểm trung bình dựa trên trọng số
        const avgDiff = totalWeightedDiff / totalWeight;
        
        // Chuyển đổi sang % độ giống nhau (Similarity)
        // Hệ số 2.0: Lệch trung bình 10 độ -> mất 20% -> còn 80% (Vẫn qua môn)
        let similarity = 100 - (avgDiff * 2.0);
        return Math.max(0, Math.min(100, similarity));
    }

    // Logic tính điểm: Đơn giản hóa để dễ nhận điểm
    getPoints(similarity) {
        // Nếu giống trên 80% -> Đạt chuẩn -> 100 điểm (Tương đương +1 điểm lớn)
        // Nếu giống trên 60% -> Tạm được -> 50 điểm
        if (similarity >= 80) return 100;
        if (similarity >= 60) return 50;
        return 0;
    }

    getSimilarityText(similarity) {
        if (similarity >= 90) return "Tuyệt vời! 🔥";
        if (similarity >= 80) return "Đúng rồi! ✅";
        if (similarity >= 60) return "Gần đúng... 👀";
        return "Sai tư thế ❌";
    }

    // Các hàm vẽ và load data giữ nguyên như cũ...
    drawPose(canvas, landmarks) { /* ... Code cũ ... */ 
        if (!canvas || !landmarks) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (window.drawConnectors && window.drawLandmarks) {
            ctx.save();
            window.drawConnectors(ctx, landmarks, window.POSE_CONNECTIONS, {color: '#00FF00', lineWidth: 4});
            window.drawLandmarks(ctx, landmarks, {color: '#FF0000', lineWidth: 2, radius: 4});
            ctx.restore();
        }
    }
    async loadAllPoseSamples() { /* ... Code cũ ... */ 
        // Logic load file giữ nguyên, chỉ đảm bảo đường dẫn đúng
        // (Copy lại hàm loadAllPoseSamples và loadPoseData từ code cũ của bạn vào đây)
        // Tôi lược bớt để tập trung vào logic thuật toán
        const posePools = { easy: [], medium: [], hard: [] };
        try {
            const indexResponse = await fetch('poses/processed/index.json');
            if(indexResponse.ok) {
                const indexData = await indexResponse.json();
                for (const [diff, list] of Object.entries(indexData.poses)) {
                    for (const item of list) {
                        const res = await fetch(item.json);
                        if(res.ok) {
                            posePools[diff].push({
                                angles: await res.json(),
                                image: item.image,
                                name: item.name,
                                difficulty: item.difficulty
                            });
                        }
                    }
                }
            }
        } catch(e) {}
        return posePools;
    }
}