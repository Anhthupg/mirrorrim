# MirrorriM

<img src="logo.svg" alt="MirrorriM" width="420">

**Camera làm gương tăng cường** (*camera as augmented mirror*). Xem mình trực tiếp từ tối đa **bốn camera** cắm dây, trên laptop hoặc TV.

**Tên:** "MirrorriM" đọc xuôi hay ngược đều như nhau, như soi gương. Chữ "o" ở giữa là trục gương, cũng là ống kính. Trong logo, chữ được vẽ bằng khung xương giống lớp nhận diện của app (xương + khớp; nửa trái xanh, nửa phải cam), nửa sau là nửa trước lật qua trục. Viết thường thì là "MirrorriM"; chữ lật chỉ có trong logo. Tên cũ (đến 5/12/2026): MultiCam; cài đặt đã lưu dưới tên cũ được chuyển sang tự động.

Dựng cho nghiên cứu *Seeing Strain*, nhưng ai có vài webcam ở nhà cũng dùng được.

**Dùng ngay / Use it:** https://anhthuphan.com/mirrorrim/ (Chrome trên máy tính; hình và tiếng chỉ ở trên máy bạn, không gửi đi đâu).

**In English.** MirrorriM turns up to four wired cameras into one live, multi-angle mirror on a laptop or TV, so a musician can see themselves play from angles a wall mirror cannot show (side, back, above). It can share a screen or window into a view, draw a live skeleton (YOLO11 body + MediaPipe hands, or MediaPipe Holistic) in a choice of colour sets, show joint angles in degrees (chosen by clicking joints on a body and a hand drawing; 2D, as each camera sees them), adjust each picture, take snapshots, and record on one clock: each chosen view as a clean video, the microphone as its own sound file, optionally the whole screen as seen (with the skeleton and the sound), a raw skeleton file (JSON Lines) and an event log. An in-app guide explains how to share it on Zoom or Google Meet. Everything runs in the browser: video and sound never leave the computer. Built for the *Seeing Strain* study of musicians' movement; free to use at home. The name reads the same both ways, like a mirror.

## Giấy phép / License

Mã của MirrorriM: **GNU AGPL-3.0** (file `LICENSE`), vì app dùng model YOLO11 của Ultralytics (AGPL-3.0). Sửa rồi đưa lên mạng thì phải mở mã phần đã sửa theo cùng giấy phép.
*MirrorriM's code is licensed under the GNU AGPL-3.0 (see `LICENSE`), because it ships Ultralytics' YOLO11 model (AGPL-3.0).*

| Phần đi kèm / Bundled | Giấy phép / License |
|---|---|
| `models/yolo11n-pose.onnx` (Ultralytics YOLO11, xuất bằng `tools/export_model.py`) | AGPL-3.0 |
| `vendor/onnxruntime-web/` (Microsoft ONNX Runtime Web) | MIT (`vendor/onnxruntime-web/LICENSE`) |
| `vendor/mediapipe/`, `models/hand_landmarker.task`, `models/holistic_landmarker.task` (Google MediaPipe) | Apache-2.0 (`vendor/mediapipe/LICENSE`) |

## Chạy

```sh
./run.sh            # mở http://localhost:8770 trong Chrome
```

Cần Chrome. Trang phải chạy qua `localhost`, không mở thẳng file: Chrome chặn module JS khi mở từ `file://`, còn `localhost` thì được dùng camera.

`run.sh` chạy `serve.py`: máy chủ chỉ trên máy này, báo Chrome **không lưu đệm** (để sau khi sửa app không bị ghép file cũ với file mới thành trang trắng). Nếu có lỗi, trang hiện lỗi bằng chữ đỏ ở trên cùng; `?reset=1` xoá các cài đặt đã lưu.

## Dùng

