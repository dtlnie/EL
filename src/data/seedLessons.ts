import type {Lesson} from '../types';

export const SEED_LESSONS: Lesson[] = [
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
