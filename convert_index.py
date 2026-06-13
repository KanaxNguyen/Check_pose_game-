# -*- coding: utf-8 -*-
import json
import os
from datetime import datetime

def fix_and_convert_index():
    # === SỬA 1: Dùng đường dẫn tương đối thay vì đường dẫn tuyệt đối ===
    # Giả định file này nằm ở thư mục gốc project
    base_dir = os.getcwd()
    index_path = os.path.join(base_dir, "poses", "processed", "index.json")

    if not os.path.exists(index_path):
        print(f"❌ Không tìm thấy file tại: {index_path}")
        print("💡 Hãy đảm bảo bạn đang chạy script từ thư mục gốc của dự án!")
        return

    print(f"📂 Đang đọc file: {index_path}")

    try:
        with open(index_path, "r", encoding="utf-8") as f:
            old_data = json.load(f)
    except Exception as e:
        print(f"❌ Lỗi đọc file JSON: {e}")
        return

    if "poses" not in old_data or not isinstance(old_data["poses"], dict):
        print("❌ index.json không đúng format difficulty-based (cần chạy batch_pose_extractor trước)")
        return

    # Tạo cấu trúc dữ liệu mới
    new_data = {
        "poses": {
            "easy": [],
            "medium": [],
            "hard": []
        },
        "total": {
            "easy": 0,
            "medium": 0,
            "hard": 0
        },
        "created": old_data.get("created", datetime.now().isoformat()),
        "last_updated": datetime.now().isoformat()
    }

    count_fixed = 0

    # ===== Convert & Fix Paths =====
    for difficulty in ["easy", "medium", "hard"]:
        # Lấy danh sách pose cũ, nếu không có thì trả về list rỗng
        pose_list = old_data["poses"].get(difficulty, [])

        for pose in pose_list:
            # === SỬA 2: Hàm chuẩn hóa đường dẫn ===
            # Thay thế dấu '\' thành '/' cho chuẩn Web và thêm prefix nếu thiếu
            
            # 1. Sửa đường dẫn ảnh (Image)
            img_path = pose.get("image", "").replace('\\', '/') # Fix dấu gạch ngược
            if img_path and not img_path.startswith("poses/images/"):
                # Nếu chỉ có tên file (ví dụ: "easy/img.jpg") thì thêm prefix
                if img_path.startswith(f"{difficulty}/"):
                     img_path = "poses/images/" + img_path
                else:
                     img_path = f"poses/images/{difficulty}/" + os.path.basename(img_path)
                count_fixed += 1
            pose["image"] = img_path
            
            # 2. Sửa đường dẫn JSON pose
            json_path = pose.get("json", "").replace('\\', '/') # Fix dấu gạch ngược
            if json_path and not json_path.startswith("poses/processed/"):
                if json_path.startswith(f"{difficulty}/"):
                    json_path = "poses/processed/" + json_path
                else:
                    json_path = f"poses/processed/{difficulty}/" + os.path.basename(json_path)
                count_fixed += 1
            pose["json"] = json_path

            # Chuẩn hóa tên difficulty
            pose["difficulty"] = difficulty.capitalize()
            
            # Thêm vào danh sách mới
            new_data["poses"][difficulty].append(pose)

        # Cập nhật số lượng
        new_data["total"][difficulty] = len(new_data["poses"][difficulty])

    # ===== Save =====
    try:
        with open(index_path, "w", encoding="utf-8") as f:
            json.dump(new_data, f, indent=2, ensure_ascii=False)
            
        print("-" * 30)
        print("✅ Đã sửa xong file index.json!")
        print(f"🔧 Tổng số đường dẫn đã được sửa: {count_fixed}")
        print("📊 Thống kê dữ liệu mới:")
        for k, v in new_data["total"].items():
            print(f"   - {k.upper()}: {v} poses")
        print("-" * 30)
        
    except Exception as e:
        print(f"❌ Lỗi khi lưu file: {e}")

if __name__ == "__main__":
    fix_and_convert_index()