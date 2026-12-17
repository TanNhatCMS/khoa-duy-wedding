CREATE TABLE IF NOT EXISTS moderation_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO moderation_settings (key, value) VALUES
  ('name_prompt', 'Tên người gửi phải là tên hoặc biệt danh bình thường; từ chối quảng cáo, đường link, mã spam, chuỗi vô nghĩa hoặc nội dung nhạy cảm.'),
  ('message_prompt', 'Chỉ chấp nhận lời chúc, lời nhắn hoặc lời động viên liên quan đến đám cưới Trần Đăng Khoa và Bùi Thị Thuý Duy; từ chối quảng cáo, bán hàng, link, lừa đảo, ngoài lề, vô nghĩa và nội dung nhạy cảm.');
