/**
 * LUYỆN NGHE HSK 3 — nhận kết quả học sinh nộp từ trang web, chấm điểm và
 * ghi vào Google Sheet.
 *
 * CÁCH DÙNG:
 * 1. Vào https://sheets.google.com tạo 1 Google Sheet mới (hoặc mở sheet có
 *    sẵn bạn muốn dùng để lưu kết quả).
 * 2. Trong Sheet đó: menu Extensions (Tiện ích mở rộng) > Apps Script.
 * 3. Xoá hết code mẫu, dán TOÀN BỘ nội dung file Code.gs này vào, bấm Lưu
 *    (biểu tượng đĩa mềm hoặc Ctrl/Cmd+S).
 * 4. Điền đáp án đúng của từng bài vào mục ANSWER_KEY bên dưới (xem hướng
 *    dẫn ngay phía trên nó). Nếu chưa biết đáp án, có thể để trống "" —
 *    hệ thống vẫn ghi lại bài làm, chỉ là chưa chấm điểm được câu đó.
 * 5. Bấm nút "Deploy" (Triển khai) > "New deployment" (Triển khai mới).
 *    - Chọn loại: "Web app".
 *    - Description: tuỳ ý, ví dụ "HSK3 Listening".
 *    - Execute as (Thực thi với tư cách): Me (tài khoản của bạn).
 *    - Who has access (Người có quyền truy cập): Anyone (Bất kỳ ai).
 * 6. Bấm Deploy. Lần đầu Google sẽ hỏi cấp quyền — chọn tài khoản của bạn,
 *    bấm "Advanced/Go to ... (unsafe)" rồi "Allow" nếu có cảnh báo.
 * 7. Sau khi deploy xong, Google cho ra 1 đường link dạng:
 *      https://script.google.com/macros/s/AKfycb..../exec
 *    Copy link này và gửi lại để dán vào trang web (đã giấu khỏi học sinh,
 *    chỉ nằm trong code nguồn của trang).
 *
 * LƯU Ý: Nếu sau này sửa code này hoặc ANSWER_KEY, phải bấm
 * Deploy > Manage deployments > sửa deployment cũ (biểu tượng bút chì) >
 * chọn version mới > Deploy, thì link cũ mới nhận code mới (không cần đổi
 * link đã gắn trên web).
 */

const SHEET_NAME = "KetQua";
const ANSWER_KEYS = ["q1","q2","q3","q4","q5","q6","q7","q8","q9","q10"];

/**
 * ĐÁP ÁN ĐÚNG của từng bài — điền chữ cái đúng (A/B/C/D) vào từng câu.
 * q1, q2, q3  = Phần I  (chọn hình, câu 1-3)
 * q4, q5, q6  = Phần II (câu 4-6)
 * q7..q10     = Phần III (câu 7-10)
 * Câu nào chưa biết đáp án thì để "" (dấu nháy đôi, không có gì ở giữa) —
 * câu đó sẽ không bị tính vào mẫu số khi tính "số câu đúng / tổng số câu".
 *
 * Đáp án dưới đây là đáp án CHÍNH THỨC (đối chiếu từ file đáp án "模拟测练答案"
 * bạn đã gửi), khớp 100% với phần Bài 1-5 mục 一、听力.
 */
const ANSWER_KEY = {
  1: { q1:"A", q2:"C", q3:"B", q4:"C", q5:"B", q6:"A", q7:"C", q8:"C", q9:"C", q10:"B" },
  2: { q1:"A", q2:"C", q3:"B", q4:"B", q5:"C", q6:"A", q7:"C", q8:"B", q9:"C", q10:"A" },
  3: { q1:"B", q2:"A", q3:"C", q4:"C", q5:"A", q6:"A", q7:"A", q8:"B", q9:"C", q10:"A" },
  4: { q1:"C", q2:"B", q3:"A", q4:"A", q5:"C", q6:"A", q7:"C", q8:"A", q9:"B", q10:"C" },
  5: { q1:"C", q2:"B", q3:"A", q4:"A", q5:"B", q6:"C", q7:"A", q8:"B", q9:"A", q10:"C" }
};

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet_();

    const answers = data.answers || {};
    const key = ANSWER_KEY[data.lesson] || {};

    let correct = 0, total = 0;
    const detailParts = [];
    ANSWER_KEYS.forEach(function (qk, idx) {
      const given = answers[qk] || "";
      const correctAns = key[qk] || "";
      let mark = "";
      if (correctAns) {
        total++;
        if (given && given === correctAns) {
          correct++;
          mark = " ✓";
        } else {
          mark = " ✗ (đúng: " + correctAns + ")";
        }
      }
      detailParts.push("Câu " + (idx + 1) + ": " + (given || "(bỏ trống)") + mark);
    });
    const detail = detailParts.join("  |  ");
    const scoreText = total > 0 ? (correct + "/" + total) : "(chưa có đáp án để chấm)";

    const row = [
      new Date(),                     // Thời gian nộp bài
      data.name || "",
      "Bài " + (data.lesson || ""),
      data.title || "",
      data.durationText || "",        // Thời gian làm bài (vd: 4 phút 32 giây)
      scoreText,                      // Số câu đúng / tổng số câu
      detail                          // Chi tiết bài làm từng câu
    ];
    sheet.appendRow(row);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok", correct: correct, total: total }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Để kiểm tra nhanh server có chạy không (mở link .../exec trên trình duyệt).
function doGet(e) {
  return ContentService.createTextOutput("HSK3 Listening endpoint đang hoạt động.");
}

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      "Thời gian nộp", "Họ tên", "Bài", "Tên bài",
      "Thời gian làm bài", "Số câu đúng/Tổng", "Chi tiết bài làm"
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