1. Bấm **Cho phép dùng camera** rồi chấp nhận câu hỏi của Chrome.
2. Ở mỗi **Góc 1–4**, chọn một camera.
   - Webcam cùng loại thường trùng tên; app tự đánh số **#1, #2…** và chọn theo mã riêng của từng thiết bị, không theo tên.
   - Mỗi camera chỉ được nằm ở một góc.
   - **Chia sẻ màn hình / cửa sổ:** trong danh sách chọn camera của mỗi góc có dòng cuối "⧉ Chia sẻ màn hình / cửa sổ…"; dưới danh sách cũng có nút "⧉ Chia sẻ màn hình / cửa sổ vào góc này" (dùng nút này nếu Chrome đòi một cú bấm). Chrome hỏi chia sẻ gì (cả màn hình, một cửa sổ, một tab), rồi nguồn đó chiếm góc ấy như một camera, tên "⧉ Màn hình 1", "⧉ Cửa sổ 2"…: ghi hình, chỉnh hiển thị và YOLO đều dùng được. Màn hình chia sẻ không bao giờ lật gương (chữ phải đọc được), dù góc đó đang đặt "lật gương".
     - Bảng chọn của Chrome mở sẵn ở mục "Window" (chia sẻ tab thì Chrome gắn thanh báo lên MỌI tab); không liệt kê chính MirrorriM; không có nút "Share this tab instead"; chọn xong vẫn ở lại MirrorriM (không nhảy sang cửa sổ vừa chia sẻ).
     - Dừng: nút "✕ Dừng chia sẻ ở góc này" trong thẻ của góc đó, hoặc chọn lại camera / "(không dùng)" cho góc đó: góc nào không còn hiện nó nữa thì chia sẻ tự dừng và thanh của Chrome biến mất. Bấm "Stop sharing" của Chrome cũng được, góc tự trống. Thanh "Sharing …" là của Chrome, trang web không ẩn được.
   - **Chỉnh hình** (mở dưới mỗi góc):
     - *Sáng / tương phản (hiển thị)*: chỉ đổi hình trên màn hình, không đổi bản ghi và YOLO.
     - *Trên camera*: những gì webcam cho trình duyệt chỉnh (phơi sáng, độ sáng, cân bằng trắng, lấy nét, thu phóng…). Chỉ hiện các mục webcam đó báo là có. Những chỉnh này đổi cả bản ghi và YOLO, và được nhớ theo từng camera để lần sau tự áp lại. "Về tự động" trả lại chế độ tự động. Muốn hiệu chỉnh 3D thì khoá phơi sáng và lấy nét ("chỉnh tay (khoá)").
3. **Bố cục:** Lưới (G), Một góc lớn (F), Chỉ một góc (S), Một hàng (R).
   - Bấm vào một góc để phóng to nó; bấm góc lớn thì quay lại lưới. Phím 1–4 làm y như vậy.
4. **Màn hình bật/tắt** (phím B): lúc "tắt", màn hình chỉ đen chứ camera vẫn chạy và vẫn ghi. Dùng cho khối "screen off". Đang ghi mà màn hình tắt thì nhận diện vẫn chạy (khung xương vẽ ẩn dưới màn đen) để file khung xương không bị hở đúng khối đó.
5. **Chiếu cho người chơi** (P): ẩn hết nút, các góc chiếm toàn màn hình. Kéo cửa sổ sang TV, bấm **Toàn màn hình**. Esc để quay lại.
6. **Micro (ghi tiếng):** bấm **Cho phép dùng micro** (Chrome hỏi riêng cho micro), rồi chọn micro trong danh sách; app nhớ lựa chọn.
   - Khử vọng, khử ồn, tự chỉnh âm lượng của trình duyệt đều **tắt**, vì chúng làm mỏng hay làm "thở" tiếng đàn. Dòng trạng thái ghi rõ Chrome thật sự đã áp gì (ví dụ "48 kHz · 2 kênh · … tắt").
   - Thanh mức tiếng: đỏ là quá to (vỡ tiếng), hạ mức thu xuống. Tiếng không phát ra loa (tránh hú).
