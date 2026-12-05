# MirrorriM

<img src="logo.svg" alt="MirrorriM" width="420">

**Camera làm gương tăng cường** (*camera as augmented mirror*). Xem mình trực tiếp từ tối đa **bốn camera** cắm dây, trên laptop hoặc TV.

**Tên:** "MirrorriM" đọc xuôi hay ngược đều như nhau, như soi gương. Chữ "o" ở giữa là trục gương, cũng là ống kính. Trong logo, chữ được vẽ bằng khung xương giống lớp nhận diện của app (xương + khớp; nửa trái xanh, nửa phải cam), nửa sau là nửa trước lật qua trục. Viết thường thì là "MirrorriM"; chữ lật chỉ có trong logo. Tên cũ (đến 5/12/2026): MultiCam; cài đặt đã lưu dưới tên cũ được chuyển sang tự động.

Dựng cho nghiên cứu *Seeing Strain*, nhưng ai có vài webcam ở nhà cũng dùng được.

**Dùng ngay / Use it:** https://anhthuphan.com/mirrorrim/ (Chrome trên máy tính; hình và tiếng chỉ ở trên máy bạn, không gửi đi đâu).

**In English.** MirrorriM turns up to four wired cameras into one live, multi-angle mirror on a laptop or TV, so a musician can see themselves play from angles a wall mirror cannot show (side, back, above). It can share a screen or window into a view, draw a live skeleton (YOLO11 body + MediaPipe hands, or MediaPipe Holistic), adjust each picture, and record every view at once with an event log on one clock. Everything runs in the browser: video and sound never leave the computer. Built for the *Seeing Strain* study of musicians' movement; free to use at home. The name reads the same both ways, like a mirror.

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
     - Bảng chọn của Chrome mở sẵn ở mục "Window" (chia sẻ tab thì Chrome gắn thanh báo lên MỌI tab); không liệt kê chính MultiCam; không có nút "Share this tab instead"; chọn xong vẫn ở lại MultiCam (không nhảy sang cửa sổ vừa chia sẻ).
     - Dừng: nút "✕ Dừng chia sẻ ở góc này" trong thẻ của góc đó, hoặc chọn lại camera / "(không dùng)" cho góc đó: góc nào không còn hiện nó nữa thì chia sẻ tự dừng và thanh của Chrome biến mất. Bấm "Stop sharing" của Chrome cũng được, góc tự trống. Thanh "Sharing …" là của Chrome, trang web không ẩn được.
   - **Chỉnh hình** (mở dưới mỗi góc):
     - *Sáng / tương phản (hiển thị)*: chỉ đổi hình trên màn hình, không đổi bản ghi và YOLO.
     - *Trên camera*: những gì webcam cho trình duyệt chỉnh (phơi sáng, độ sáng, cân bằng trắng, lấy nét, thu phóng…). Chỉ hiện các mục webcam đó báo là có. Những chỉnh này đổi cả bản ghi và YOLO, và được nhớ theo từng camera để lần sau tự áp lại. "Về tự động" trả lại chế độ tự động. Muốn hiệu chỉnh 3D thì khoá phơi sáng và lấy nét ("chỉnh tay (khoá)").
3. **Bố cục:** Lưới (G), Một góc lớn (F), Chỉ một góc (S), Một hàng (R).
   - Bấm vào một góc để phóng to nó; bấm góc lớn thì quay lại lưới. Phím 1–4 làm y như vậy.
4. **Màn hình bật/tắt** (phím B): lúc "tắt", màn hình chỉ đen chứ camera vẫn chạy và vẫn ghi. Dùng cho khối "screen off".
5. **Chiếu cho người chơi** (P): ẩn hết nút, các góc chiếm toàn màn hình. Kéo cửa sổ sang TV, bấm **Toàn màn hình**. Esc để quay lại.
6. **Ghi hình mọi góc:** lần đầu sẽ hỏi chọn thư mục.
   - Mỗi góc ra một file `.webm`, ghi thẳng xuống đĩa từng giây. Mọi góc bắt đầu cùng một lúc.
   - Khi dừng, app lưu thêm file nhật ký `_log.json`.
