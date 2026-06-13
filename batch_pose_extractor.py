# -*- coding: utf-8 -*-
import cv2
import mediapipe as mp
import numpy as np
import json
import os
import glob
from datetime import datetime
from pathlib import Path

class BatchPoseExtractor:
    def __init__(self):
        # Dùng model complexity 2 cho độ chính xác cao nhất khi tạo data
        self.mp_pose = mp.solutions.pose
        self.pose = self.mp_pose.Pose(
            static_image_mode=True, 
            model_complexity=2, 
            min_detection_confidence=0.5
        )
        
        self.base_dir = "poses"
        self.images_dir = os.path.join(self.base_dir, "images")
        self.processed_dir = os.path.join(self.base_dir, "processed")
        self.supported_formats = ['.jpg', '.jpeg', '.png', '.bmp', '.webp']
        self.difficulties = ['easy', 'medium', 'hard']
        
        # Tạo thư mục
        for diff in self.difficulties:
            os.makedirs(os.path.join(self.images_dir, diff), exist_ok=True)
            os.makedirs(os.path.join(self.processed_dir, diff), exist_ok=True)
            
        print("🚀 Batch Pose Extractor (Standardized) Ready!")

    def calculate_angle(self, a, b, c):
        """Tính góc 3D giữa 3 điểm a, b, c (b là đỉnh)"""
        a = np.array([a.x, a.y, a.z])
        b = np.array([b.x, b.y, b.z])
        c = np.array([c.x, c.y, c.z])
        
        ba = a - b
        bc = c - b
        
        norm_ba = np.linalg.norm(ba)
        norm_bc = np.linalg.norm(bc)
        
        if norm_ba < 1e-6 or norm_bc < 1e-6:
            return 0.0
            
        cosine_angle = np.dot(ba, bc) / (norm_ba * norm_bc)
        angle = np.arccos(np.clip(cosine_angle, -1.0, 1.0))
        return np.degrees(angle)

    def extract_pose_features(self, landmarks):
        """
        Trích xuất 11 góc chuẩn + Trọng số quan trọng.
        Format phải KHỚP 100% với file JS.
        """
        lm = landmarks.landmark
        
        # Danh sách góc (Angles)
        angles = [
            # --- TAY (Quan trọng nhất - Weight cao) ---
            self.calculate_angle(lm[11], lm[13], lm[15]), # 0: Khuỷu trái
            self.calculate_angle(lm[12], lm[14], lm[16]), # 1: Khuỷu phải
            self.calculate_angle(lm[23], lm[11], lm[13]), # 2: Nách trái
            self.calculate_angle(lm[24], lm[12], lm[14]), # 3: Nách phải
            
            # --- CHÂN (Quan trọng - Weight cao) ---
            self.calculate_angle(lm[23], lm[25], lm[27]), # 4: Gối trái
            self.calculate_angle(lm[24], lm[26], lm[28]), # 5: Gối phải
            self.calculate_angle(lm[25], lm[23], lm[11]), # 6: Hông trái (Mở chân)
            self.calculate_angle(lm[26], lm[24], lm[12]), # 7: Hông phải (Mở chân)
            
            # --- THÂN (Ít quan trọng hơn do camera hay lệch - Weight thấp hơn) ---
            self.calculate_angle(lm[11], lm[23], lm[25]), # 8: Nghiêng mình trái
            self.calculate_angle(lm[12], lm[24], lm[26]), # 9: Nghiêng mình phải
            self.calculate_angle(lm[11], lm[0], lm[12]),  # 10: Cổ/Đầu (Dễ nhiễu)
        ]
        
        return angles

    def process_single_image(self, image_path):
        try:
            # Fix lỗi đọc đường dẫn tiếng Việt
            stream = open(image_path, "rb")
            bytes = bytearray(stream.read())
            numpyarray = np.asarray(bytes, dtype=np.uint8)
            image = cv2.imdecode(numpyarray, cv2.IMREAD_UNCHANGED)
            stream.close()

            if image is None: return None

            # Convert RGB
            if len(image.shape) == 2: image_rgb = cv2.cvtColor(image, cv2.COLOR_GRAY2RGB)
            elif image.shape[2] == 4: image_rgb = cv2.cvtColor(image, cv2.COLOR_BGRA2RGB)
            else: image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            
            # Xử lý Pose
            results = self.pose.process(image_rgb)
            
            if results.pose_world_landmarks:
                # Ưu tiên dùng World Landmarks (3D thực tế) để chuẩn dáng
                angles = self.extract_pose_features(results.pose_world_landmarks)
                
                # Check nhanh: Nếu không đủ người (angles chứa 0) thì bỏ
                if any(a == 0 for a in angles):
                    return None
                    
                return angles
            return None
                
        except Exception as e:
            print(f"Error processing {image_path}: {e}")
            return None

    def run(self):
        print("🎯 Bắt đầu quét và xử lý ảnh...")
        index_data = {"poses": {"easy": [], "medium": [], "hard": []}}
        
        for diff in self.difficulties:
            path = os.path.join(self.images_dir, diff)
            if not os.path.exists(path): continue
            
            files = []
            for ext in self.supported_formats:
                files.extend(glob.glob(os.path.join(path, f"*{ext}")))
                files.extend(glob.glob(os.path.join(path, f"*{ext.upper()}")))
            
            print(f"\n📂 {diff.upper()}: Tìm thấy {len(files)} ảnh.")
            
            for i, img_path in enumerate(files):
                img_name = os.path.basename(img_path)
                angles = self.process_single_image(img_path)
                
                if angles:
                    # Lưu JSON data
                    out_name = f"{diff}_pose_{i+1}.json"
                    out_path = os.path.join(self.processed_dir, diff, out_name)
                    
                    with open(out_path, 'w') as f:
                        json.dump(angles, f)
                        
                    # Lưu vào index
                    index_data["poses"][diff].append({
                        "name": Path(img_name).stem.replace("_", " ").title(),
                        "json": f"poses/processed/{diff}/{out_name}",
                        "image": f"poses/images/{diff}/{img_name}",
                        "difficulty": diff.title()
                    })
                    print(f"  ✅ OK: {img_name}")
                else:
                    print(f"  ❌ Lỗi/Không thấy người: {img_name}")

        # Lưu index.json
        with open(os.path.join(self.processed_dir, "index.json"), 'w', encoding='utf-8') as f:
            json.dump(index_data, f, indent=2, ensure_ascii=False)
        print("\n✨ Hoàn tất! Đã cập nhật index.json.")

if __name__ == "__main__":
    BatchPoseExtractor().run()