7. **Ghi lại** (lần đầu sẽ hỏi chọn thư mục; ảnh chụp và bản ghi cùng vào thư mục đó):
   - **Thư mục:** chọn thư mục nào cũng được, **trừ nguyên** thư mục nhà (mang tên bạn), Desktop, Documents, Downloads, Library và thư mục hệ thống: Chrome báo "contains system files". Thư mục con bên trong thì được, ví dụ `Desktop/MirrorriM` (bấm "New Folder" để tạo). Đây là luật của Chrome để trang web không ghi được vào cả Desktop hay cả thư mục nhà (danh sách trong mã Chromium, `chrome_file_system_access_permission_context.cc`); app không đổi được. Hộp chọn mở sẵn ở **Phim (Movies)** (được phép). Tên thư mục hiện dưới nút Ghi; đóng hộp chọn mà chưa chọn thì app báo bằng lời là chưa ghi gì.
   - **Ghi những gì:** đánh dấu từng góc (mặc định: mọi góc đang có nguồn) và, nếu muốn, **Cả màn hình** (lưới như đang thấy, thành một video, kèm tiếng). Tiếng được ghi nếu đã chọn micro.
   - Mọi phần bắt đầu cùng một lúc, ghi thẳng xuống đĩa từng giây (Chrome để tên tạm `….crswap` đến khi dừng). Khi dừng, app lưu thêm nhật ký `_log.json`.
   - **Video từng góc là hình gốc của camera, SẠCH**: không khung xương, không chỉnh hiển thị, không lật gương. Video cả màn hình thì đúng như đang thấy (lật gương, chỉnh hiển thị, khung xương nếu đang bật), không có chú thích tên.
   - Đo ngày 6/12 (M2, Chrome headless, hình nặng như camera thật, YOLO + bàn tay): không ghi 30 khung/giây · ghi 4 góc + tiếng 28 · thêm cả màn hình 27. Quay cả màn hình tốn khoảng 1 khung/giây của YOLO. Số khung/giây thật luôn hiện dưới nút nhận diện.
   - **Chụp ảnh:** *Chụp từng góc* = mỗi góc một PNG là hình gốc camera (đủ độ phân giải, không lật); *Chụp cả màn hình* = một PNG của lưới như đang thấy, có khung xương nếu đang bật. Mỗi lần chụp được ghi vào nhật ký.