7. **Nhận diện tư thế** (phím Y): vẽ khung xương lên các góc đang hiện, chạy ngay trong Chrome. Các góc chia nhau lượt chạy; tốc độ hiện dưới nút. **Chọn model** (phím D):
   - **YOLO11 + bàn tay** (mặc định): YOLO11 thân 17 điểm (WebGPU; không có thì WASM) + bàn tay MediaPipe 21 điểm tìm riêng. Thấy được bàn tay cả khi camera chỉ quay tay (nhìn từ trên xuống).
   - **MediaPipe Holistic**: một model cho thân 33 điểm (có ngón cái, trỏ, út, gót, mũi chân) + hai bàn tay 21 điểm + mặt, một người. Model tìm người qua cái đầu trước, rồi tìm tay ở cổ tay của thân: khung hình phải có đầu và thân; chậm hơn YOLO. (YOLO11 + bàn tay thì khác: model tay MediaPipe Hand có bộ dò lòng bàn tay riêng, khung chỉ có tay cũng tìm được.)
   - Thử ngày 5/12 trên khung hình tự quay: cello nhìn nghiêng thì cả hai đều thấy tay bấm dây (YOLO 21 khung/giây, Holistic 13); camera nhìn xuống đàn tranh chỉ thấy bàn tay thì YOLO + bàn tay thấy đủ 21 điểm, Holistic không thấy tay và còn vẽ nhầm một "người" lên cái chuông.
   - YOLO chỉ có 17 điểm: với cánh tay là vai, khuỷu, cổ tay; **không có bàn tay**.
   - Mỗi góc chỉ vẽ **người lớn nhất** (người chơi, gần camera nhất): mặt người trên poster hay trên màn hình phản hồi ở phía sau cũng là "người" với YOLO.
   - **Bàn tay, 21 điểm** (phím T): MediaPipe Hand Landmarker (Google, Apache-2.0) chạy trên một ô vuông quanh mỗi cổ tay YOLO tìm được (lệch theo hướng cẳng tay), nên bàn tay nhỏ trong khung rộng vẫn thấy. Góc nào YOLO không thấy cổ tay (ví dụ camera nhìn từ trên xuống chỉ thấy bàn tay) thì tìm bàn tay trên toàn khung hình. Chạy cách một khung để đỡ chậm. Bật bàn tay thì YOLO tự bật.
   - **Ngưỡng tin cậy điểm khớp** (0,2–0,8, mặc định 0,5): thấp hơn thì hiện nhiều khuỷu, cổ tay hơn (có điểm sai); cũng là ngưỡng để đi tìm bàn tay ở cổ tay. Khung xương chỉ vẽ trên màn hình, không vào bản ghi; nếu đang chiếu cho người chơi thì họ cũng thấy, nên cân nhắc với thiết kế nghiên cứu (nghiên cứu không dạy tư thế).
8. **Menu thu gọn** (phím H hoặc nút ‹): bảng điều khiển gập thành một dải hẹp, các góc chiếm gần hết màn hình. Bấm › để mở lại.
9. **Lưu nhật ký thao tác:** ghi mỗi lần đổi góc, bố cục, bật/tắt, lật gương, kèm giờ (ISO) và `ms` tính từ lúc mở trang.
   - Mỗi dòng có ảnh chụp *điều người chơi đang thấy*: các góc hiện, góc lớn, màn hình bật hay tắt, chỉnh hiển thị, chỉnh camera, YOLO bật hay tắt.
   - Đây là dữ liệu "góc nào được chọn, lúc nào".

`?auto=3` trên địa chỉ: tự gán 3 camera đầu tiên vào các góc còn trống. `?pose=1`: bật YOLO ngay khi mở. `?hands=1`: bật cả bàn tay.

