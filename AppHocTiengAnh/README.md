# English 6 – Học tiếng Anh lớp 6 (Global Success)

App web (PWA) giúp học sinh lớp 6 học theo sách **Tiếng Anh 6 – Global Success** (tập 1 + tập 2): 12 Unit + 4 bài Review.
Chạy trên điện thoại, máy tính bảng, máy tính; cài được như app; dùng được khi không có mạng.

## Có gì trong app
| Phần | Nội dung |
|---|---|
| 🗺️ Tổng quan | Mục tiêu bài, lộ trình học từng bước, **sơ đồ tư duy** từ vựng – ngữ pháp (3 chế độ: có nghĩa / chỉ tiếng Anh / **che từ để tự đố**) |
| 📖 Bài học | Toàn bộ hội thoại, bài đọc, khung ngữ pháp của SGK theo từng phần (Getting Started → Project), **dịch tiếng Việt từng câu**, nút 🔊 nghe từng câu (giọng nam/nữ theo nhân vật), 🇻🇳 nghe bản dịch, **▶ Nghe cả phần**, chế độ **song ngữ** (đọc Anh → Việt), chỉnh tốc độ, 🎧 **băng sách giáo khoa** (90 track), chạm vào từ bất kì để tra nghĩa |
| 🔤 Từ vựng | ~500 từ: phiên âm IPA, nghĩa, emoji, **mẹo nhớ**, cụm từ hay gặp, **3–4 câu ví dụ** thông dụng (có loa + dịch), lọc theo chủ đề, che nghĩa để tự kiểm tra, nghe cả danh sách Anh–Việt |
| 🃏 Thẻ nhớ | Thẻ lật 2 mặt, **lặp lại ngắt quãng** (10 phút → 1 → 3 → 7 → 15 → 30 ngày), ôn tổng hợp mọi unit ở mục “Ôn từ” |
| ✍️ Luyện viết | Nghe – viết từ, ghép chữ cái, chép từ 3 lần (lần 3 che mẫu), điền từ vào câu, nghe – viết cả câu (chỉ ra từ sai) |
| 🗣️ Phát âm | Các âm của bài: cách đặt miệng, cách viết thường gặp, danh sách từ, câu luyện, câu líu lưỡi, đố “nghe từ – chọn âm”, 🎤 **máy chấm phát âm** (Chrome/Edge) |
| 📐 Ngữ pháp | Giải thích dễ hiểu, bảng công thức (+ / − / ?), khi nào dùng, dấu hiệu nhận biết, **lỗi hay gặp**, **câu thần chú** ghi nhớ, bài luyện ngay; trang tổng hợp ngữ pháp cả năm + sơ đồ |
| 📝 Bài tập | ~650 bài / ~3.300 câu, chấm điểm ngay, có giải thích: 📗 **SGK**, 📘 **SBT** (đáp án theo phần KEYS của sách), ✨ **bài thêm** (8 dạng: trắc nghiệm, điền từ, đúng/sai, nối, sắp xếp câu, viết lại câu, phân loại, nói/viết có bài mẫu) |
| 🎮 Trò chơi | Đố nhanh 10 câu, lật thẻ tìm cặp, đố âm |
| 📊 Tiến độ | Điểm ⭐, chuỗi ngày 🔥, số từ đã nhớ, % từng bài, cài đặt, sao lưu/khôi phục |

## Cấu trúc thư mục
| Đường dẫn | Nội dung |
|---|---|
| `index.html`, `css/style.css`, `js/*.js` | Giao diện & logic (không cần build, không thư viện ngoài) |
| `content/*.json` | **Nội dung gốc** từng Unit/Review (sửa ở đây) |
| `content/gloss.json` | Từ điển ~2.300 từ xuất hiện trong bài (ngoài từ mới): `từ: [phiên âm, nghĩa, từ loại, ghi chú dạng từ]` – hiện khi chạm vào từ |
| `data/` | File JS sinh ra từ `content/` bằng `tools/build.py` (không sửa tay) |
| `audio/book/` | Băng sách giáo khoa (MP3, chuyển từ file WAV gốc bằng `tools/wav2mp3.py`) |
| `audio/en/`, `audio/vi/` | Giọng đọc từ & câu (tạo bằng `tools/gen_tts.py`) |
| `tools/` | `build.py` (gộp + kiểm tra dữ liệu), `gen_tts.py` (tạo âm thanh), `wav2mp3.py`, `stats.py` |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA: cài app, chạy offline |

## Chạy thử trên máy
Nhấp đúp `chay-thu.bat` (cần Python) → mở http://localhost:8006.
Mở thẳng `index.html` cũng học được, nhưng khi đó không cài app / không offline được.

## Sửa hoặc thêm nội dung
1. Sửa file trong `content/` (định dạng xem các file có sẵn).
2. `python tools/build.py` – gộp dữ liệu và **kiểm tra lỗi** (đáp án trắc nghiệm, chỗ trống, nối cặp…).
3. `python tools/gen_tts.py` – tạo âm thanh cho câu mới (cần `pip install edge-tts`, có mạng).
4. Tăng `VERSION` trong `sw.js` để người dùng nhận bản mới.

Nếu một câu chưa có file âm thanh, app tự dùng giọng đọc của thiết bị.

## Đưa lên mạng
Thư mục này nằm trong repo `hoc-chu-han` (GitHub Pages): app có tại **https://yendk1.github.io/hoc-chu-han/AppHocTiengAnh/**.
Cài trên điện thoại: mở link bằng Chrome (Android) → ⋮ → *Thêm vào màn hình chính / Cài đặt ứng dụng*; Safari (iPhone) → nút Chia sẻ → *Thêm vào MH chính*.
`.gitignore` đã loại các file PDF, ZIP, WAV gốc (rất nặng) – chỉ đưa lên các file MP3 đã nén.

## Ghi chú về nội dung
- Nội dung bài học chép theo SGK & SBT Tiếng Anh 6 Global Success; bản dịch, mẹo nhớ, câu ví dụ và bài tập “thêm” được biên soạn bổ sung.
- Các bài nghe không in lời trong sách chỉ có băng (🎧) và câu hỏi, không chấm tự động.
- Một số bài dựa trên tranh được chuyển thành mô tả bằng chữ để làm được trên app.