8. **Nhận diện tư thế** (phím Y): vẽ khung xương lên các góc đang hiện, chạy ngay trong Chrome. Các góc chia nhau lượt chạy; tốc độ hiện dưới nút. **Chọn model** (phím D):
   - **YOLO11 + bàn tay** (mặc định): YOLO11 thân 17 điểm (WebGPU; không có thì WASM) + bàn tay MediaPipe 21 điểm tìm riêng. Thấy được bàn tay cả khi camera chỉ quay tay (nhìn từ trên xuống).
   - **MediaPipe Holistic**: một model cho thân 33 điểm (có ngón cái, trỏ, út, gót, mũi chân) + hai bàn tay 21 điểm + mặt, một người. Model tìm người qua cái đầu trước, rồi tìm tay ở cổ tay của thân: khung hình phải có đầu và thân; chậm hơn YOLO. (YOLO11 + bàn tay thì khác: model tay MediaPipe Hand có bộ dò lòng bàn tay riêng, khung chỉ có tay cũng tìm được.)
   - Thử ngày 5/12 trên khung hình tự quay: cello nhìn nghiêng thì cả hai đều thấy tay bấm dây (YOLO 21 khung/giây, Holistic 13); camera nhìn xuống đàn tranh chỉ thấy bàn tay thì YOLO + bàn tay thấy đủ 21 điểm, Holistic không thấy tay và còn vẽ nhầm một "người" lên cái chuông.
   - YOLO chỉ có 17 điểm: với cánh tay là vai, khuỷu, cổ tay; **không có bàn tay**.
   - Mỗi góc chỉ vẽ **người lớn nhất** (người chơi, gần camera nhất): mặt người trên poster hay trên màn hình phản hồi ở phía sau cũng là "người" với YOLO.
   - **Trái / phải chỉ khi biết được, không bao giờ đoán:** trái/phải của một cơ thể nhận ra từ đầu và thân. Khi camera không thấy đầu và ít nhất một vai (ví dụ chỉ thấy cẳng tay và bàn tay, hay camera nhìn xuống tay), YOLO vẫn gọi điểm là "left_…" / "right_…" nhưng chỉ là đoán (nó đặt cả hai cổ tay vào một chỗ và đổi tên qua lại), còn MediaPipe đoán tay trái/phải lại ở mỗi khung. App vẽ những phần đó bằng **màu trung tính** (trắng ở bộ logo) và ghi `side: null` trong file; nhãn đoán của MediaPipe vẫn giữ trong trường `label` để đối chiếu (`score` = xác suất MediaPipe tự cho nhãn đó, 0,5–1, không phải độ tin cậy có bàn tay). Tay của Holistic theo cùng quy tắc. Nhãn MediaPipe đúng tới đâu trên hình của app thì **đo**, không đoán: `node tools/handedness_check.mjs <file>_skeleton.jsonl` so nó với bên biết chắc từ thân (tài liệu MediaPipe nói hai kiểu trái nhau về hình không lật gương). Một bàn tay bị tìm ra hai lần (cổ tay cách nhau dưới 1/3 bàn tay) chỉ giữ một. (Bản ngày 6/12 trước đó có "giữ màu cũ" cho ổn định: đã bỏ, vì đó là làm đẹp chứ không đúng.)
   - **Bàn tay, 21 điểm** (phím T): MediaPipe Hand Landmarker (Google, Apache-2.0) chạy trên một ô vuông quanh mỗi cổ tay YOLO tìm được (lệch theo hướng cẳng tay), nên bàn tay nhỏ trong khung rộng vẫn thấy. Góc nào YOLO không thấy cổ tay (ví dụ camera nhìn từ trên xuống chỉ thấy bàn tay) thì tìm bàn tay trên toàn khung hình. Chạy cách một khung để đỡ chậm. Bật bàn tay thì YOLO tự bật.
   - **Ngưỡng tin cậy điểm khớp** (0,2–0,8, mặc định 0,5): thấp hơn thì hiện nhiều khuỷu, cổ tay hơn (có điểm sai); cũng là ngưỡng để đi tìm bàn tay ở cổ tay. Khung xương không bao giờ vào video từng góc; nó có trong ảnh chụp và video cả màn hình. Nếu đang chiếu cho người chơi thì họ cũng thấy, nên cân nhắc với thiết kế nghiên cứu (nghiên cứu không dạy tư thế).
   - **Màu khung xương** (registry `js/palettes.js`): *Xanh / cam* (màu logo, mặc định), *Vàng / hồng sen* (tương phản cao, cho áo xanh hay cam), *Xanh đậm / đỏ, viền trắng* (nền sáng, áo trắng). Bên trái người chơi một màu, bên phải một màu. Chỉ đổi màu khung xương, không bao giờ đổi màu hình.
   - **Số đo góc khớp, theo độ** (phím A; mục "Số đo góc khớp" trong menu): bấm vào khớp trên **hình người** (vẽ như trong gương: bên trái người chơi bên trái, màu bên trái) hoặc **hình bàn tay** để đo / thôi đo. Khớp đã chọn hiện đúng cung tròn được đo, y như trên video. Nút nhanh: Cánh tay · Chân · Mọi đốt ngón · Cổ và lưng · Bỏ hết; chọn góc camera nào hiện số (chip 1–4).
     - Đo được: vai (hông–vai–khuỷu), khuỷu (vai–khuỷu–cổ tay), cổ tay (khuỷu của thân → cổ tay → khớp gốc ngón giữa của bàn tay; cần thấy cả khuỷu và bàn tay), đầu/cổ và lưng (so với phương thẳng đứng, 0° = thẳng), hông (vai–hông–gối: ngồi thẳng khoảng 90°, đứng 180°), đầu gối (hông–gối–cổ chân), cổ chân (gối–cổ chân–mũi chân; **chỉ với MediaPipe Holistic**, vì YOLO không có điểm bàn chân; với YOLO app không ra số chứ không đoán), mọi đốt ngón (khớp gốc, giữa, đầu; mọi bàn tay thấy được). 180° = thẳng hàng. Khớp nào model đang chọn không đo được thì bộ chọn ghi rõ (suy ra từ registry khung xương).
     - **Đây là góc nhìn thấy trong hình của camera đó (2D)**: đúng khi khớp cử động trong mặt phẳng đối diện camera (khuỷu nhìn từ bên hông); nhìn chéo thì số lệch. Góc thật (3D) cần ít nhất 2 camera đã hiệu chỉnh (còn làm tiếp).
     - Cổ tay chỉ đo khi bàn tay được tìm thấy NGAY TẠI cổ tay của thân đó (hoặc do Holistic gắn); bàn tay tìm thấy ở chỗ khác trong hình không bao giờ bị ghép (tay bắt chéo sẽ ghép nhầm tay kia). Chọn đốt ngón thì bàn tay tự bật.
     - Không thấy đầu và vai thì không biết bên: khớp đã chọn được đo trên tay / chân đang thấy, màu trung tính; CSV ghi vào cột `_X`, không ghi vào cột trái / phải.
     - Bảng số đo theo thời gian: `node tools/angles_csv.mjs <file>_skeleton.jsonl` → `<file>_angles.csv` (sinh từ file khung xương, cùng định nghĩa với màn hình, mọi khớp; ô trống = khung đó không đo được; cột `side_known` 1/0; cột `_L` / `_R` chỉ khi biết bên, `_X` = không rõ bên).
   - **File khung xương** (khi đang ghi và đang bật nhận diện): `…_skeleton.jsonl`, xem mục *Dữ liệu ghi được* dưới đây. Đây là **bản thô**.
