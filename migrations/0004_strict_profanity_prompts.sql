UPDATE moderation_settings
SET value = 'Tên người gửi phải là tên hoặc biệt danh bình thường. Từ chối quảng cáo, đường link, mã spam, chuỗi vô nghĩa, tục tĩu, chửi thề, xúc phạm hoặc nội dung nhạy cảm; kể cả tiếng lóng, viết tắt, cố tình chèn ký tự và viết sai chính tả để né bộ lọc.',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'name_prompt';

UPDATE moderation_settings
SET value = 'Chỉ chấp nhận lời chúc, lời nhắn hoặc lời động viên liên quan đến đám cưới Trần Đăng Khoa và Bùi Thị Thuý Duy. BẮT BUỘC từ chối tục tĩu, chửi thề, lăng mạ, xúc phạm, khiêu dâm, thù ghét, bạo lực, quảng cáo, bán hàng, link, lừa đảo, ngoài lề, vô nghĩa và thông tin nhạy cảm; phải bắt cả tiếng lóng, teencode, viết tắt, thay ký tự hoặc cố tình viết sai để né kiểm duyệt.',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'message_prompt';
