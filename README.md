# 🎮 Pose Match Game

Pose Match Game là một web game nhận diện tư thế sử dụng AI. Người chơi sẽ đứng trước camera, quan sát tư thế mẫu trên màn hình và cố gắng bắt chước đúng tư thế đó trong thời gian giới hạn.

Game sử dụng **MediaPipe Pose** để nhận diện khung xương cơ thể theo thời gian thực, sau đó so sánh các góc cơ thể của người chơi với dữ liệu pose mẫu đã được xử lý trước bằng Python.

---

## ✨ Tính năng chính

* Nhận diện tư thế người chơi theo thời gian thực bằng camera.
* Hiển thị skeleton trực tiếp trên video.
* So sánh pose bằng 11 góc cơ thể quan trọng.
* Chia pose theo 3 mức độ khó: Easy, Medium, Hard.
* Game gồm 5 rounds với độ khó tăng dần.
* Có màn hình nhập tên, màn hình chơi game và màn hình kết quả.
* Tính điểm dựa trên độ giống nhau giữa pose người chơi và pose mẫu.
* Lưu điểm người chơi bằng LocalStorage.
* Giao diện sự kiện với background chủ đề FPTU AI Club và QR code.

---

## 🧩 Luồng hoạt động của game

Game gồm 3 phase chính:

### 1. Login Phase

Người chơi nhập tên của mình và bấm bắt đầu.

Hiện tại game chỉ yêu cầu:

```text
Tên người chơi
```

Game không yêu cầu Gmail.

---

### 2. Game Phase

Người chơi sẽ chơi 5 rounds. Mỗi round gồm:

* 3 giây chuẩn bị.
* 5 giây thực hiện tư thế.
* Camera nhận diện pose realtime.
* Game tính similarity giữa pose người chơi và pose mẫu.
* Sau mỗi round, game cộng điểm và chuyển sang round tiếp theo.

---

### 3. End Phase

Sau khi hoàn thành 5 rounds, game hiển thị:

* Tổng điểm của người chơi.
* Nút chơi lại.
* Nút quay về nhập tên người chơi mới.

---

## 🎯 Hệ thống độ khó

Game sử dụng hệ thống chọn pose theo từng round:

```javascript
Round 1: Easy
Round 2: Easy
Round 3: Medium
Round 4: Medium
Round 5: Hard
```

Trong code, thứ tự này được cấu hình trong `game.js`:

```javascript
this.ROUND_DIFFICULTIES = ['easy', 'easy', 'medium', 'medium', 'hard'];
```

Nếu một nhóm difficulty không có pose, game sẽ tự động fallback sang nhóm pose khác có dữ liệu.

---

## 🧠 Cách nhận diện và so sánh pose

Game sử dụng MediaPipe Pose để lấy các điểm landmark trên cơ thể người chơi. Sau đó hệ thống trích xuất 11 góc cơ thể quan trọng:

1. Khuỷu tay trái
2. Khuỷu tay phải
3. Vai / nách trái
4. Vai / nách phải
5. Gối trái
6. Gối phải
7. Hông trái
8. Hông phải
9. Thân trái
10. Thân phải
11. Cổ / đầu

Các góc này được so sánh với pose mẫu đã lưu trong file JSON. Hệ thống dùng trọng số để đánh giá các bộ phận quan trọng hơn như tay, chân và gối.

---

## 🏆 Cách tính điểm

Game tính điểm dựa trên similarity của người chơi với pose mẫu:

```javascript
if (similarity >= 80) {
    roundScore = 10;
} else if (similarity >= 60) {
    roundScore = 5;
} else {
    roundScore = 0;
}
```

Cụ thể:

| Similarity          |    Điểm |
| ------------------- | ------: |
| Từ 80% trở lên      | 10 điểm |
| Từ 60% đến dưới 80% |  5 điểm |
| Dưới 60%            |  0 điểm |

Tổng điểm tối đa hiện tại là:

```text
5 rounds × 10 điểm = 50 điểm
```

---

## 📁 Cấu trúc project

```bash
web-pose-game/
├── index.html
├── styles.css
├── game.js
├── pose-processor.js
├── batch_pose_extractor.py
├── convert_index.py
├── TF26.jpg
├── qr_TF.png
└── poses/
    ├── images/
    │   ├── easy/
    │   ├── medium/
    │   └── hard/
    └── processed/
        ├── easy/
        ├── medium/
        ├── hard/
        └── index.json
```