9. **Menu thu gọn** (phím H hoặc nút ‹): bảng điều khiển ẩn hẳn, các góc chiếm cả bề rộng. Nút ☰ nổi ở góc trên bên trái (hoặc phím H) mở lại.
10. **Lưu nhật ký thao tác:** ghi mỗi lần đổi góc, bố cục, bật/tắt, lật gương, màu khung xương, micro, chụp ảnh, bắt đầu / dừng ghi, kèm giờ (ISO) và `ms` tính từ lúc mở trang.
    - Mỗi dòng có ảnh chụp *điều người chơi đang thấy*: các góc hiện, góc lớn, màn hình bật hay tắt, chỉnh hiển thị, chỉnh camera, YOLO bật hay tắt, bảng màu.
    - Đây là dữ liệu "góc nào được chọn, lúc nào".
11. **Chia sẻ qua Zoom / Google Meet** (mục gập cuối menu, vi + en): chia sẻ CỬA SỔ Chrome rồi bấm P để ẩn menu; góc lật gương thì người xem cũng thấy lật; Zoom: bật "Original sound for musicians" (chỉ app Zoom trên máy tính); Meet: tắt "Noise cancellation" nếu có; muốn app hiện như một camera thì dùng OBS Virtual Camera. App không tích hợp thẳng với Zoom: hình và tiếng chỉ rời máy qua chính Zoom/Meet.

`?auto=3` trên địa chỉ: tự gán 3 camera đầu tiên vào các góc còn trống. `?pose=1`: bật YOLO ngay khi mở. `?hands=1`: bật cả bàn tay.

Camera nào mở không được: app thử 3 lần (mở lần lượt từng camera, không mở cùng lúc), rồi ghi lỗi bằng lời và hiện nút **Mở lại**. Rút ra cắm lại cũng được thử lại.

### Lưới xếp thế nào khi thêm hoặc rút camera

- Cắm thêm webcam: nó chỉ hiện trong danh sách chọn, **không tự chen vào lưới**. Lưới chỉ đổi khi bạn chọn nó cho một góc.
- Lưới xếp theo **số góc** (Góc 1 → 4), không theo thứ tự cắm, và **tự chọn số cột cho hình to nhất** theo khung màn hình: ví dụ 2 camera 16:9 trên màn hình rộng thì xếp trên dưới (to hơn để cạnh nhau); 3 hoặc 4 nguồn thường là 2 × 2. "Một hàng" thì xếp tất cả thành một hàng.
- Điền vào một góc số nhỏ hơn thì các góc sau dịch xuống một ô (ví dụ đang dùng Góc 1, 2, 4 thì Góc 4 nằm ô thứ ba; thêm Góc 3 thì Góc 4 dời sang ô thứ tư).
- Rút một webcam đang dùng: ô của nó **giữ nguyên chỗ** (màn hình đen, ghi "không thấy (đã rút?)"), các góc khác không xê dịch. Cắm lại thì hình tự về.

