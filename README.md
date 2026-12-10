# MirrorriM

<img src="logo.svg" alt="MirrorriM" width="420">

**Camera làm gương tăng cường** (*camera as augmented mirror*). Xem mình trực tiếp từ tối đa **bốn camera** cắm dây, trên laptop hoặc TV.

**Tên:** "MirrorriM" đọc xuôi hay ngược đều như nhau, như soi gương. Chữ "o" ở giữa là trục gương, cũng là ống kính. Trong logo, chữ được vẽ bằng khung xương giống lớp nhận diện của app (xương + khớp; nửa trái xanh, nửa phải cam), nửa sau là nửa trước lật qua trục. Viết thường thì là "MirrorriM"; chữ lật chỉ có trong logo. Tên cũ (đến 5/12/2026): MultiCam; cài đặt đã lưu dưới tên cũ được chuyển sang tự động.

Dựng cho nghiên cứu *Seeing Strain*, nhưng ai có vài webcam ở nhà cũng dùng được.

**Dùng ngay / Use it:** https://anhthuphan.com/mirrorrim/ (Chrome trên máy tính; hình và tiếng chỉ ở trên máy bạn, không gửi đi đâu).

**In English.** MirrorriM turns up to four wired cameras into one live, multi-angle mirror on a laptop or TV, so a musician can see themselves play from angles a wall mirror cannot show (side, back, above). It can use phones as wireless cameras (up to four, one per view: the phone scans a QR code, its picture comes straight over the Wi-Fi, no server), share a screen or window into a view, draw a live skeleton (YOLO11 body + MediaPipe hands, or MediaPipe Holistic) in a choice of colour sets, show joint angles in degrees (chosen by clicking joints on a body and a hand drawing; 2D, as each camera sees them), adjust each picture, take snapshots, and record on one clock: each chosen view as a clean video, the microphone as its own sound file, optionally the whole screen as seen (with the skeleton and the sound), a raw skeleton file (JSON Lines) and an event log. An in-app guide explains how to share it on Zoom or Google Meet. Everything runs in the browser: video and sound never leave the computer (a phone's picture goes only from the phone to the computer, over your own network). Built for the *Seeing Strain* study of musicians' movement; free to use at home. The name reads the same both ways, like a mirror.

## Giấy phép / License

Mã của MirrorriM: **GNU AGPL-3.0** (file `LICENSE`), vì app dùng model YOLO11 của Ultralytics (AGPL-3.0). Sửa rồi đưa lên mạng thì phải mở mã phần đã sửa theo cùng giấy phép.
*MirrorriM's code is licensed under the GNU AGPL-3.0 (see `LICENSE`), because it ships Ultralytics' YOLO11 model (AGPL-3.0).*

| Phần đi kèm / Bundled | Giấy phép / License |
|---|---|
| `models/yolo11n-pose.onnx` (Ultralytics YOLO11, xuất bằng `tools/export_model.py`) | AGPL-3.0 |
| `vendor/onnxruntime-web/` (Microsoft ONNX Runtime Web) | MIT (`vendor/onnxruntime-web/LICENSE`) |
| `vendor/mediapipe/`, `models/hand_landmarker.task`, `models/holistic_landmarker.task` (Google MediaPipe) | Apache-2.0 (`vendor/mediapipe/LICENSE`) |
| `vendor/qrcode-generator/` (Kazuhiko Arase, vẽ mã QR / draws QR codes) | MIT (`vendor/qrcode-generator/LICENSE`) |

## Chạy

```sh
./run.sh            # mở http://localhost:8770 trong Chrome
```

Cần Chrome. Trang phải chạy qua `localhost`, không mở thẳng file: Chrome chặn module JS khi mở từ `file://`, còn `localhost` thì được dùng camera.

Sửa file js/css xong thì chạy `node tools/stamp.mjs` trước khi commit (xem bảng công cụ: dấu phiên bản để bản đã đăng tới máy người dùng ngay).

`run.sh` chạy `serve.py`: máy chủ chỉ trên máy này, báo Chrome **không lưu đệm** (để sau khi sửa app không bị ghép file cũ với file mới thành trang trắng). Nếu có lỗi, trang hiện lỗi bằng chữ đỏ ở trên cùng; `?reset=1` xoá các cài đặt đã lưu.

## Dùng

1. Bấm **Cho phép dùng camera** rồi chấp nhận câu hỏi của Chrome.
2. Ở mỗi **Góc 1–4**, chọn một camera.
   - Webcam cùng loại thường trùng tên; app tự đánh số **#1, #2…** và chọn theo mã riêng của từng thiết bị, không theo tên.
   - Mỗi camera chỉ được nằm ở một góc.
   - **Chia sẻ màn hình / cửa sổ:** trong danh sách chọn camera của mỗi góc có dòng cuối "⧉ Chia sẻ màn hình / cửa sổ…"; dưới danh sách cũng có nút "⧉ Chia sẻ màn hình" (dùng nút này nếu Chrome đòi một cú bấm). Chrome hỏi chia sẻ gì (cả màn hình, một cửa sổ, một tab), rồi nguồn đó chiếm góc ấy như một camera, tên "⧉ Màn hình 1", "⧉ Cửa sổ 2"…: ghi hình, chỉnh hiển thị và YOLO đều dùng được. Màn hình chia sẻ không bao giờ lật gương (chữ phải đọc được), dù góc đó đang đặt "lật gương".
     - Bảng chọn của Chrome mở sẵn ở mục "Window" (chia sẻ tab thì Chrome gắn thanh báo lên MỌI tab); không liệt kê chính MirrorriM; không có nút "Share this tab instead"; chọn xong vẫn ở lại MirrorriM (không nhảy sang cửa sổ vừa chia sẻ).
     - Dừng: nút "✕ Dừng chia sẻ" trong thẻ của góc đó, hoặc chọn lại camera / "(không dùng)" cho góc đó: góc nào không còn hiện nó nữa thì chia sẻ tự dừng và thanh của Chrome biến mất. Bấm "Stop sharing" của Chrome cũng được, góc tự trống. Thanh "Sharing …" là của Chrome, trang web không ẩn được.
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
7. **● Chụp và quay** là một bảng có hình (lần đầu sẽ hỏi chọn thư mục; ảnh chụp và bản ghi cùng vào thư mục đó):

   |  | **Từng góc** (hình các góc riêng nhau) | **Cả màn hình** (hình lưới như đang thấy, có người que khi bật nhận diện) |
   |---|---|---|
   | ◉ Chụp | mỗi góc một PNG, hình gốc camera | một PNG của lưới như đang thấy, có khung xương |
   | ● Quay | bấm ✓1 ✓2… chọn góc nào được quay: mỗi góc một video sạch | ✓ cả màn hình: một video như đang thấy, có khung xương, kèm tiếng |
   | ♪ Tiếng | micro đang chọn, hoặc "không" | |

   Rồi bấm **● Bắt đầu quay**. (Trước 6/12/2026 phần này là các ô đánh dấu lẫn trong chữ; người dùng không thấy là quay được cả màn hình có khung xương.)
   - **Thư mục:** chọn thư mục nào cũng được, **trừ nguyên** thư mục nhà (mang tên bạn), Desktop, Documents, Downloads, Library và thư mục hệ thống: Chrome báo "contains system files". Thư mục con bên trong thì được, ví dụ `Desktop/MirrorriM` (bấm "New Folder" để tạo). Đây là luật của Chrome để trang web không ghi được vào cả Desktop hay cả thư mục nhà (danh sách trong mã Chromium, `chrome_file_system_access_permission_context.cc`); app không đổi được. Hộp chọn mở sẵn ở **Phim (Movies)** (được phép). Tên thư mục hiện dưới bảng chụp và quay; đóng hộp chọn mà chưa chọn thì app báo bằng lời là chưa ghi gì.
   - **Quay gì:** mặc định mọi góc đang có nguồn; cả màn hình thì bật nút "✓ cả màn hình". Tiếng được ghi nếu đã chọn micro.
   - Mọi phần bắt đầu cùng một lúc, ghi thẳng xuống đĩa từng giây (Chrome để tên tạm `….crswap` đến khi dừng). Khi dừng, app lưu thêm nhật ký `_log.json`.
   - **Video từng góc là hình gốc của camera, SẠCH**: không khung xương, không chỉnh hiển thị, không lật gương. Video cả màn hình thì đúng như đang thấy (lật gương, chỉnh hiển thị, khung xương nếu đang bật), không có chú thích tên.
   - Đo ngày 6/12 (M2, Chrome headless, hình nặng như camera thật, YOLO + bàn tay): không ghi 30 khung/giây · ghi 4 góc + tiếng 28 · thêm cả màn hình 27. Quay cả màn hình tốn khoảng 1 khung/giây của YOLO. Số khung/giây thật luôn hiện dưới nút nhận diện.
   - **Chụp ảnh:** cột *Từng góc* = mỗi góc một PNG là hình gốc camera (đủ độ phân giải, không lật); cột *Cả màn hình* = một PNG của lưới như đang thấy, có khung xương nếu đang bật. Mỗi lần chụp được ghi vào nhật ký.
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
- Lưới xếp theo **số góc** (Góc 1 → 4), không theo thứ tự cắm.
  - **Lưới luôn cho hình to nhất (từ 9/12/2026)**: app thử mọi cách chia các góc (giữ thứ tự 1 → 4) thành hàng, các góc cùng chiều cao, và chọn cách mà hình phủ nhiều diện tích nhất của khung. Mỗi ô đúng **hình dạng của hình nó chứa**, đọc từ chính video: điện thoại dựng đứng là ô dọc 9:16, camera 16:9 hay 4:3 là ô ngang; xoay điện thoại thì ô đổi theo ngay. Không còn viền đen trong ô; chỗ trống chỉ còn quanh các ô.
    - Ví dụ: màn siêu rộng 32:9 với 4 camera → một hàng; ultrawide 21:9 → 2 × 2; 4 điện thoại dựng đứng trên laptop → một hàng.
    - **2 camera trên laptop đang mở menu → trên dưới**, vì mỗi hình cao hơn hẳn (khung 1172 × 982: tổng 836 nghìn px² so với 378 nghìn khi để cạnh nhau). Cạnh nhau kiểu Final Cut (quy tắc ngày 6/12) chỉ còn khi khung rộng hơn 16:9 (ultrawide, hoặc ẩn menu trên màn rộng), hoặc khi hai cách chênh dưới 1%. Muốn luôn cạnh nhau thì chọn **"Một hàng" (R)**.
  - "Một hàng" thì xếp tất cả thành một hàng, to nhất có thể.
  - **"Một góc lớn" (F) = ghim một góc**: góc đó lớn, các góc kia cao bằng một phần ba, đặt bên cạnh (cột) hoặc bên dưới (hàng), tuỳ chỗ nào cho góc lớn to hơn. Bấm một góc nhỏ hay phím 1–4 để đổi góc được ghim; bấm vào góc lớn thì về lưới. App nhớ góc được ghim cả khi tải lại trang.
- Điền vào một góc số nhỏ hơn thì các góc sau dịch xuống một ô (ví dụ đang dùng Góc 1, 2, 4 thì Góc 4 nằm ô thứ ba; thêm Góc 3 thì Góc 4 dời sang ô thứ tư).
- Rút một webcam đang dùng: ô của nó **giữ nguyên chỗ** (màn hình đen, trên ô ghi tên camera, "không thấy (đã rút?)" và cách bỏ góc đó), các góc khác không xê dịch. Cắm lại thì hình tự về.
- Camera **chỉ nhớ từ lần trước** mà lần này không cắm thì **không chiếm ô nào** (9/12/2026: «sao 1 camera mà vẫn 2 ô?»): menu của góc đó ghi "không thấy (chưa cắm?)", cắm vào là góc hiện ra. Giữ chỗ chỉ dành cho camera đã thấy trong lần mở trang này. Danh sách camera của góc đó vẫn hiện camera ấy là đang chọn ("camera nhớ từ lần trước · chưa cắm"), nên chọn **(không dùng)** là bỏ hẳn được (trước đây danh sách hiện sẵn "(không dùng)" trong khi góc vẫn giữ camera, nên chọn lại không có tác dụng).

## Điện thoại làm camera / Phones as cameras

Mỗi góc có thể là một điện thoại (tối đa 4, như camera). Điện thoại gửi hình **thẳng tới máy này qua Wi-Fi** (WebRTC), không qua máy chủ nào, không cài app: chỉ cần trình duyệt của điện thoại (Safari trên iPhone, Chrome trên Android).

1. Điện thoại và máy tính **cùng một Wi-Fi**.
2. Trong danh sách nguồn của một góc chọn **"☏ Điện thoại qua Wi-Fi…"**: thẻ của góc hiện một mã QR.
3. Mở camera của điện thoại, quét mã, mở trang hiện ra, bấm **Bật camera** (cho phép camera).
4. Điện thoại hiện mã QR của nó: **đưa trước camera nào đang hiện trên màn hình máy tính cũng được** (cách 20–40 cm; máy tính đọc mã ở mọi góc; ô "Đọc thêm bằng một camera không có trên màn hình" chỉ cần khi không góc nào là camera của máy), hoặc bấm **Chép mã** trên điện thoại rồi dán vào ô mã trên máy tính (iPhone và Mac cùng Apple ID: chép bên này, dán bên kia). Không cần vội: điện thoại chờ tới khi máy tính đọc được mã (thử: đọc sau 100 giây vẫn nối ngay).
5. Góc hiện hình điện thoại, tên "☏ Điện thoại 1"…; nhận diện, ghi, chụp, lật gương dùng như camera. Trên điện thoại chọn được camera (sau, trước, góc rộng) và chất lượng (1280 × 720 hay 1920 × 1080), đổi lúc đang gửi cũng được.
6. Ngắt: nút **Ngắt** trên điện thoại, hoặc chọn nguồn khác / "(không dùng)" cho góc đó trên máy tính. Hai bên đều báo.

Nói thẳng những gì nó là và không là / *What it is and is not:*
- **Hình đi qua mạng nên bị nén**, và khi Wi-Fi bận điện thoại tự hạ kích thước hay số khung/giây. App không giấu: thẻ của góc ghi số thật đang tới (`1280 × 720 · 30/s · 4.1 Mb/s · đệm 40 ms`), và khi ghi có **file đường truyền** `…_links.jsonl` (mỗi điện thoại mỗi giây: kích thước, khung/giây, khung bỏ, số lần đứng hình, kbps, thời gian chờ trong bộ đệm, thời gian đi-về).
- **Độ trễ chỉ đo được một phần**: thời gian chờ trong bộ đệm và thời gian đi-về của mạng thì có; thời gian quay, nén và đi một chiều thì trình duyệt không cho biết. Vì vậy hình điện thoại **trễ hơn tiếng micro một khoảng chưa biết chính xác**. Cần khớp từng khung thì vỗ tay một cái lúc bắt đầu (thấy ở mọi góc, nghe ở micro) rồi khớp sau buổi.
- **Video góc điện thoại trong bản ghi là hình ĐÃ TỚI máy tính, được máy tính nén lại lần nữa** (VP9), không phải chất lượng gốc của điện thoại. Cho số liệu nghiên cứu cần chất lượng gốc thì xem "Còn làm tiếp".
- **Mạng chặn**: Wi-Fi trường học, khách sạn, quán hay chặn các máy nói chuyện với nhau; khi đó 15 giây vẫn không nối được và app nói vậy. Dùng Wi-Fi nhà, một router riêng, hoặc điểm phát của điện thoại. App không dùng máy chủ chuyển tiếp (nếu dùng thì hình sẽ đi qua máy chủ người khác).
- Giữ trang điện thoại mở và màn hình sáng (app xin giữ màn hình sáng; khoá máy hay chuyển app là hình dừng, thẻ của góc báo "không có hình tới").
- **Riêng tư**: mã kết nối (địa chỉ trong mạng nhà, một mật khẩu dùng một lần) nằm sau dấu `#` của địa chỉ, không bao giờ gửi tới máy chủ của trang, và trang điện thoại xoá nó khỏi địa chỉ ngay khi mở.
- Máy tính chạy bản trên ổ đĩa (`localhost`) thì trang cho điện thoại lấy từ bản đã đăng (`https://anhthuphan.com/mirrorrim/phone.html`), vì điện thoại cần https mới được dùng camera; hai bản phải cùng phiên bản mã (khác thì cả hai bên báo).
- **Đã thử**: Chrome headless trên Mac, máy tính + 4 "điện thoại" là các cửa sổ khác của cùng Chrome, camera giả (`tools/phones_smoke.mjs`: mã đưa trước một camera đang hiện ở một góc, mã đưa trước camera ngoài màn hình, mã đọc sau 100 giây, mã dán; không điện thoại nào tự rớt).
- **Lần thử đầu trên iPhone thật (6/12/2026, Brave)**: không nối được, vì hai lỗi, đều đã sửa: (1) máy tính chỉ đọc mã bằng một camera không có trên màn hình, trong khi người ta đưa mã trước camera mình đang thấy; (2) điện thoại tự thử nối trước, máy tính chưa đọc kịp thì điện thoại bỏ cuộc và báo "mất kết nối" (nay điện thoại chỉ chờ máy tính gọi tới). Hộp lỗi đỏ khi đó là lỗi của chính Brave (script nó chèn vào trang), nay không hiện nữa. **Lần thử thứ hai (6/12/2026 tối) nối được**: nhật ký của người dùng ghi điện thoại là nguồn ở góc 1 ("Back Triple Camera", hình dọc 720 × 1280), nhận diện chạy, ghi được, có file đường truyền.
- **Cập nhật tới ngay (từ khuya 6/12/2026)**: Cloudflare (trước anhthuphan.com) cho trình duyệt giữ file JavaScript 4 giờ, nên trước đây sau mỗi lần cập nhật máy người dùng vẫn chạy bản cũ (6/12: «đã có thấy đổi gì đâu?»). Nay mỗi file js/css mang dấu phiên bản theo nội dung (`tools/stamp.mjs`): file đổi thì địa chỉ đổi, trình duyệt phải tải mới. Tải lại trang (Cmd+R) là có bản mới; trang mở trong vòng 10 phút trước đó có thể cần tải lại một lần nữa. **Số bản** hiện ở cuối menu và cuối trang điện thoại, và được ghi vào nhật ký, file khung xương, file đường truyền. Điện thoại chạy bản khác máy tính thì máy tính báo bằng chữ (tải lại trang trên điện thoại rồi ghép lại).

*Pick "☏ Phone over Wi-Fi…" in a view's list, scan the QR code with the phone, press "Turn the camera on", then show the phone's QR code to the computer's camera (or copy and paste it). The picture comes straight over your Wi-Fi, through no server. It is compressed, and the phone lowers size or frame rate when the network is busy: what arrives is shown on the view and written to `…_links.jsonl` while recording. Delay is only partly measurable (buffer wait and round trip), so clap once at the start for frame-exact sync. A phone view's recording is the received picture re-encoded by the computer, not the phone's original quality. Networks that isolate devices (school, hotel, café Wi-Fi) block it. Tested headless with fake cameras, and on a real iPhone (6/12/2026: connected, recorded, links file written).*

## Dữ liệu ghi được / Recording output

Mọi file của một lần ghi có cùng dấu giờ `mirrorrim_<giờ>_…` và nằm cùng thư mục. / *Every file of one recording shares the stamp `mirrorrim_<time>_…` and the folder.*

| File | Nội dung | Contents |
|---|---|---|
| `…_view1_<camera>.webm` … `view4` | Hình gốc camera (VP9), sạch: không khung xương, không chỉnh hiển thị, không lật | The camera's own picture (VP9), clean: no skeleton, no display adjustment, not mirrored |
| `…_audio_<micro>.webm` | Tiếng micro (Opus 192 kbps), xử lý giọng nói của trình duyệt tắt | Microphone (Opus 192 kbps), browser speech processing off |
| `…_screen.webm` | Lưới như đang thấy (VP9, tối đa 1920 × 1080, ~30 khung/giây) + tiếng | The grid as seen (VP9, at most 1920 × 1080, ~30 fps) + sound |
| `…_skeleton.jsonl` | Khung xương **thô**, mỗi khung đã nhận diện một dòng | **Raw** skeletons, one line per detected frame |
| `…_links.jsonl` | Có điện thoại: mỗi điện thoại mỗi giây, hình đã tới ra sao (kích thước, khung/giây, khung bỏ, kbps, chờ bộ đệm, đi-về); dòng 1 giải thích trường | With phones: how each phone's picture arrived, once a second; line 1 explains the fields |
| `…_log.json` | Nhật ký thao tác + `recording.files` (start_ms, stop_ms từng file) | Event log + `recording.files` (each file's start_ms, stop_ms) |
| `…_snap_view1_<camera>.png`, `…_snap_screen.png` | Ảnh chụp (gốc từng góc; cả màn hình) | Snapshots (each view's own picture; the whole screen) |
| `…_last90s_…` | **Lưu 90 giây vừa qua** (mục ⟲): cùng các loại file trên (góc, tiếng, cả màn hình, khung xương, đường truyền), nhật ký có `clip` | **The last 90 seconds** (⟲): the same kinds of files, log with `clip` |

**Một đồng hồ / One clock.** `ms` = mili giây từ lúc mở trang (`performance.now()`, không nhảy khi đồng hồ máy được chỉnh); giờ thật = `page_opened + ms`. Nhật ký, `start_ms` / `stop_ms` của mọi file và mọi dòng khung xương đều dùng nó. Đo ngày 6/12: độ dài file góc và file tiếng khớp `stop_ms − start_ms` trong khoảng 15–60 ms; riêng file cả màn hình, sự kiện "bắt đầu" của Chrome đến trễ ~300 ms so với khung đầu, nên nhật ký có thêm `start_call_ms` (lúc mọi phần được bật cùng một nhịp). Muốn khớp chính xác từng khung giữa các file: vỗ tay một cái lúc bắt đầu. / *`ms` = milliseconds since the page opened; the log, every file's start/stop and every skeleton line use it. Measured: view and sound files match `stop_ms − start_ms` within 15–60 ms; the screen file's start event came ~300 ms late, hence `start_call_ms`. For frame-exact sync, clap once at the start.*

**File khung xương là BẢN THÔ / The skeleton file is RAW.** Dòng 1 là phần đầu giải thích mọi trường (vi + en) và tên điểm (lấy từ `js/skeletons.js`). Mỗi dòng sau: `ms`, `view`, `camera`, `det`, `model`, `w`, `h`, `people` (điểm `[x, y, độ tin cậy]` theo **pixel hình gốc camera, không lật gương**; giữ cả điểm dưới ngưỡng hiển thị; nhiều nhất 1 người), `hands` (`null` = khung này không tìm bàn tay, `[]` = tìm mà không thấy; `side_from` cho biết trái/phải lấy từ thân hay là nhãn của MediaPipe). Nó chỉ có những gì lớp vẽ trực tiếp đã thấy, ở tốc độ trực tiếp: các góc đang hiện chia nhau một model, **mỗi góc khoảng 5–8 khung/giây**, và chỉ các góc đang hiện trên màn hình. **Số liệu nghiên cứu tính lại sau buổi trên video sạch của từng góc**, đủ khung/giây. / *Line 1 is a header explaining every field. Points are in pixels of the camera's own picture, never mirrored. It holds only what the live overlay saw, about 5–8 frames per second per view, views on screen only. Research numbers are computed again after the session from each view's clean video.*

**Thời lượng file .webm / .webm duration.** Chrome ghi .webm không có thời lượng và mục lục (ffprobe: `duration=N/A`): phát được, nhưng vài phần mềm tua chậm hoặc không biết file dài bao lâu. Sửa sau buổi, không nén lại: `tools/remux.sh <thư mục>` (cần ffmpeg) → file `…_remux.webm` bên cạnh. Gói tiếng Opus đầu tiên (~0,06 s) ffmpeg báo "Error parsing Opus packet header": do Chrome, phần còn lại nguyên vẹn. / *Chrome writes .webm without duration or index; `tools/remux.sh <folder>` re-packs them without re-encoding.*

## Nhớ 90 giây vừa qua / Remember the last 90 seconds (9/12/2026)

Cứ chơi, cứ múa trước; thấy đáng giữ thì mới lưu. Bấm **⟲ Bật nhớ 90 giây** (mục ⟲ trong menu; lần đầu Chrome hỏi thư mục). Từ lúc đó app giữ **90 giây gần nhất** của những gì đang chọn ở "Chụp và quay" (từng góc sạch, tiếng, cả màn hình) và của khung xương, **chỉ trong bộ nhớ của tab này**. Dòng trạng thái ghi đang giữ gì, đã có bao nhiêu giây, tốn bao nhiêu MB. Ra dấu bằng một trong ba cách là 90 giây vừa qua được lưu thành các file `…_last90s_…` (cùng các loại file như một lần ghi, kèm nhật ký riêng); trên sân khấu hiện chữ lớn "Đang lưu…" rồi "✓ Đã lưu …", đọc được từ xa.

1. **Phím lưu** (mặc định `L`) hoặc **bàn đạp lật trang**. Bàn đạp Bluetooth hay USB là một bàn phím: bấm **Gán bàn đạp / phím khác…** rồi đạp một lần, app nhớ phím đó (phím app đã dùng vào việc khác thì bị từ chối). Giữ phím chỉ lưu một lần. Chỉ chạy khi cửa sổ app đang ở trước. Phím lưu ăn cả khi vừa chọn ở một danh sách hay kéo một thanh trượt trong menu (trước 9/12/2026 thì không: → hay Page Down của bàn đạp lại đổi danh sách / thanh trượt đó); chỉ khi đang gõ chữ vào ô nhập thì phím là chữ.
2. **Nút** ⤓ Lưu 90 giây vừa qua.
3. **Cử chỉ đếm ngược**: hai cẳng tay bắt chéo chữ X trên đầu, giữ 3 giây. Một vòng lớn đếm 3, 2, 1 ở chỗ tay bắt chéo; bỏ tay ra trước khi hết là không lưu; lưu xong phải bỏ tay 1 giây mới lưu lại được. Cần nhận diện khung xương và bộ nhớ: **bật cử chỉ là bật luôn nhớ 90 giây** (cử chỉ chỉ để lưu bộ nhớ đó); **tắt nhớ là tắt luôn cử chỉ**. Bật nhớ thì KHÔNG tự bật cử chỉ: cử chỉ cần nhận diện khung xương chạy suốt, còn phím, bàn đạp và nút thì không.

Nói thẳng / *Plainly:*
- **Vì sao chữ X, không phải giơ tay**: giơ hai tay giữ yên trên đầu có trong múa (ballet: tay thế 5 *en haut*), dễ lưu nhầm. Chỗ bắt chéo phải ở trên **đỉnh đầu** (ước theo cỡ người, không phải ngang mắt), nên khoanh tay trước ngực hay bắt chéo trước mặt không tính. Lưu nhầm thì chỉ thêm file, không mất gì.
- **Lần thử thật đầu tiên (9/12/2026, một người, camera laptop): CẢ HAI model đều KHÔNG thấy chữ X.** Chạy lại khung hình trong ảnh chụp màn hình của người thử qua `tools/pose_still.mjs` (lật lại như camera thấy): YOLO đặt **hai cổ tay vào cùng một bàn tay** (cổ tay của cẳng tay kia không có điểm nào) và một khuỷu tay lên mặt; thu ảnh nhỏ lại (như lùi xa camera) cũng vậy. MediaPipe Holistic không thấy người, thu nhỏ thì ra điểm vô nghĩa (hai vai cách nhau 40 điểm ảnh). Độ sáng đo được 46%: **không phải do tối**. Hai cẳng tay chồng lên nhau là chỗ yếu của các model này. Kết luận: **chữ X là lựa chọn sai cho các model này**; cần một cử chỉ mà tay không chồng lên nhau. Trước khi chọn cử chỉ mới: chụp ảnh thật của cử chỉ đó và chạy `tools/pose_still.mjs` trên ảnh.
- **App nói vì sao chưa nhận** (thêm sau lần thử thật đầu tiên, 9/12 tối: «dấu chữ x chắc đang tối quá không nhận?»; ảnh khi đó: khung camera laptop dừng ở vai). Khi bật cử chỉ, dưới nút có ô **"Lúc này"**, mỗi giây, mỗi góc một dòng: chưa thấy người / chưa chắc hai vai / chưa thấy đầu / **chưa chắc điểm tay nào, kèm độ tin cậy của model** (ví dụ "cổ tay phải 0,12; cần ít nhất 0,50") / thấy đủ tay mà chưa bắt chéo / bắt chéo nhưng thấp hơn đỉnh đầu / thấy chữ X. Kèm **độ sáng trung bình đo trên hình** (để "tối quá?" có con số), và nếu **phía trên đầu gần hết khung** thì nhắc lùi xa camera (ngưỡng 0,5 cỡ người là ước lượng từ tư thế vẽ, không phải đo trên người). Sau buổi: `node tools/gesture_why.mjs <…_skeleton.jsonl>` đọc lại file khung xương bằng đúng quy tắc của app và in theo từng góc.
- Mỗi file bắt đầu ở khung chính ngay trước mốc "90 giây trước khi ra dấu": dài hơn 90 giây tới khoảng 1 giây, **không bao giờ ngắn hơn**, trừ khi bật nhớ chưa đủ 90 giây (khi đó lưu phần đang có, chữ trên sân khấu và nhật ký nói rõ bao nhiêu). File bắt đầu ở 0; giờ thật của khung đầu và cuối ở `clip.files[].start_ms / stop_ms` trong nhật ký, cùng đồng hồ với mọi thứ khác; `signal_ms` = lúc ra dấu, `gesture_from_ms` = lúc bắt đầu giữ cử chỉ (đoạn từ đó tới `signal_ms` là lúc đang làm cử chỉ).
- **Nhớ có làm nhận diện chậm không? Không** (đo 9/12/2026 bằng `tools/lag_check.mjs` trên Mac M2, Chrome headless, 1 camera giả 1280 × 720, YOLO trên WebGPU): 13 khung/giây khi tắt nhớ, 13 khi bật, 13 khi bật cả cử chỉ, 14 khi tắt lại. Nhớ tốn thêm khoảng một phần ba của một nhân CPU (80% → 113%). Cái thấy "lag" là chính tốc độ nhận diện: mỗi khung YOLO mất khoảng 69 ms (chuẩn bị hình khoảng 10 ms, còn lại là model), nên khung xương vẽ chậm hơn hình chừng 70–150 ms; múa nhanh thì thấy rõ. Số khung/giây thật trên máy của mình hiện ở mục Nhận diện tư thế trong menu.
- Nhớ là **ghi thêm một lần nữa** mọi phần đang chọn, ở chế độ nền: tốn máy hơn, và tốn bộ nhớ. Đo trong Chrome headless với 2 camera giả 1280 × 720 + tiếng + cả màn hình: **30 MB cho 90 giây** (các file lưu ra tổng 29 MB). Camera thật, hình nhiều chi tiết thì nhiều hơn; dòng trạng thái luôn ghi số thật. Tắt nhớ là xoá hết.
- Cách làm: mỗi phần một MediaRecorder với `videoKeyFrameIntervalDuration: 1000` (khung chính mỗi giây). Không có tuỳ chọn này Chrome ít tạo khung chính, nên không bỏ được phần cũ (đo 9/12: 7 giây chỉ có 2 cụm). Các cụm WebM nằm trong `js/webm-ring.js`; cụm cũ hơn 92 giây thì bỏ (dư 2 giây để file không bao giờ ngắn hơn 90 giây; đo được: không có phần dư, file cả màn hình của một lần thử 10 giây chỉ dài 9,96 giây); khi lưu, thời gian các cụm dời về 0. Hình canvas (cả màn hình) Chrome ghi thành nhóm khối (BlockGroup) có kênh trong suốt: khung chính = nhóm không trỏ về khung trước.
- **Đã thử**: `tools/memory_smoke.mjs`, Chrome headless, camera và micro giả, với 10 giây và với 90 giây thật. Kiểm: phím khi nhớ đang tắt, gán bàn đạp (G bị từ chối, → được nhận), lưu bằng →, mỗi file bắt đầu ở 0 bằng khung chính, đủ độ dài, giải nén không lỗi, phát được trong Chrome; ghi thường cùng lúc vẫn đủ file; console sạch.

*Turn on ⟲ "Remember the last 90 seconds": the app keeps the last 90 seconds of every part chosen under "Photos and video" (and the skeleton) in this tab's memory only. Give a signal — the save key (`L`, or any key a page-turning pedal sends: "Use a pedal…" learns it), the button, or the countdown gesture (forearms crossed in an X above the head, held 3 s; a ring counts down; letting go cancels) — and the last 90 seconds are saved as `…_last90s_…` files with their own log. Files start at a key frame, are up to ~1 s longer and never shorter than 90 s. The X was chosen because arms held up above the head occur in dance (ballet's fifth en haut). Turning the gesture on turns the memory on too; turning the memory off turns the gesture off. First real try (9/12/2026): neither model saw the X (YOLO put both wrists on one hand; Holistic found no person); not the light (46%). Overlapping forearms are these models' weak spot: a gesture without overlapping limbs is needed. Remembering does not slow the detection (measured: 13 frames/s with and without it); the lag is the detection rate itself.*

**Menu trực quan (6/12/2026).** Mỗi mục có một ký hiệu (▣ nguồn hình, ▦ bố cục, ● chụp và quay, ⟲ nhớ 90 giây, ♪ micro, ⌖ nhận diện, ∠ số đo góc); bấm tên mục để gập / mở (app nhớ). Giải thích dài nằm sau nút **ⓘ**, bấm là mở ngay tại chỗ (không mất chữ nào). Nút bố cục là hình thu nhỏ vẽ bằng chính hàm xếp lưới của sân khấu, với các góc đang dùng. Góc chưa có nguồn chỉ hiện danh sách chọn.

## Cấu trúc (không build, không framework)

| File | Việc |
|---|---|
| `js/strings.js` | Registry chữ hiện trên màn hình, EN + VI ngang nhau |
| `js/layouts.js` | Registry bố cục và độ phân giải; `arrange()` tính chỗ và cỡ (px) từng góc cho hình to nhất, mỗi ô đúng hình dạng video |
| `js/store.js` | Một state, một đường ghi (`dispatch`). Nhật ký sinh từ chuỗi action |
| `js/media.js` | Mở/đóng camera và micro cho khớp state (mỗi camera một stream, một stream micro) |
| `js/recorder.js` | Ghi một buổi: các góc đã chọn, tiếng, cả màn hình, khung xương, rồi nhật ký; mọi phần cùng một nhịp, cùng đồng hồ |
| `js/memory.js` | Nhớ 90 giây vừa qua: mỗi phần đang chọn một bộ ghi nền (khung chính mỗi giây), giữ dòng khung xương / đường truyền, lưu ra thư mục khi có dấu |
| `js/webm-ring.js` | Giữ N giây cuối của một file WebM đang ghi (luôn bắt đầu ở cụm có khung chính; đọc cả SimpleBlock lẫn BlockGroup), cắt ra file đầy đủ bắt đầu ở 0; thuần, chạy được trong Node |
| `js/memory-box.js` | Mục ⟲ trong menu: bật/tắt, trạng thái sống (giây, MB), nút lưu, phím / bàn đạp, cử chỉ (hình vẽ từ registry), lần lưu cuối |
| `js/gesture.js` | Registry cử chỉ (chữ X trên đầu) + `explain()` nói người đó tới bước nào và thiếu gì + bộ đếm giữ 3 giây (hụt dưới 0,5 s không tính; lưu xong bỏ tay 1 s mới bắt lại) |
| `js/clock.js` | MỘT đồng hồ của buổi (`ms` từ lúc mở trang) |
| `js/folder.js` | MỘT thư mục lưu (ghi hình, ảnh chụp, khung xương); thư mục bị xoá thì lần sau hỏi lại |
| `js/skeleton-log.js` | File khung xương thô (JSONL): phần đầu giải thích trường + mỗi khung một dòng |
| `js/composite.js`, `js/tick-worker.js` | Cả màn hình như đang thấy, vẽ vào một canvas (cho ảnh chụp và video cả màn hình); nhịp vẽ chạy trong worker để không chậm khi cửa sổ bị che |
| `js/palettes.js` | Registry màu khung xương |
| `js/angles.js` | Registry số đo góc khớp (3 điểm theo tên điểm) + hàm tính, dùng chung cho màn hình và `tools/angles_csv.mjs` |
| `js/joint-picker.js` | Bộ chọn khớp bằng hình (hình người như trong gương + hình bàn tay), vẽ từ registry khung xương và registry góc |
| `js/meter.js` | Thanh mức tiếng micro (đọc thẳng từ luồng tiếng, không qua state) |
| `js/panel.js` | Bảng điều khiển (thu gọn được), dựng một lần từ các registry; `update()` chỉ đổi chữ, giá trị, lớp |
| `js/stage.js` | Sân khấu: mỗi góc một ô (video + lớp vẽ + nhãn), đặt theo `arrange()`; tính lại khi khung đổi cỡ hay hình đổi dạng (xoay điện thoại) |
| `js/overlay.js` | Vẽ khung xương YOLO và bàn tay MediaPipe lên một góc; vòng đếm ngược của cử chỉ |
| `js/keys.js` | Registry phím tắt; phím lưu 90 giây đổi được (học phím bàn đạp gửi, từ chối phím đã dùng) |
| `js/dom.js` | Hàm dựng phần tử và thanh trượt dùng chung (kéo = xem trước, không ghi nhật ký; thả = ghi) |
| `js/boot-guard.js` | Có lỗi thì hiện chữ đỏ trên trang thay vì trang trắng; `?reset=1` xoá cài đặt đã lưu |
| `serve.py` | Máy chủ trên máy, không cho Chrome lưu đệm |
| `js/names.js` | Tên hiển thị (đánh số khi trùng tên; ⧉ màn hình chia sẻ, ☏ điện thoại), tính ra từ state |
| `js/sources.js` | Registry nguồn không phải camera cắm vào máy: màn hình chia sẻ, điện thoại (tiền tố mã, lật gương hay không, tên) |
| `js/link-code.js` | Mã kết nối ngắn (gói / mở / dựng lại phần mô tả kênh dữ liệu), thuần, kiểm bằng `tools/link_check.mjs` |
| `js/phone-link.js` | Máy tính: ghép điện thoại, kênh dữ liệu, nhận video (H.264 trước), số đo đường truyền mỗi giây |
| `js/minis.js` | Hình thu nhỏ vẽ từ dữ liệu: bố cục (từ `arrange()`), các góc riêng, cả màn hình có người que |
| `js/capture-box.js` | Bảng "Chụp và quay": chụp / quay × từng góc / cả màn hình, có hình; chọn góc quay, tiếng, nút quay |
| `js/phone-pair.js` | Khung "Nối điện thoại" trong thẻ của góc (mã QR, các bước, đọc mã bằng camera hoặc dán, lỗi bằng chữ) |
| `js/qr.js`, `js/qr-scan.js` | Vẽ mã QR (thư viện qrcode-generator); đọc mã QR bằng camera (BarcodeDetector có sẵn trong Chrome) |
| `js/links-log.js` | Phần đầu file đường truyền (giải thích trường, vi + en) |
| `phone.html`, `js/phone.js`, `css/phone.css` | Trang của điện thoại: nhận mã, bật camera, hiện mã trả lời, gửi hình, báo số thật đang gửi |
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
| `tools/phones_smoke.mjs` | Test điện thoại làm camera: máy tính + tối đa 4 cửa sổ điện thoại (camera giả), đọc lại cả hai mã QR, một điện thoại nối bằng đường đọc mã bằng camera, ghi, ngắt hai chiều, console sạch; `SHOTS=<thư mục>` lưu ảnh màn hình |
| `tools/layout_check.mjs` | Kiểm hai chiều cách xếp: lưới cho diện tích lớn nhất (so với mọi cách chia hàng, tính lại độc lập; vét cạn 9 cỡ màn hình × mọi cách trộn hình ngang/dọc), ô đúng hình video, trong khung, không chồng, đúng thứ tự; bộ kiểm tự bắt được cách xếp nhỏ hơn; góc ghim, một hàng, một góc |
| `tools/link_check.mjs` | Kiểm hai chiều mã kết nối (đủ giá trị, dựng lại đúng, mã cắt / khác phiên bản bị từ chối) |
| `tools/webm_ring_check.mjs` | Kiểm `webm-ring.js` trên file WebM dựng từng byte: byte tới từng mẩu vẫn cùng kết quả, phần giữ mở bằng khung chính, cắt ra bắt đầu ở 0 và giữ khoảng cách khung, BlockGroup, chỉ tiếng, hình + tiếng; chưa có khung chính thì không cắt; thêm một file .webm thật nếu đưa vào |
| `tools/gesture_check.mjs` | Kiểm cử chỉ trên tư thế vẽ sẵn (COCO 17 và MediaPipe 33): chữ X trên đầu thì thấy; tay thế 5 ballet, khoanh tay, bắt chéo trước mặt, khuỷu không chắc, không thấy đầu thì không; đếm 3 giây, hụt ngắn / dài, không lưu hai lần, bắt lại sau khi bỏ tay |
| `tools/gesture_why.mjs` | Đọc một file khung xương đã lưu → mỗi góc: bao nhiêu khung dừng ở bước nào (không người, vai, đầu, thiếu điểm tay, chưa chéo, thấp hơn đỉnh đầu, thấy X), độ tin cậy khuỷu/cổ tay, chỗ trên đỉnh đầu, lần giữ X lâu nhất; dùng đúng `explain()` của app |
| `tools/pose_still.mjs` | Mọi model khung xương của app trên MỘT ảnh tĩnh (ảnh chụp một lần thử thật, cắt đúng một góc, lật lại nếu góc đó hiện như gương) → mỗi model đặt vai, khuỷu, cổ tay ở đâu, chắc tới đâu, chữ X dừng ở bước nào; vẽ các điểm lên bản sao của ảnh. Ảnh của người thử không bỏ vào repo |
| `tools/views_check.mjs` | Góc nào chiếm chỗ trên sân khấu (Chrome headless, 1 camera giả): camera chỉ nhớ từ lần trước mà không cắm thì không chiếm ô; rút giữa buổi thì giữ chỗ, trên ô ghi tên và cách bỏ; cắm lại thì hình về |
| `tools/lag_check.mjs` | Nhớ 90 giây có làm nhận diện chậm không: Chrome headless, 1 camera giả, đo khung/giây của nhận diện và CPU qua 4 pha (chỉ nhận diện · + nhớ · + nhớ + cử chỉ · tắt nhớ); kiểm luôn tắt nhớ thì cử chỉ tắt theo |
| `tools/memory_smoke.mjs` | Test nhớ 90 giây trong Chrome headless (camera và micro giả): phím khi tắt, gán bàn đạp, lưu, từng file (bắt đầu ở 0, khung chính, không ngắn hơn, giải nén không lỗi, phát được), nhật ký, ghi thường cùng lúc, console sạch |
| `tools/cdp.mjs` | Phần chung của test trình duyệt (Chrome headless, camera / micro giả, thư mục giả, lấy file ra). `smoke.mjs` và `phones_smoke.mjs` còn bản riêng: chuyển sang khi sửa tới |
| `tools/vendor_qrcode.sh` | Lấy lại thư viện vẽ mã QR |
| `tools/stamp.mjs` | Dấu phiên bản: viết vùng SINH RA giữa `stamp:begin` … `stamp:end` trong `index.html` và `phone.html` (mỗi file js/css `?v=` 8 ký tự sha-256 nội dung, import map, `<meta name="build">`). Chạy sau khi sửa bất kỳ file js/css nào; `--check` báo file nào chưa đóng dấu; `--self-test` tự thử hai chiều. Không phủ: file thư viện tự tải (wasm của MediaPipe, model), chỉ đổi khi vendor lại |
| `.githooks/pre-commit` | Chặn commit khi trang chưa đóng dấu (`stamp.mjs --check`). Bật một lần cho mỗi bản sao: `git config core.hooksPath .githooks` |

Sau khi sửa file js/css: `node tools/stamp.mjs` (hook pre-commit nhắc nếu quên).

Kiểm: `python3 tools/no_emoji.py` · `node tools/stamp.mjs --check` · `node tools/stamp.mjs --self-test` · `node tools/hands_check.mjs` · `node tools/handedness_check.mjs --self-test` · `node tools/angles_check.mjs` · `node tools/link_check.mjs` · `node tools/layout_check.mjs` · `node tools/webm_ring_check.mjs` · `node tools/gesture_check.mjs` · `node tools/gesture_why.mjs <file khung xương>` · `node tools/pose_still.mjs <ảnh> [ngưỡng] [thư mục vẽ]` · `node tools/lag_check.mjs [giây mỗi pha]` · `node tools/views_check.mjs [địa chỉ]` · `node tools/memory_smoke.mjs [giây giữ, mặc định 10; 90 = thật] [địa chỉ]` · `node tools/smoke.mjs [số camera 1–4] [địa chỉ, mặc định http://127.0.0.1:8770/]` · `node tools/phones_smoke.mjs [số điện thoại 1–4] [địa chỉ]` (cần Node 22+, Chrome; camera và micro giả, không đụng thiết bị thật)

## Còn làm tiếp

- **Thay chữ X** (lần thử thật 9/12: cả hai model không thấy) bằng một cử chỉ tay không chồng lên nhau, do người múa chọn (biết động tác nào không có trong bài múa của mình); chụp ảnh thật của nó, chạy `tools/pose_still.mjs` trước khi viết luật. Rồi đo với người thật: tỉ lệ thấy đúng, thời gian tới lúc lưu, lưu nhầm trong một buổi múa / chơi đàn thật.
- Nhận diện nhanh hơn (đo 9/12: khoảng 69 ms một khung YOLO trên Mac M2, 13 khung/giây): thử cỡ hình vào nhỏ hơn cho model, hoặc model khác; đo bằng `tools/lag_check.mjs` trước và sau.

- Điện thoại thật: thử 1 rồi 4 điện thoại trên Wi-Fi thật (đo khung/giây, độ trễ bộ đệm, máy có nóng không sau 30 phút).
- Điện thoại tự ghi hình gốc chất lượng đầy đủ trong lúc gửi hình xem trực tiếp, rồi gửi file sang máy tính sau buổi qua cùng kênh dữ liệu (kèm độ lệch đồng hồ đo được), để số liệu nghiên cứu không phụ thuộc Wi-Fi.
- Chỉnh camera điện thoại từ máy tính (khoá nét, khoá sáng, zoom) khi điện thoại gắn chỗ khó với.

- Cửa sổ riêng cho TV, để bảng điều khiển vẫn nằm trên laptop.
- Tính lại khung xương từ video sạch sau buổi (đủ khung/giây, mọi góc), cùng định dạng với file thô.
- Đo lại khung/giây khi ghi trên máy thật với camera thật (số đo hiện có là headless, camera giả).
- Chạy YOLO trong Web Worker cho máy không có WebGPU.
- Bảng ChArUco và đồng bộ với bộ phân tích 3D.