---

## 🛠️ Công nghệ sử dụng

### Frontend

* HTML5
* CSS3
* Vanilla JavaScript
* WebRTC Camera API
* LocalStorage

### AI / Pose Detection

* MediaPipe Pose Web
* MediaPipe Drawing Utils
* 3D Pose Landmarks

### Data Processing

* Python
* OpenCV
* MediaPipe Python
* NumPy
* JSON

---

## 🚀 Cách chạy project

### 1. Mở terminal tại thư mục project

```bash
cd web-pose-game
```

### 2. Chạy local server

Không nên mở trực tiếp bằng `file://` vì trình duyệt có thể chặn quyền camera.

Chạy server local bằng Python:

```bash
python -m http.server 8000
```

### 3. Mở game trên trình duyệt

Truy cập:

```bash
http://localhost:8000
```

Nên sử dụng Chrome hoặc Firefox để game hoạt động ổn định hơn.

---

## 🎮 Cách chơi

1. Mở game tại `http://localhost:8000`.
2. Nhập tên người chơi.
3. Bấm **BẮT ĐẦU NGAY**.
4. Cho phép trình duyệt truy cập camera.
5. Quan sát pose mẫu ở bên phải màn hình.
6. Đứng trước camera và bắt chước tư thế mẫu.
7. Theo dõi thanh similarity để điều chỉnh tư thế.
8. Hoàn thành 5 rounds.
9. Xem tổng điểm ở màn hình kết quả.

---

## ➕ Cách thêm pose mới

### 1. Thêm ảnh pose vào đúng thư mục difficulty

Ví dụ:

```bash
poses/images/easy/
poses/images/medium/
poses/images/hard/
```

Có thể thêm ảnh như sau:

```bash
poses/images/easy/arms_up.jpg
poses/images/medium/squat.jpg
poses/images/hard/yoga_pose.jpg
```

---

### 2. Chạy script xử lý pose

Sau khi thêm ảnh, chạy:

```bash
python batch_pose_extractor.py
```

Script sẽ tự động:

* Quét ảnh trong thư mục `poses/images/easy`.
* Quét ảnh trong thư mục `poses/images/medium`.
* Quét ảnh trong thư mục `poses/images/hard`.
* Nhận diện người trong ảnh.
* Trích xuất 11 góc pose.
* Lưu dữ liệu JSON vào `poses/processed`.
* Cập nhật file `poses/processed/index.json`.

---

### 3. Chạy lại game

Sau khi xử lý pose xong, chạy lại server:

```bash
python -m http.server 8000
```

Sau đó mở:

```bash
http://localhost:8000
```

Game sẽ tự động load pose mới từ `index.json`.

---

## 🧾 Format dữ liệu pose

File index chính nằm tại:

```bash
poses/processed/index.json
```

Format cơ bản:

```json
{
  "poses": {
    "easy": [
      {
        "name": "Arms Up",
        "json": "poses/processed/easy/easy_pose_1.json",
        "image": "poses/images/easy/arms_up.jpg",
        "difficulty": "Easy"
      }
    ],
    "medium": [],
    "hard": []
  }
}
```

Mỗi file JSON pose chứa danh sách các góc đã được extract từ ảnh mẫu.

Ví dụ:

```json
[
  145.2,
  138.7,
  72.5,
  75.1,
  168.4,
  170.2,
  95.8,
  93.6,
  160.4,
  158.9,
  45.2
]
```

---

## 🔄 Chuẩn hóa lại index.json

Nếu file `index.json` bị sai đường dẫn hoặc chưa đúng format web, có thể chạy:

```bash
python convert_index.py
```

Script này dùng để:

* Đọc file `poses/processed/index.json`.
* Chuẩn hóa đường dẫn ảnh.
* Chuẩn hóa đường dẫn file JSON.
* Đảm bảo đường dẫn dùng dấu `/` thay vì `\`.
* Thêm thống kê số lượng pose theo từng difficulty.

Ví dụ đường dẫn đúng:

```text
poses/images/easy/pose_1.jpg
poses/processed/easy/easy_pose_1.json
```

---

## 🖼️ Yêu cầu ảnh pose

### Ảnh nên dùng

* Người đứng rõ ràng trong khung hình.
* Nhìn thấy toàn thân.
* Không bị che khuất tay hoặc chân.
* Ánh sáng đủ tốt.
* Background đơn giản.
* Tư thế rõ ràng và dễ phân biệt.
* Nên chỉ có một người trong ảnh.

### Ảnh nên tránh

* Ảnh quá tối.
* Ảnh bị mờ.
* Người bị cắt mất tay hoặc chân.
* Có nhiều người trong cùng một ảnh.
* Background quá phức tạp.
* Tư thế quá giống nhau giữa các level.

---

## ⚙️ Cấu hình game

Các thông số chính nằm trong `game.js`.

### Số round

```javascript
this.NUM_ROUNDS = 5;
```

### Thời gian mỗi round

```javascript
this.TIME_PER_ROUND = 5;
```

### Thời gian đếm ngược trước mỗi round

```javascript
this.COUNTDOWN_TIME = 3;
```

### Thứ tự độ khó

```javascript
this.ROUND_DIFFICULTIES = ['easy', 'easy', 'medium', 'medium', 'hard'];
```

---

## 🐛 Troubleshooting

### 1. Camera không hoạt động

Cách xử lý:

* Không mở game bằng `file://`.
* Chạy bằng local server:

```bash
python -m http.server 8000
```

* Mở bằng:

```bash
http://localhost:8000
```

* Cho phép quyền truy cập camera.
* Kiểm tra camera có đang bị ứng dụng khác sử dụng không.
* Nên dùng Chrome hoặc Firefox.

---

### 2. Game báo không tìm thấy dữ liệu pose

Kiểm tra xem file này đã tồn tại chưa:

```bash
poses/processed/index.json
```

Nếu chưa có, hãy chạy:

```bash
python batch_pose_extractor.py
```

---

### 3. Pose mẫu không hiển thị

Kiểm tra đường dẫn ảnh trong `index.json`.

Ví dụ đúng:

```json
"image": "poses/images/easy/arms_up.jpg"
```

Sau đó kiểm tra ảnh có thật sự nằm đúng trong thư mục đó không.

---

### 4. Similarity luôn thấp

Có thể do:

* Người chơi đứng quá gần camera.
* Camera không thấy toàn thân.
* Ánh sáng yếu.
* Background quá rối.
* Ảnh pose mẫu không rõ.
* Pose mẫu bị lệch góc quá nhiều so với camera người chơi.

Cách xử lý:

* Đứng xa camera hơn.
* Đảm bảo thấy toàn thân.
* Chọn nơi có ánh sáng tốt.
* Dùng ảnh pose mẫu rõ ràng hơn.
* Chạy lại `batch_pose_extractor.py`.

---

### 5. MediaPipe không load được

Game đang load MediaPipe bằng CDN:

```html
https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js
```

Vì vậy khi chạy game cần có kết nối Internet.

---

## 📌 Ghi chú kỹ thuật

* Game hiện tại chỉ nhập tên người chơi, không nhập Gmail.
* Điểm được lưu vào LocalStorage với key `poseGameScores`.
* Code có hàm lưu điểm và render leaderboard, nhưng giao diện hiện tại chưa có phần hiển thị leaderboard đầy đủ.
* Code có hàm đánh giá sao, nhưng HTML hiện tại chưa có component rating.
* Hàm `getPoints()` trong `pose-processor.js` hiện không phải hàm tính điểm chính. Điểm đang được quyết định trực tiếp trong `game.js`.
* Background chính đang dùng file `TF26.jpg`.
* QR code đang dùng file `qr_TF.png`.

---

## ✅ Trạng thái hiện tại

Các phần đã hoạt động:

* Màn hình nhập tên.
* Khởi động MediaPipe.
* Xin quyền camera.
* Load pose từ `index.json`.
* Chọn pose theo difficulty.
* Nhận diện pose realtime.
* So sánh similarity.
* Chấm điểm từng round.
* Hiển thị tổng điểm cuối game.
* Chơi lại hoặc quay về người chơi mới.
* Tạo dữ liệu pose bằng Python.

Các phần có thể phát triển thêm:

* Hiển thị leaderboard trên End Phase.
* Thêm rating sao vào HTML.
* Thêm nút reset leaderboard.
* Export điểm ra file CSV.
* Thêm chế độ chọn difficulty trước khi chơi.
* Deploy lên GitHub Pages hoặc Vercel.

---

## 📄 License

MIT License.

Bạn có thể sử dụng, chỉnh sửa và phát triển thêm project này cho mục đích học tập, demo sự kiện hoặc hoạt động của câu lạc bộ.

---

Made with ❤️ using MediaPipe + Web Technologies.
