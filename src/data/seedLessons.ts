import type {Lesson} from '../types';

export const SEED_LESSONS: Lesson[] = [
  {
    id: 'lesson_sinh11_huyet_ap',
    title: 'Sinh học 11 — Câu 1 & 2: Huyết áp & Lối sống',
    language: 'vi',
    description: 'Đáp án tự luận Sinh học 11 về huyết áp tâm thu/trương, dấu hiệu tăng huyết áp và kế hoạch lối sống.',
    createdAt: 1735580000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'sh1_1',
        english: 'Huyết áp tâm thu (số trên): áp lực máu lên thành động mạch khi tim co, ứng với pha tâm thất co. Đây là trị số cao nhất.',
        vietnamese: 'Câu 1a · Huyết áp tâm thu (số trên)',
      },
      {
        id: 'sh1_2',
        english: 'Huyết áp tâm trương (số dưới): áp lực máu khi tim dãn, ứng với pha dãn chung. Đây là trị số thấp nhất.',
        vietnamese: 'Câu 1a · Huyết áp tâm trương (số dưới)',
      },
      {
        id: 'sh1_3',
        english: 'Người thứ nhất (120/80 mmHg): huyết áp bình thường.',
        vietnamese: 'Câu 1b · Nhận xét người 1 (120/80)',
      },
      {
        id: 'sh1_4',
        english: 'Người thứ hai (145/95 mmHg): cao hơn 25 mmHg tâm thu và 15 mmHg tâm trương, vượt ngưỡng 140/90 nên có dấu hiệu tăng huyết áp. Cần đo lại nhiều lần để kết luận.',
        vietnamese: 'Câu 1b · Nhận xét người 2 (145/95)',
      },
      {
        id: 'sh1_5',
        english: 'Nguy cơ nếu kéo dài: xơ vữa động mạch, suy tim, nhồi máu cơ tim, đột quỵ, suy thận, tổn thương mắt.',
        vietnamese: 'Câu 1b · Nguy cơ nếu kéo dài',
      },
      {
        id: 'sh1_6',
        english: 'Ăn giảm muối, hạn chế mỡ động vật, ăn nhiều rau quả. Tập thể dục đều đặn, giữ cân nặng hợp lí. Không hút thuốc, hạn chế rượu bia. Ngủ đủ, tránh căng thẳng. Đo huyết áp định kì, dùng thuốc theo chỉ định của bác sĩ.',
        vietnamese: 'Câu 1c · Biện pháp phòng tăng huyết áp',
      },
      {
        id: 'sh1_7',
        english: 'Ăn mặn: làm tăng áp suất thẩm thấu của máu, cơ thể giữ nước, thể tích máu tăng.',
        vietnamese: 'Câu 2a · Tác động của ăn mặn',
      },
      {
        id: 'sh1_8',
        english: 'Ít vận động: dễ thừa cân, mỡ máu cao, tim và mạch hoạt động kém.',
        vietnamese: 'Câu 2a · Tác động của ít vận động',
      },
      {
        id: 'sh1_9',
        english: 'Căng thẳng: tăng tiết adrenaline, tim đập nhanh, mạch co.',
        vietnamese: 'Câu 2a · Tác động của căng thẳng',
      },
      {
        id: 'sh1_10',
        english: 'Rượu, bia: rối loạn nhịp tim, tổn thương cơ tim và mạch máu.',
        vietnamese: 'Câu 2a · Tác động của rượu bia',
      },
      {
        id: 'sh1_11',
        english: 'Tim phải co bóp mạnh hơn để thắng sức cản, làm cơ tim dày lên, lâu dần suy tim.',
        vietnamese: 'Câu 2b · Tác hại lên tim',
      },
      {
        id: 'sh1_12',
        english: 'Thành mạch chịu áp lực lớn nên bị tổn thương, giảm đàn hồi, mỡ dễ bám gây xơ vữa. Mạch bị hẹp, tắc hoặc vỡ, gây nhồi máu cơ tim, đột quỵ.',
        vietnamese: 'Câu 2b · Tác hại lên mạch máu',
      },
      {
        id: 'sh1_13',
        english: 'Ăn uống: dưới 5 g muối/ngày, hạn chế đồ chế biến sẵn, tăng rau quả. Vận động: ít nhất 30 phút/ngày, 5 ngày/tuần.',
        vietnamese: 'Câu 2c · Kế hoạch ăn uống & vận động',
      },
      {
        id: 'sh1_14',
        english: 'Tinh thần: ngủ 7–8 giờ, nghỉ ngơi, thư giãn hợp lí. Chất kích thích: bỏ hoặc hạn chế tối đa rượu bia, không hút thuốc. Theo dõi: đo huyết áp thường xuyên, khám bác sĩ.',
        vietnamese: 'Câu 2c · Kế hoạch tinh thần & theo dõi',
      },
    ],
    vocabulary: [
      {term: 'huyết áp tâm thu', meaning: 'số trên, pha tâm thất co, trị số cao nhất', note: 'Bình thường ~120'},
      {term: 'huyết áp tâm trương', meaning: 'số dưới, pha dãn chung, trị số thấp nhất', note: 'Bình thường ~80'},
      {term: 'ngưỡng tăng huyết áp', meaning: 'từ 140/90 mmHg trở lên', note: 'Cần đo lại nhiều lần'},
      {term: 'lượng muối khuyến nghị', meaning: 'dưới 5 g muối/ngày', note: 'Vận động 30p/ngày × 5'},
    ],
  },
  {
    id: 'lesson_sinh11_nhip_tim',
    title: 'Sinh học 11 — Câu 3 & 4: Nhịp tim & Rượu bia',
    language: 'vi',
    description: 'Cách tính nhịp tim, nhận xét kết quả đo và tác hại tích lũy của rượu bia lên hệ tuần hoàn.',
    createdAt: 1735570000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'sh2_1',
        english: 'Nhịp tim = số nhịp trong 30 giây × 2. Lần 1: 42 × 2 = 84 nhịp/phút. Lần 2: 38 × 2 = 76 nhịp/phút.',
        vietnamese: 'Câu 3a · Công thức & tính nhịp tim 2 lần',
      },
      {
        id: 'sh2_2',
        english: 'Lần 1 cao hơn lần 2 là 8 nhịp/phút. Cả hai đều trong khoảng bình thường của người trưởng thành (60–100 nhịp/phút).',
        vietnamese: 'Câu 3b · So sánh & ngưỡng bình thường',
      },
      {
        id: 'sh2_3',
        english: 'Sự khác nhau có thể do lần 1 vừa vận động, hồi hộp hoặc do sai số khi đếm. Nên cho bạn nghỉ 5–10 phút, đo vài lần rồi lấy trung bình.',
        vietnamese: 'Câu 3b · Lí do chênh & cách đo chuẩn',
      },
      {
        id: 'sh2_4',
        english: 'Gây tim đập nhanh, rối loạn nhịp tim. Làm tổn thương, suy yếu cơ tim, có thể dẫn đến suy tim. Làm tăng huyết áp, tổn thương thành mạch, tăng nguy cơ xơ vữa và đột quỵ.',
        vietnamese: 'Câu 4a · Ảnh hưởng của lạm dụng rượu bia',
      },
      {
        id: 'sh2_5',
        english: 'Mỗi lần uống gây một phần tổn thương. Uống thường xuyên khiến tim và mạch chưa kịp phục hồi đã bị tổn thương tiếp. Cơ thể có khả năng bù trừ nên giai đoạn đầu chưa có biểu hiện rõ.',
        vietnamese: 'Câu 4b · Vì sao tác hại tích lũy?',
      },
      {
        id: 'sh2_6',
        english: 'Bỏ hoặc giảm dần rượu bia, ăn uống lành mạnh, tập thể dục, khám định kì. Người nghiện rượu cần được bác sĩ hỗ trợ khi cai.',
        vietnamese: 'Câu 4c · Biện pháp hạn chế tác hại',
      },
      {
        id: 'sh2_7',
        english: 'Cồn ức chế hệ thần kinh, làm giảm tỉnh táo, phản xạ chậm, phối hợp động tác và phán đoán kém, nên dễ gây tai nạn. Pháp luật Việt Nam cũng cấm điều khiển phương tiện khi có nồng độ cồn.',
        vietnamese: 'Câu 4d · Không lái xe sau uống rượu bia',
      },
    ],
    vocabulary: [
      {term: 'nhịp tim bình thường', meaning: '60–100 nhịp/phút ở người trưởng thành', note: 'Đo sau khi nghỉ 5–10p'},
      {term: 'cơ chế bù trừ', meaning: 'giai đoạn đầu chưa lộ triệu chứng rõ', note: 'Tổn thương tích lũy dần'},
    ],
  },
  {
    id: 'lesson_sinh11_mien_dich',
    title: 'Sinh học 11 — Câu 6 & 7: Miễn dịch & Mầm bệnh',
    language: 'vi',
    description: 'Khái niệm, 3 vai trò của miễn dịch và các yếu tố quyết định khả năng mắc bệnh.',
    createdAt: 1735560000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'sh3_1',
        english: 'Miễn dịch là khả năng cơ thể chống lại các tác nhân gây bệnh, đảm bảo cơ thể khỏe mạnh.',
        vietnamese: 'Câu 6a · Khái niệm miễn dịch',
      },
      {
        id: 'sh3_2',
        english: 'Vai trò: ngăn chặn mầm bệnh xâm nhập; tiêu diệt mầm bệnh, tế bào bị nhiễm, tế bào ung thư và độc tố; ghi nhớ mầm bệnh để phản ứng nhanh, mạnh hơn ở lần sau.',
        vietnamese: 'Câu 6a · 3 vai trò của miễn dịch',
      },
      {
        id: 'sh3_3',
        english: 'Khả năng miễn dịch (không đặc hiệu và đặc hiệu) ở mỗi người khác nhau.',
        vietnamese: 'Câu 7 · Khả năng miễn dịch khác nhau',
      },
      {
        id: 'sh3_4',
        english: 'Thể trạng: tuổi, di truyền, dinh dưỡng, bệnh nền, lối sống, tinh thần.',
        vietnamese: 'Câu 7 · Yếu tố thể trạng',
      },
      {
        id: 'sh3_5',
        english: 'Tiêm phòng hoặc từng mắc bệnh: cơ thể đã có kháng thể và tế bào nhớ.',
        vietnamese: 'Câu 7 · Tiêm phòng / từng mắc bệnh',
      },
      {
        id: 'sh3_6',
        english: 'Mầm bệnh: số lượng, độc lực, con đường xâm nhập và thời gian tiếp xúc khác nhau.',
        vietnamese: 'Câu 7 · Yếu tố từ mầm bệnh',
      },
      {
        id: 'sh3_7',
        english: 'Kết luận: cơ thể chỉ mắc bệnh khi mầm bệnh đủ độc lực, đủ số lượng, xâm nhập đúng đường và hệ miễn dịch không đủ sức chống lại.',
        vietnamese: 'Câu 7 · Kết luận khi nào mắc bệnh',
      },
    ],
    vocabulary: [
      {term: '3 vai trò miễn dịch', meaning: 'ngăn chặn · tiêu diệt · ghi nhớ', note: 'Ghi nhớ để phản ứng nhanh'},
      {term: 'tế bào nhớ', meaning: 'hình thành sau tiêm phòng hoặc từng mắc bệnh', note: 'Đi kèm kháng thể'},
    ],
  },
  {
    id: 'lesson_vi_nghi_luan',
    title: 'Tiếng Việt — Ý chí và sự kiên trì',
    language: 'vi',
    description: 'Đoạn nghị luận xã hội ngắn 4 câu để luyện gõ tiếng Việt, nạp Hồi hải mã hoặc kiểm tra đọc lại.',
    createdAt: 1735550000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'vi1_1',
        english: 'Kiên trì là yếu tố quyết định giúp con người vượt qua khó khăn và chạm tới thành công.',
        vietnamese: 'Gợi ý: Kiên trì → vượt khó khăn → thành công',
      },
      {
        id: 'vi1_2',
        english: 'Mỗi thất bại nhỏ đều là một bài học quý giá giúp chúng ta trưởng thành và vững vàng hơn.',
        vietnamese: 'Gợi ý: Thất bại nhỏ → bài học → trưởng thành',
      },
      {
        id: 'vi1_3',
        english: 'Thay vì bỏ cuộc trước thử thách, người có ý chí luôn tìm cách sửa sai và bước tiếp từng ngày.',
        vietnamese: 'Gợi ý: Không bỏ cuộc → sửa sai → bước tiếp',
      },
      {
        id: 'vi1_4',
        english: 'Chính sự bền bỉ trong những việc nhỏ hằng ngày sẽ tạo nên những thay đổi lớn lao trong tương lai.',
        vietnamese: 'Gợi ý: Bền bỉ việc nhỏ → thay đổi lớn tương lai',
      },
    ],
    vocabulary: [
      {term: 'kiên trì / bền bỉ', meaning: 'giữ vững mục tiêu không nản lòng', note: 'Từ khóa nghị luận'},
      {term: 'bài học quý giá', meaning: 'kinh nghiệm đáng trân trọng sau vấp ngã', note: 'Cụm dẫn chứng'},
    ],
  },
  {
    id: 'lesson_vi_vat_ly_11',
    title: 'Tiếng Việt — Tóm tắt Dao động điều hòa',
    language: 'vi',
    description: 'Đoạn lý thuyết Vật lý 11 ngắn gọn để học thuộc bằng phương pháp đọc lại & Hồi hải mã.',
    createdAt: 1735540000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'vi2_1',
        english: 'Dao động điều hòa là dao động trong đó li độ của vật là một hàm cosin hoặc sin của thời gian.',
        vietnamese: 'Gợi ý: Định nghĩa dao động điều hòa',
      },
      {
        id: 'vi2_2',
        english: 'Biên độ dao động luôn có giá trị dương và là độ lệch cực đại của vật khỏi vị trí cân bằng.',
        vietnamese: 'Gợi ý: Khái niệm biên độ A',
      },
      {
        id: 'vi2_3',
        english: 'Chu kỳ là khoảng thời gian ngắn nhất để vật thực hiện được một dao động toàn phần.',
        vietnamese: 'Gợi ý: Khái niệm chu kỳ T',
      },
      {
        id: 'vi2_4',
        english: 'Tần số là số dao động toàn phần mà vật thực hiện được trong một giây.',
        vietnamese: 'Gợi ý: Khái niệm tần số f',
      },
    ],
    vocabulary: [
      {term: 'li độ (x)', meaning: 'độ lệch khỏi vị trí cân bằng', note: 'Đơn vị: m hoặc cm'},
      {term: 'biên độ (A)', meaning: 'độ lệch cực đại, luôn dương', note: 'A > 0'},
      {term: 'chu kỳ (T)', meaning: 'thời gian 1 dao động toàn phần', note: 'Đơn vị: giây (s)'},
      {term: 'tần số (f)', meaning: 'số dao động trong 1 giây', note: 'Đơn vị: Hz'},
    ],
  },
  {
    id: 'lesson_asean_poster',
    title: 'Đề xuất Sự kiện Làm Áp phích ASEAN',
    language: 'en',
    description:
      'Bài đề xuất sự kiện giao lưu học sinh ASEAN gồm 4 phần: Mở đầu, Chi tiết, Mục tiêu & lợi ích, Kết luận.',
    createdAt: 1735530000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'ap_1',
        english:
          'We would like to propose an "ASEAN Poster Making Event" to welcome a group of students from ASEAN countries who are coming to visit our school next month.',
        vietnamese:
          'Mở đầu: Chúng em xin đề xuất "Sự kiện Làm Áp phích ASEAN" nhằm chào đón đoàn học sinh từ các nước ASEAN đến thăm trường chúng ta vào tháng tới.',
        glosses: [
          {phrase: 'would like to propose', meaning: 'xin đề xuất'},
          {phrase: 'Poster Making Event', meaning: 'sự kiện làm áp phích'},
          {phrase: 'to welcome', meaning: 'để chào đón'},
          {phrase: 'a group of students', meaning: 'một đoàn học sinh'},
          {phrase: 'ASEAN countries', meaning: 'các nước ASEAN'},
          {phrase: 'coming to visit', meaning: 'sắp đến thăm'},
          {phrase: 'next month', meaning: 'tháng tới'},
        ],
      },
      {
        id: 'ap_2',
        english:
          'The event will take place in the school hall and last for one day, from 8:00 a.m. to 4:00 p.m.',
        vietnamese:
          'Chi tiết: Sự kiện sẽ diễn ra tại hội trường nhà trường và kéo dài trong một ngày, từ 8:00 sáng đến 4:00 chiều.',
        glosses: [
          {phrase: 'take place', meaning: 'diễn ra'},
          {phrase: 'school hall', meaning: 'hội trường trường'},
          {phrase: 'last for one day', meaning: 'kéo dài một ngày'},
          {phrase: 'from 8:00 a.m.', meaning: 'từ 8 giờ sáng'},
          {phrase: 'to 4:00 p.m.', meaning: 'đến 4 giờ chiều'},
        ],
      },
      {
        id: 'ap_3',
        english:
          'Grade 11 students and our visitors will take part in training workshops on poster design, attend presentations on current issues in ASEAN, and join a poster-making competition.',
        vietnamese:
          'Học sinh khối 11 và các bạn khách mời sẽ tham gia hội thảo tập huấn thiết kế áp phích, dự các buổi thuyết trình về những vấn đề thời sự ở ASEAN và tham gia cuộc thi làm áp phích.',
        glosses: [
          {phrase: 'Grade 11 students', meaning: 'học sinh khối 11'},
          {phrase: 'visitors', meaning: 'khách mời'},
          {phrase: 'take part in', meaning: 'tham gia vào'},
          {phrase: 'training workshops', meaning: 'hội thảo tập huấn'},
          {phrase: 'poster design', meaning: 'thiết kế áp phích'},
          {phrase: 'attend presentations', meaning: 'dự thuyết trình'},
          {phrase: 'current issues', meaning: 'vấn đề hiện tại'},
          {phrase: 'competition', meaning: 'cuộc thi'},
        ],
      },
      {
        id: 'ap_4',
        english:
          'The event will help young people from ASEAN countries meet, share ideas, and build a stronger community.',
        vietnamese:
          'Mục tiêu & lợi ích: Sự kiện sẽ giúp giới trẻ từ các nước ASEAN gặp gỡ, chia sẻ ý tưởng và xây dựng một cộng đồng vững mạnh hơn.',
        glosses: [
          {phrase: 'young people', meaning: 'giới trẻ'},
          {phrase: 'meet', meaning: 'gặp gỡ'},
          {phrase: 'share ideas', meaning: 'chia sẻ ý tưởng'},
          {phrase: 'build', meaning: 'xây dựng'},
          {phrase: 'stronger community', meaning: 'cộng đồng vững mạnh hơn'},
        ],
      },
      {
        id: 'ap_5',
        english:
          "It will also develop students' teamwork skills and promote shared values among participants.",
        vietnamese:
          'Sự kiện cũng sẽ phát triển kỹ năng làm việc nhóm cho học sinh và thúc đẩy các giá trị chung giữa những người tham gia.',
        glosses: [
          {phrase: 'develop', meaning: 'phát triển'},
          {phrase: 'teamwork skills', meaning: 'kỹ năng làm việc nhóm'},
          {phrase: 'promote', meaning: 'thúc đẩy'},
          {phrase: 'shared values', meaning: 'giá trị chung'},
          {phrase: 'among participants', meaning: 'giữa người tham gia'},
        ],
      },
      {
        id: 'ap_6',
        english:
          'We sincerely hope you will consider our proposal, as we believe it will be a meaningful and unforgettable experience for everyone.',
        vietnamese:
          'Kết luận: Chúng em chân thành mong thầy/cô xem xét đề xuất này, vì chúng em tin đây sẽ là trải nghiệm ý nghĩa và khó quên đối với tất cả mọi người.',
        glosses: [
          {phrase: 'sincerely hope', meaning: 'chân thành mong rằng'},
          {phrase: 'consider our proposal', meaning: 'xem xét đề xuất'},
          {phrase: 'as we believe', meaning: 'vì chúng em tin'},
          {phrase: 'meaningful', meaning: 'ý nghĩa'},
          {phrase: 'unforgettable experience', meaning: 'trải nghiệm khó quên'},
        ],
      },
    ],
    vocabulary: [
      {term: 'propose an event', meaning: 'đề xuất một sự kiện', note: 'Cấu trúc bài viết đề xuất'},
      {term: 'take place in', meaning: 'diễn ra tại', note: 'Bằng happen in, dùng trang trọng hơn'},
      {term: 'take part in', meaning: 'tham gia vào', note: 'Bằng participate in / join'},
      {term: 'current issues', meaning: 'những vấn đề thời sự hiện tại', note: 'Cụm danh từ hay dùng'},
      {term: 'promote shared values', meaning: 'thúc đẩy các giá trị chung', note: 'Collocation ăn điểm'},
      {term: 'unforgettable experience', meaning: 'trải nghiệm khó quên', note: 'unforgettable (adj): không thể quên'},
    ],
  },
  {
    id: 'lesson_screen_time',
    title: 'Thiết bị kỹ thuật số và thanh thiếu niên',
    description:
      'Bài luận gốc từ mã nguồn của bạn về việc cha mẹ không nên hạn chế nghiêm ngặt thời gian dùng thiết bị điện tử.',
    createdAt: 1735450000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'st_1',
        english: "Digital devices play an essential part in teenagers' lives nowadays.",
        vietnamese:
          'Các thiết bị kỹ thuật số đóng vai trò thiết yếu trong cuộc sống của thanh thiếu niên ngày nay.',
        glosses: [
          {phrase: 'Digital devices', meaning: 'thiết bị số'},
          {phrase: 'play an essential part', meaning: 'đóng vai trò thiết yếu'},
          {phrase: 'in', meaning: 'trong'},
          {phrase: "teenagers' lives", meaning: 'cuộc sống thanh thiếu niên'},
          {phrase: 'nowadays', meaning: 'ngày nay'},
        ],
      },
      {
        id: 'st_2',
        english: "I strongly believe that parents should not strictly limit their children's screen time.",
        vietnamese:
          'Tôi hoàn toàn tin rằng cha mẹ không nên hạn chế nghiêm ngặt thời gian sử dụng thiết bị điện tử của con mình.',
        glosses: [
          {phrase: 'strongly believe', meaning: 'hoàn toàn tin rằng'},
          {phrase: 'parents', meaning: 'cha mẹ'},
          {phrase: 'should not', meaning: 'không nên'},
          {phrase: 'strictly limit', meaning: 'hạn chế nghiêm ngặt'},
          {phrase: "children's", meaning: 'của con cái'},
          {phrase: 'screen time', meaning: 'thời gian dùng màn hình'},
        ],
      },
      {
        id: 'st_3',
        english: 'First of all, limiting technology use restricts the benefits teens can gain from it.',
        vietnamese:
          'Trước hết, việc hạn chế sử dụng công nghệ làm giảm những lợi ích mà thanh thiếu niên có thể nhận được từ công nghệ.',
        glosses: [
          {phrase: 'First of all', meaning: 'trước hết'},
          {phrase: 'limiting', meaning: 'việc hạn chế'},
          {phrase: 'technology use', meaning: 'sử dụng công nghệ'},
          {phrase: 'restricts', meaning: 'làm giảm, kìm hãm'},
          {phrase: 'benefits', meaning: 'lợi ích'},
          {phrase: 'teens', meaning: 'thanh thiếu niên'},
          {phrase: 'gain from it', meaning: 'nhận được từ nó'},
        ],
      },
      {
        id: 'st_4',
        english:
          'In fact, teenagers can learn useful knowledge and necessary skills through educational games and videos.',
        vietnamese:
          'Trên thực tế, thanh thiếu niên có thể học được những kiến thức hữu ích và các kỹ năng cần thiết thông qua các trò chơi và video mang tính giáo dục.',
        glosses: [
          {phrase: 'In fact', meaning: 'trên thực tế'},
          {phrase: 'teenagers', meaning: 'thanh thiếu niên'},
          {phrase: 'learn', meaning: 'học'},
          {phrase: 'useful knowledge', meaning: 'kiến thức hữu ích'},
          {phrase: 'necessary skills', meaning: 'kỹ năng cần thiết'},
          {phrase: 'through', meaning: 'thông qua'},
          {phrase: 'educational games', meaning: 'trò chơi giáo dục'},
          {phrase: 'videos', meaning: 'video'},
        ],
      },
      {
        id: 'st_5',
        english:
          'In addition, when screen time is strictly controlled, the gap between parents and children may become wider.',
        vietnamese:
          'Ngoài ra, khi thời gian sử dụng thiết bị điện tử bị kiểm soát nghiêm ngặt, khoảng cách giữa cha mẹ và con cái có thể trở nên lớn hơn.',
        glosses: [
          {phrase: 'In addition', meaning: 'ngoài ra'},
          {phrase: 'screen time', meaning: 'thời gian dùng máy'},
          {phrase: 'strictly controlled', meaning: 'bị kiểm soát chặt'},
          {phrase: 'the gap', meaning: 'khoảng cách'},
          {phrase: 'between', meaning: 'giữa'},
          {phrase: 'parents and children', meaning: 'cha mẹ và con cái'},
          {phrase: 'become wider', meaning: 'trở nên lớn hơn'},
        ],
      },
      {
        id: 'st_6',
        english: 'Teenagers might think their parents are unfair and refuse to communicate with them.',
        vietnamese:
          'Thanh thiếu niên có thể nghĩ rằng cha mẹ mình không công bằng và từ chối giao tiếp với họ.',
        glosses: [
          {phrase: 'Teenagers', meaning: 'thanh thiếu niên'},
          {phrase: 'might think', meaning: 'có thể nghĩ'},
          {phrase: 'parents', meaning: 'cha mẹ'},
          {phrase: 'unfair', meaning: 'không công bằng'},
          {phrase: 'refuse to', meaning: 'từ chối'},
          {phrase: 'communicate', meaning: 'giao tiếp'},
        ],
      },
      {
        id: 'st_7',
        english: "In conclusion, parents should not strictly limit their teenagers' screen time.",
        vietnamese:
          'Tóm lại, cha mẹ không nên hạn chế nghiêm ngặt thời gian sử dụng thiết bị điện tử của con ở độ tuổi thanh thiếu niên.',
        glosses: [
          {phrase: 'In conclusion', meaning: 'tóm lại'},
          {phrase: 'parents', meaning: 'cha mẹ'},
          {phrase: 'should not', meaning: 'không nên'},
          {phrase: 'strictly limit', meaning: 'hạn chế nghiêm ngặt'},
          {phrase: 'screen time', meaning: 'thời gian dùng máy'},
        ],
      },
      {
        id: 'st_8',
        english:
          'Teens can benefit from educational screen activities, and parents can build better relationships with their children by avoiding strict device control.',
        vietnamese:
          'Thanh thiếu niên có thể hưởng lợi từ các hoạt động sử dụng thiết bị điện tử mang tính giáo dục, và cha mẹ có thể xây dựng mối quan hệ tốt đẹp hơn với con cái bằng cách tránh kiểm soát các thiết bị điện tử một cách quá nghiêm khắc.',
        glosses: [
          {phrase: 'benefit from', meaning: 'hưởng lợi từ'},
          {phrase: 'educational', meaning: 'mang tính giáo dục'},
          {phrase: 'activities', meaning: 'hoạt động'},
          {phrase: 'build better relationships', meaning: 'xây quan hệ tốt hơn'},
          {phrase: 'children', meaning: 'con cái'},
          {phrase: 'by avoiding', meaning: 'bằng cách tránh'},
          {phrase: 'strict device control', meaning: 'kiểm soát chặt thiết bị'},
        ],
      },
    ],
    vocabulary: [
      {term: 'play an essential part in', meaning: 'đóng vai trò thiết yếu trong', note: 'Cụm từ ăn điểm bài luận'},
      {term: 'strictly limit', meaning: 'hạn chế nghiêm ngặt', note: 'Phó từ + động từ'},
      {term: 'restrict the benefits', meaning: 'làm giảm những lợi ích', note: 'restrict (v): kìm hãm'},
      {term: 'useful knowledge', meaning: 'kiến thức hữu ích', note: 'knowledge là danh từ không đếm được'},
      {term: 'refuse to communicate', meaning: 'từ chối giao tiếp', note: 'refuse + to V'},
      {term: 'build better relationships', meaning: 'xây dựng mối quan hệ tốt hơn', note: 'Collocation phổ biến'},
    ],
  },
  {
    id: 'lesson_daily_habits',
    title: 'Thói quen học tập hiệu quả mỗi ngày',
    description: 'Đoạn ngắn 5 câu luyện phản xạ ghi nhớ cấu trúc câu thông dụng về thói quen học tiếng Anh.',
    createdAt: 1735440000000,
    isBuiltin: true,
    sentences: [
      {
        id: 'dh_1',
        english: 'Learning a little every day is much better than studying for hours once a week.',
        vietnamese: 'Học một chút mỗi ngày tốt hơn nhiều so với học nhiều giờ một lần mỗi tuần.',
        glosses: [
          {phrase: 'Learning a little', meaning: 'học một chút'},
          {phrase: 'every day', meaning: 'mỗi ngày'},
          {phrase: 'much better', meaning: 'tốt hơn nhiều'},
          {phrase: 'studying for hours', meaning: 'học nhiều giờ'},
          {phrase: 'once a week', meaning: 'một lần/tuần'},
        ],
      },
      {
        id: 'dh_2',
        english: 'When you type a sentence from memory, your brain remembers both meaning and spelling.',
        vietnamese: 'Khi bạn gõ lại một câu từ trí nhớ, bộ não sẽ nhớ cả nghĩa lẫn chính tả.',
        glosses: [
          {phrase: 'type a sentence', meaning: 'gõ một câu'},
          {phrase: 'from memory', meaning: 'từ trí nhớ'},
          {phrase: 'brain', meaning: 'bộ não'},
          {phrase: 'remembers', meaning: 'ghi nhớ'},
          {phrase: 'meaning', meaning: 'ý nghĩa'},
          {phrase: 'spelling', meaning: 'chính tả'},
        ],
      },
      {
        id: 'dh_3',
        english: 'Reading each sentence aloud helps you connect sound with written words.',
        vietnamese: 'Đọc to từng câu giúp bạn kết nối âm thanh với mặt chữ viết.',
        glosses: [
          {phrase: 'Reading', meaning: 'việc đọc'},
          {phrase: 'each sentence', meaning: 'mỗi câu'},
          {phrase: 'aloud', meaning: 'thành tiếng'},
          {phrase: 'connect', meaning: 'kết nối'},
          {phrase: 'sound', meaning: 'âm thanh'},
          {phrase: 'written words', meaning: 'chữ viết'},
        ],
      },
      {
        id: 'dh_4',
        english: 'Do not worry about making small mistakes while practicing.',
        vietnamese: 'Đừng lo lắng về việc mắc những lỗi nhỏ trong lúc luyện tập.',
        glosses: [
          {phrase: 'Do not worry', meaning: 'đừng lo lắng'},
          {phrase: 'making', meaning: 'mắc phải'},
          {phrase: 'small mistakes', meaning: 'lỗi nhỏ'},
          {phrase: 'while practicing', meaning: 'lúc luyện tập'},
        ],
      },
      {
        id: 'dh_5',
        english: 'Consistency turns short daily practice into lasting confidence.',
        vietnamese: 'Sự kiên trì biến những buổi luyện tập ngắn mỗi ngày thành sự tự tin bền vững.',
        glosses: [
          {phrase: 'Consistency', meaning: 'sự kiên trì'},
          {phrase: 'turns', meaning: 'biến thành'},
          {phrase: 'daily practice', meaning: 'luyện tập hằng ngày'},
          {phrase: 'lasting confidence', meaning: 'sự tự tin bền vững'},
        ],
      },
    ],
    vocabulary: [
      {term: 'from memory', meaning: 'từ trí nhớ, không nhìn mẫu', note: 'Cụm giới từ'},
      {term: 'read aloud', meaning: 'đọc thành tiếng', note: 'Cụm động từ'},
      {term: 'consistency', meaning: 'sự kiên trì, đều đặn', note: 'Danh từ'},
      {term: 'lasting confidence', meaning: 'sự tự tin bền vững', note: 'Cụm danh từ'},
    ],
  },
];