Camera nào mở không được: app thử 3 lần (mở lần lượt từng camera, không mở cùng lúc), rồi ghi lỗi bằng lời và hiện nút **Mở lại**. Rút ra cắm lại cũng được thử lại.

### Lưới xếp thế nào khi thêm hoặc rút camera

- Cắm thêm webcam: nó chỉ hiện trong danh sách chọn, **không tự chen vào lưới**. Lưới chỉ đổi khi bạn chọn nó cho một góc.
- Lưới xếp theo **số góc** (Góc 1 → 4), không theo thứ tự cắm, và **tự chọn số cột cho hình to nhất** theo khung màn hình: ví dụ 2 camera 16:9 trên màn hình rộng thì xếp trên dưới (to hơn để cạnh nhau); 3 hoặc 4 nguồn thường là 2 × 2. "Một hàng" thì xếp tất cả thành một hàng.
- Điền vào một góc số nhỏ hơn thì các góc sau dịch xuống một ô (ví dụ đang dùng Góc 1, 2, 4 thì Góc 4 nằm ô thứ ba; thêm Góc 3 thì Góc 4 dời sang ô thứ tư).
- Rút một webcam đang dùng: ô của nó **giữ nguyên chỗ** (màn hình đen, ghi "không thấy (đã rút?)"), các góc khác không xê dịch. Cắm lại thì hình tự về.

## Cấu trúc (không build, không framework)

| File | Việc |
|---|---|
| `js/strings.js` | Registry chữ hiện trên màn hình, EN + VI ngang nhau |
| `js/layouts.js` | Registry bố cục và độ phân giải, `arrange()` tính lưới |
| `js/store.js` | Một state, một đường ghi (`dispatch`). Nhật ký sinh từ chuỗi action |
| `js/media.js` | Mở/đóng camera cho khớp state (mỗi camera một stream) |
| `js/recorder.js` | Ghi mọi góc cùng lúc vào thư mục |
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
| `js/skeletons.js` | Registry khung xương (COCO 17, MediaPipe 33, bàn tay 21): nối điểm nào, bên trái là điểm nào |
| `models/yolo11n-pose.onnx` | Model (SINH RA bởi `tools/export_model.py`; Ultralytics, AGPL-3.0) |
| `vendor/onnxruntime-web/` | Thư viện chạy model (lấy bằng `tools/vendor_ort.sh`; MIT) |
| `vendor/mediapipe/`, `models/hand_landmarker.task`, `models/holistic_landmarker.task` | MediaPipe Tasks Vision, model bàn tay và model Holistic (lấy bằng `tools/vendor_mediapipe.sh`; Apache-2.0) |
| `js/brand.js` | Tên app ở MỘT chỗ (tên, slug cho tên file và khoá lưu, khoá lưu cũ). `index.html` và `js/boot-guard.js` chạy trước module nên chép lại tay: đổi cùng lúc |
| `logo.svg` | Logo chữ vẽ bằng khung xương; nửa phải là nửa trái lật qua ống kính "o" (dùng cho nền tối) |
| `favicon.svg` | Biểu tượng: ống kính "o" của logo, con ngươi chia đôi bởi trục gương (trái xanh, phải cam) |
| `css/app.css` | Một giao diện tối theo màu logo (xanh = bật / bên trái, cam = bên phải); dùng hết khung, không giới hạn bề rộng |
| `tools/no_emoji.py` | Hàng rào không emoji, tự thử hai chiều |

Kiểm: `python3 tools/no_emoji.py`

## Còn làm tiếp

- Cửa sổ riêng cho TV, để bảng điều khiển vẫn nằm trên laptop.
- Lưu số đo YOLO (17 điểm theo thời gian) thành file, cùng đồng hồ với bản ghi.
- Chạy YOLO trong Web Worker cho máy không có WebGPU.
- Bảng ChArUco và đồng bộ với bộ phân tích 3D.
