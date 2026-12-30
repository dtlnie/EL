import type {PalaceHouse} from '../types';

export const SEED_PALACE_HOUSES: PalaceHouse[] = [
  {
    id: 'house_sinh11_1',
    name: 'Nhà 1 · Huyết áp (Câu 1–2)',
    theme: 'bedroom',
    isBuiltin: true,
    slots: [
      {
        anchorId: 'door',
        text: 'Huyết áp tâm thu (số trên): áp lực máu lên thành động mạch khi tim co (pha tâm thất co). Đây là trị số cao nhất.',
        cue: 'Câu 1a · Huyết áp tâm thu',
      },
      {
        anchorId: 'shoes',
        text: 'Huyết áp tâm trương (số dưới): áp lực máu khi tim dãn (pha dãn chung). Đây là trị số thấp nhất.',
        cue: 'Câu 1a · Huyết áp tâm trương',
      },
      {
        anchorId: 'bookshelf',
        text: 'Người 1 (120/80 mmHg): bình thường. Người 2 (145/95 mmHg): cao hơn 25 tâm thu & 15 tâm trương, vượt ngưỡng 140/90 → dấu hiệu tăng huyết áp, cần đo lại nhiều lần.',
        cue: 'Câu 1b · Nhận xét 2 người',
      },
      {
        anchorId: 'chair',
        text: 'Nguy cơ nếu kéo dài: xơ vữa động mạch, suy tim, nhồi máu cơ tim, đột quỵ, suy thận, tổn thương mắt.',
        cue: 'Câu 1b · Nguy cơ huyết áp cao',
      },
      {
        anchorId: 'desk',
        text: 'Biện pháp: ăn giảm muối, hạn chế mỡ động vật, ăn nhiều rau quả; tập thể dục đều; không hút thuốc, hạn chế rượu bia; ngủ đủ, tránh căng thẳng; đo định kì & dùng thuốc theo bác sĩ.',
        cue: 'Câu 1c · Biện pháp phòng',
      },
      {
        anchorId: 'lamp',
        text: 'Ăn mặn → tăng áp suất thẩm thấu máu, giữ nước, thể tích máu tăng. Ít vận động → thừa cân, mỡ máu cao, tim mạch hoạt động kém.',
        cue: 'Câu 2a · Ăn mặn & ít vận động',
      },
      {
        anchorId: 'window',
        text: 'Căng thẳng → tăng tiết adrenaline, tim đập nhanh, mạch co. Rượu, bia → rối loạn nhịp tim, tổn thương cơ tim và mạch máu.',
        cue: 'Câu 2a · Căng thẳng & rượu bia',
      },
      {
        anchorId: 'bed',
        text: 'Tác hại kéo dài: tim co bóp mạnh làm cơ tim dày rồi suy tim; thành mạch tổn thương, giảm đàn hồi, xơ vữa; mạch hẹp/tắc/vỡ gây nhồi máu cơ tim, đột quỵ.',
        cue: 'Câu 2b · Tác hại kéo dài',
      },
      {
        anchorId: 'wardrobe',
        text: 'Ăn dưới 5 g muối/ngày, hạn chế đồ chế biến sẵn, tăng rau quả. Vận động ít nhất 30 phút/ngày, 5 ngày/tuần.',
        cue: 'Câu 2c · Ăn uống & vận động',
      },
      {
        anchorId: 'clock',
        text: 'Ngủ 7–8 giờ, nghỉ ngơi thư giãn; bỏ/hạn chế tối đa rượu bia, không hút thuốc; đo huyết áp thường xuyên và khám bác sĩ.',
        cue: 'Câu 2c · Tinh thần & theo dõi',
      },
    ],
  },
  {
    id: 'house_sinh11_2',
    name: 'Nhà 2 · Nhịp tim & Rượu bia (Câu 3–4)',
    theme: 'living',
    isBuiltin: true,
    slots: [
      {
        anchorId: 'lv_door',
        text: 'Công thức tính: Nhịp tim = số nhịp trong 30 giây × 2.',
        cue: 'Câu 3a · Công thức',
      },
      {
        anchorId: 'lv_plant',
        text: 'Lần 1: 42 × 2 = 84 nhịp/phút. Lần 2: 38 × 2 = 76 nhịp/phút.',
        cue: 'Câu 3a · Kết quả 2 lần đo',
      },
      {
        anchorId: 'lv_tv',
        text: 'Lần 1 cao hơn lần 2 là 8 nhịp/phút. Cả hai đều trong khoảng bình thường của người trưởng thành (60–100 nhịp/phút).',
        cue: 'Câu 3b · So sánh & ngưỡng',
      },
      {
        anchorId: 'lv_painting',
        text: 'Khác nhau có thể do lần 1 vừa vận động, hồi hộp hoặc sai số khi đếm. Nên nghỉ 5–10 phút, đo vài lần rồi lấy trung bình.',
        cue: 'Câu 3b · Giải thích & cách đo đúng',
      },
      {
        anchorId: 'lv_sofa',
        text: 'Lạm dụng rượu bia: tim đập nhanh, rối loạn nhịp tim; tổn thương, suy yếu cơ tim → suy tim; tăng huyết áp, tổn thương thành mạch → xơ vữa, đột quỵ.',
        cue: 'Câu 4a · Ảnh hưởng rượu bia',
      },
      {
        anchorId: 'lv_teatable',
        text: 'Mỗi lần uống gây một phần tổn thương. Uống thường xuyên khiến tim và mạch chưa kịp phục hồi đã bị tổn thương tiếp.',
        cue: 'Câu 4b · Tác hại tích lũy',
      },
      {
        anchorId: 'lv_window',
        text: 'Cơ thể có khả năng bù trừ nên giai đoạn đầu chưa có biểu hiện rõ ràng.',
        cue: 'Câu 4b · Vì sao khó phát hiện sớm',
      },
      {
        anchorId: 'lv_armchair',
        text: 'Bỏ hoặc giảm dần rượu bia, ăn uống lành mạnh, tập thể dục, khám định kì. Người nghiện rượu cần bác sĩ hỗ trợ khi cai.',
        cue: 'Câu 4c · Biện pháp',
      },
      {
        anchorId: 'lv_cabinet',
        text: 'Cồn ức chế thần kinh, giảm tỉnh táo, phản xạ chậm, phối hợp động tác và phán đoán kém → dễ tai nạn. Pháp luật Việt Nam cấm lái xe khi có nồng độ cồn.',
        cue: 'Câu 4d · Không lái xe sau uống rượu bia',
      },
    ],
  },
  {
    id: 'house_sinh11_3',
    name: 'Nhà 3 · Miễn dịch (Câu 6–7)',
    theme: 'library',
    isBuiltin: true,
    slots: [
      {
        anchorId: 'lb_door',
        text: 'Miễn dịch là khả năng cơ thể chống lại các tác nhân gây bệnh, đảm bảo cơ thể khỏe mạnh.',
        cue: 'Câu 6a · Khái niệm miễn dịch',
      },
      {
        anchorId: 'lb_globe',
        text: 'Vai trò 1: ngăn chặn mầm bệnh xâm nhập vào cơ thể.',
        cue: 'Câu 6a · Vai trò ngăn chặn',
      },
      {
        anchorId: 'lb_bookcase',
        text: 'Vai trò 2: tiêu diệt mầm bệnh, tế bào bị nhiễm, tế bào ung thư và độc tố.',
        cue: 'Câu 6a · Vai trò tiêu diệt',
      },
      {
        anchorId: 'lb_poster',
        text: 'Vai trò 3: ghi nhớ mầm bệnh để phản ứng nhanh, mạnh hơn ở lần sau.',
        cue: 'Câu 6a · Vai trò ghi nhớ',
      },
      {
        anchorId: 'lb_table',
        text: 'Khả năng miễn dịch (không đặc hiệu và đặc hiệu) ở mỗi người khác nhau.',
        cue: 'Câu 7 · Yếu tố miễn dịch',
      },
      {
        anchorId: 'lb_lamp',
        text: 'Thể trạng khác nhau: tuổi, di truyền, dinh dưỡng, bệnh nền, lối sống, tinh thần.',
        cue: 'Câu 7 · Yếu tố thể trạng',
      },
      {
        anchorId: 'lb_window',
        text: 'Tiêm phòng hoặc từng mắc bệnh: cơ thể đã có sẵn kháng thể và tế bào nhớ.',
        cue: 'Câu 7 · Tiêm phòng / từng mắc bệnh',
      },
      {
        anchorId: 'lb_bench',
        text: 'Mầm bệnh có số lượng, độc lực, con đường xâm nhập và thời gian tiếp xúc khác nhau.',
        cue: 'Câu 7 · Yếu tố mầm bệnh',
      },
      {
        anchorId: 'lb_tea',
        text: 'Kết luận: cơ thể chỉ mắc bệnh khi mầm bệnh đủ độc lực, đủ số lượng, xâm nhập đúng đường và hệ miễn dịch không đủ sức chống lại.',
        cue: 'Câu 7 · Kết luận',
      },
    ],
  },
];