## Dữ liệu ghi được / Recording output

Mọi file của một lần ghi có cùng dấu giờ `mirrorrim_<giờ>_…` và nằm cùng thư mục. / *Every file of one recording shares the stamp `mirrorrim_<time>_…` and the folder.*

| File | Nội dung | Contents |
|---|---|---|
| `…_view1_<camera>.webm` … `view4` | Hình gốc camera (VP9), sạch: không khung xương, không chỉnh hiển thị, không lật | The camera's own picture (VP9), clean: no skeleton, no display adjustment, not mirrored |
| `…_audio_<micro>.webm` | Tiếng micro (Opus 192 kbps), xử lý giọng nói của trình duyệt tắt | Microphone (Opus 192 kbps), browser speech processing off |
| `…_screen.webm` | Lưới như đang thấy (VP9, tối đa 1920 × 1080, ~30 khung/giây) + tiếng | The grid as seen (VP9, at most 1920 × 1080, ~30 fps) + sound |
| `…_skeleton.jsonl` | Khung xương **thô**, mỗi khung đã nhận diện một dòng | **Raw** skeletons, one line per detected frame |
| `…_log.json` | Nhật ký thao tác + `recording.files` (start_ms, stop_ms từng file) | Event log + `recording.files` (each file's start_ms, stop_ms) |
| `…_snap_view1_<camera>.png`, `…_snap_screen.png` | Ảnh chụp (gốc từng góc; cả màn hình) | Snapshots (each view's own picture; the whole screen) |

**Một đồng hồ / One clock.** `ms` = mili giây từ lúc mở trang (`performance.now()`, không nhảy khi đồng hồ máy được chỉnh); giờ thật = `page_opened + ms`. Nhật ký, `start_ms` / `stop_ms` của mọi file và mọi dòng khung xương đều dùng nó. Đo ngày 6/12: độ dài file góc và file tiếng khớp `stop_ms − start_ms` trong khoảng 15–60 ms; riêng file cả màn hình, sự kiện "bắt đầu" của Chrome đến trễ ~300 ms so với khung đầu, nên nhật ký có thêm `start_call_ms` (lúc mọi phần được bật cùng một nhịp). Muốn khớp chính xác từng khung giữa các file: vỗ tay một cái lúc bắt đầu. / *`ms` = milliseconds since the page opened; the log, every file's start/stop and every skeleton line use it. Measured: view and sound files match `stop_ms − start_ms` within 15–60 ms; the screen file's start event came ~300 ms late, hence `start_call_ms`. For frame-exact sync, clap once at the start.*

**File khung xương là BẢN THÔ / The skeleton file is RAW.** Dòng 1 là phần đầu giải thích mọi trường (vi + en) và tên điểm (lấy từ `js/skeletons.js`). Mỗi dòng sau: `ms`, `view`, `camera`, `det`, `model`, `w`, `h`, `people` (điểm `[x, y, độ tin cậy]` theo **pixel hình gốc camera, không lật gương**; giữ cả điểm dưới ngưỡng hiển thị; nhiều nhất 1 người), `hands` (`null` = khung này không tìm bàn tay, `[]` = tìm mà không thấy; `side_from` cho biết trái/phải lấy từ thân hay là nhãn của MediaPipe). Nó chỉ có những gì lớp vẽ trực tiếp đã thấy, ở tốc độ trực tiếp: các góc đang hiện chia nhau một model, **mỗi góc khoảng 5–8 khung/giây**, và chỉ các góc đang hiện trên màn hình. **Số liệu nghiên cứu tính lại sau buổi trên video sạch của từng góc**, đủ khung/giây. / *Line 1 is a header explaining every field. Points are in pixels of the camera's own picture, never mirrored. It holds only what the live overlay saw, about 5–8 frames per second per view, views on screen only. Research numbers are computed again after the session from each view's clean video.*

**Thời lượng file .webm / .webm duration.** Chrome ghi .webm không có thời lượng và mục lục (ffprobe: `duration=N/A`): phát được, nhưng vài phần mềm tua chậm hoặc không biết file dài bao lâu. Sửa sau buổi, không nén lại: `tools/remux.sh <thư mục>` (cần ffmpeg) → file `…_remux.webm` bên cạnh. Gói tiếng Opus đầu tiên (~0,06 s) ffmpeg báo "Error parsing Opus packet header": do Chrome, phần còn lại nguyên vẹn. / *Chrome writes .webm without duration or index; `tools/remux.sh <folder>` re-packs them without re-encoding.*

## Cấu trúc (không build, không framework)

| File | Việc |
|---|---|
| `js/strings.js` | Registry chữ hiện trên màn hình, EN + VI ngang nhau |
| `js/layouts.js` | Registry bố cục và độ phân giải, `arrange()` tính lưới |
| `js/store.js` | Một state, một đường ghi (`dispatch`). Nhật ký sinh từ chuỗi action |
| `js/media.js` | Mở/đóng camera và micro cho khớp state (mỗi camera một stream, một stream micro) |
| `js/recorder.js` | Ghi một buổi: các góc đã chọn, tiếng, cả màn hình, khung xương, rồi nhật ký; mọi phần cùng một nhịp, cùng đồng hồ |
| `js/clock.js` | MỘT đồng hồ của buổi (`ms` từ lúc mở trang) |
| `js/folder.js` | MỘT thư mục lưu (ghi hình, ảnh chụp, khung xương); thư mục bị xoá thì lần sau hỏi lại |
| `js/skeleton-log.js` | File khung xương thô (JSONL): phần đầu giải thích trường + mỗi khung một dòng |
| `js/composite.js`, `js/tick-worker.js` | Cả màn hình như đang thấy, vẽ vào một canvas (cho ảnh chụp và video cả màn hình); nhịp vẽ chạy trong worker để không chậm khi cửa sổ bị che |
| `js/palettes.js` | Registry màu khung xương |
| `js/angles.js` | Registry số đo góc khớp (3 điểm theo tên điểm) + hàm tính, dùng chung cho màn hình và `tools/angles_csv.mjs` |
| `js/joint-picker.js` | Bộ chọn khớp bằng hình (hình người như trong gương + hình bàn tay), vẽ từ registry khung xương và registry góc |
| `js/meter.js` | Thanh mức tiếng micro (đọc thẳng từ luồng tiếng, không qua state) |
| `js/panel.js` | Bảng điều khiển (thu gọn được), dựng một lần từ các registry; `update()` chỉ đổi chữ, giá trị, lớp |
| `js/stage.js` | Sân khấu: mỗi góc một ô (video + lớp vẽ + nhãn), xếp theo `arrange()` |
| `js/overlay.js` | Vẽ khung xương YOLO và bàn tay MediaPipe lên một góc |
| `js/keys.js` | Registry phím tắt |
| `js/dom.js` | Hàm dựng phần tử và thanh trượt dùng chung (kéo = xem trước, không ghi nhật ký; thả = ghi) |
| `js/boot-guard.js` | Có lỗi thì hiện chữ đỏ trên trang thay vì trang trắng; `?reset=1` xoá cài đặt đã lưu |
| `serve.py` | Máy chủ trên máy, không cho Chrome lưu đệm |
| `js/names.js` | Tên hiển thị (đánh số khi trùng tên; ⧉ cho màn hình chia sẻ), tính ra từ state |
| `js/controls.js` | Registry chỉnh hình: chỉnh trên camera và chỉnh hiển thị |
| `js/pose.js` | Vòng chạy nhận diện chung: chia lượt các góc, gọi model đang chọn, báo tốc độ |
| `js/detectors.js` | Registry model (YOLO11 + bàn tay, MediaPipe Holistic); thêm model = thêm một file `det-*.js` + một dòng |
| `js/det-yolo.js`, `js/det-holistic.js` | Hai model, cùng trả về `{people, hands}` theo điểm ảnh của video |
| `js/hands.js`, `js/mp.js` | Bàn tay MediaPipe (quanh cổ tay hoặc toàn khung) và bộ nạp MediaPipe dùng chung |
| `js/skeletons.js` | Registry khung xương (COCO 17, MediaPipe 33, bàn tay 21): tên điểm, nối điểm nào; bên trái và cánh tay suy ra từ tên điểm |
| `models/yolo11n-pose.onnx` | Model (SINH RA bởi `tools/export_model.py`; Ultralytics, AGPL-3.0) |
| `vendor/onnxruntime-web/` | Thư viện chạy model (lấy bằng `tools/vendor_ort.sh`; MIT) |
| `vendor/mediapipe/`, `models/hand_landmarker.task`, `models/holistic_landmarker.task` | MediaPipe Tasks Vision, model bàn tay và model Holistic (lấy bằng `tools/vendor_mediapipe.sh`; Apache-2.0) |
| `js/brand.js` | Tên app ở MỘT chỗ (tên, slug cho tên file và khoá lưu, khoá lưu cũ). `index.html` và `js/boot-guard.js` chạy trước module nên chép lại tay: đổi cùng lúc |
| `logo.svg` | Logo chữ vẽ bằng khung xương; nửa phải là nửa trái lật qua ống kính "o" (dùng cho nền tối) |
| `favicon.svg` | Biểu tượng: ống kính "o" của logo, con ngươi chia đôi bởi trục gương (trái xanh, phải cam) |
| `css/app.css` | Một giao diện tối theo màu logo (xanh = bật / bên trái, cam = bên phải); dùng hết khung, không giới hạn bề rộng |
| `tools/no_emoji.py` | Hàng rào không emoji, tự thử hai chiều |
| `tools/remux.sh` | Sửa thời lượng / mục lục file .webm sau buổi (ffmpeg -c copy, không nén lại) |
| `tools/angles_check.mjs` | Kiểm hai chiều phép đo góc (vuông 90°, thẳng 180°, điểm không chắc thì không ra số, tên điểm có thật) |
| `tools/angles_csv.mjs` | File khung xương → bảng số đo góc theo thời gian (CSV, sinh ra, chạy lại được) |
| `tools/handedness_check.mjs` | Đo nhãn trái/phải của MediaPipe đúng bao nhiêu so với bên biết chắc từ thân, theo từng mức `score`, có khoảng 95%; `--self-test` tự thử hai chiều |
| `tools/hands_check.mjs` | Kiểm hai chiều phần gộp bàn tay bị tìm ra hai lần, và không có gì bịa bên từ khung trước; chạy bằng Node, không cần trình duyệt |
| `tools/smoke.mjs` | Test khói trong Chrome headless với camera và micro GIẢ: ghi, chụp, kiểm từng file, console sạch (ĐẠT / TRƯỢT) |

Kiểm: `python3 tools/no_emoji.py` · `node tools/hands_check.mjs` · `node tools/handedness_check.mjs --self-test` · `node tools/angles_check.mjs` · `node tools/smoke.mjs [số camera 1–4] [địa chỉ, mặc định http://127.0.0.1:8770/]` (cần Node 22+, Chrome; camera và micro giả, không đụng thiết bị thật)

## Còn làm tiếp

- Cửa sổ riêng cho TV, để bảng điều khiển vẫn nằm trên laptop.
- Tính lại khung xương từ video sạch sau buổi (đủ khung/giây, mọi góc), cùng định dạng với file thô.
- Đo lại khung/giây khi ghi trên máy thật với camera thật (số đo hiện có là headless, camera giả).
- Chạy YOLO trong Web Worker cho máy không có WebGPU.
- Bảng ChArUco và đồng bộ với bộ phân tích 3D.
