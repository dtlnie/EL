import type {Lesson} from '../types';

export const SEED_LESSONS: Lesson[] = [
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
