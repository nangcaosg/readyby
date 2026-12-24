import React from 'react';
import {
  Camera,
  Database,
  HeartPulse,
  Mail,
  Megaphone,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { LegalLayout } from './LegalLayout';

export const PrivacyPolicyPage: React.FC = () => {
  const { locale } = useReadyBy();
  const isVi = locale === 'vi';

  return (
    <LegalLayout
      currentRoute="/privacy"
      title={isVi ? 'Chính sách Bảo mật' : 'Privacy Policy'}
      subtitle={
        isVi
          ? 'ReadyBy tôn trọng tuyệt đối quyền riêng tư của bạn. Tài liệu này giải thích rõ những gì chúng tôi thu thập, cách xử lý AI và quyền kiểm soát dữ liệu của bạn.'
          : 'ReadyBy respects your privacy deeply. This policy explains clearly what data we collect, how AI Vision processes meal photos, and how you stay in full control.'
      }
      effectiveDate={
        isVi ? 'Ngày hiệu lực: 24 thg 12, 2026' : 'Effective Date: December 24, 2026'
      }
    >
      {/* 1. Official Contact */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Mail className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>{isVi ? '1. Thông tin liên hệ chính thức' : '1. Official Support & Privacy Contact'}</h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Nếu bạn có bất kỳ câu hỏi nào về quyền riêng tư, bảo mật dữ liệu hoặc yêu cầu xóa dữ liệu, vui lòng liên hệ trực tiếp nhóm phát triển ReadyBy qua email:'
            : 'For any questions regarding privacy, security, or data deletion requests, please contact the ReadyBy team directly at:'}{' '}
          <a
            href="mailto:nangcaosg@gmail.com"
            className="font-semibold text-[#2F7D63] underline underline-offset-2 hover:text-[#225E4A]"
          >
            nangcaosg@gmail.com
          </a>
          .
        </p>
      </section>

      {/* 2. Data We Collect */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Database className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>{isVi ? '2. Dữ liệu chúng tôi thu thập' : '2. Data We Collect'}</h2>
        </div>
        <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#4A5550] list-disc pl-4">
          <li>
            <strong>{isVi ? 'Thông tin tài khoản:' : 'Account information:'}</strong>{' '}
            {isVi
              ? 'Email và tên hiển thị khi bạn đăng nhập bằng Google hoặc Email/Mật khẩu (không thu thập khi dùng Chế độ Khách).'
              : 'Email address and display name when signing in via Google or Email/Password (not collected in Guest Mode).'}
          </li>
          <li>
            <strong>{isVi ? 'Chỉ số cơ thể tự nhập:' : 'Self-entered body metrics:'}</strong>{' '}
            {isVi
              ? 'Chiều cao, cân nặng hiện tại/mục tiêu, năm sinh, mức độ vận động và giới tính sinh học tùy chọn (chỉ dùng để tính toán năng lượng BMR/TDEE sát thực tế hơn).'
              : 'Height, current/target weight, birth year, activity level, and optional biological sex (used solely to estimate BMR/TDEE energy needs more accurately).'}
          </li>
          <li>
            <strong>{isVi ? 'Nhật ký sinh hoạt:' : 'Daily wellness logs:'}</strong>{' '}
            {isVi
              ? 'Nhật ký bữa ăn, lượng nước uống, cân nặng sáng bụng rỗng và ảnh món ăn do bạn chủ động chụp hoặc tải lên.'
              : 'Meal logs, hydration logs, morning fasted weight logs, and meal photos you actively capture or upload.'}
          </li>
        </ul>
      </section>

      {/* 3. One-Time Hand Calibration Privacy */}
      <section className="rounded-[22px] border border-[#2F7D63]/25 bg-[#EAF4F0]/55 p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>
            {isVi
              ? '3. Quyền riêng tư Cân chỉnh nắm tay 1 lần'
              : '3. One-Time Hand Calibration Privacy'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#2D3A34]">
          {isVi
            ? 'Ảnh cân chỉnh nắm tay chỉ được xử lý tức thời trong bộ nhớ để tính 2 thông số số học duy nhất ('
            : 'Hand calibration photos are processed transiently solely to calculate two numeric measurements ('}
          <code className="rounded bg-white/80 px-1 py-0.5 text-[11px] font-semibold text-[#225E4A]">
            fist_width_mm
          </code>
          ,{' '}
          <code className="rounded bg-white/80 px-1 py-0.5 text-[11px] font-semibold text-[#225E4A]">
            fist_length_mm
          </code>
          {isVi ? ') và ' : ') and are '}
          <strong>
            {isVi
              ? 'bị hủy ngay lập tức — không bao giờ lưu trữ'
              : 'immediately discarded — never stored'}
          </strong>
          {isVi
            ? ' trên máy chủ hay kho lưu trữ đám mây.'
            : ' on our servers or cloud storage.'}
        </p>
        <p className="text-xs sm:text-sm leading-relaxed text-[#2D3A34]">
          {isVi
            ? 'ReadyBy tuyệt đối không yêu cầu sử dụng thẻ ngân hàng, thẻ tín dụng hay giấy tờ tùy thân (CCCD/CMND/hộ chiếu). Nếu khung hình vô tình chứa vật thể giống thẻ hoặc giấy tờ tùy thân, hệ thống sẽ lập tức cảnh báo và ngừng trích xuất.'
            : 'ReadyBy never requests bank cards, credit cards, or government IDs. If sensitive documents or cards are accidentally captured, the system immediately warns you, blocks extraction, and discards the image.'}
        </p>
      </section>

      {/* 4. AI Processing & Photo Retention */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Camera className="h-4 w-4 shrink-0 text-[#3B9AE1]" />
          <h2>
            {isVi
              ? '4. Xử lý AI & Thời gian lưu giữ ảnh bữa ăn'
              : '4. AI Processing & Photo Retention'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Khi bạn dùng Camera Thông minh, ảnh bữa ăn được nén gọn trên thiết bị (≤ 800px) và gửi tới dịch vụ AI Vision bên thứ ba ('
            : 'When you use Smart Camera, meal photos are compressed on-device (≤ 800px) and sent to third-party AI Vision services ('}
          <strong>Google Gemini API</strong>
          {isVi
            ? ') duy nhất cho mục đích nhận diện món ăn và ước tính dinh dưỡng.'
            : ') solely to identify food items and estimate nutritional values.'}
        </p>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Với tài khoản đồng bộ đám mây, ảnh bữa ăn được lưu trong kho riêng tư chỉ thuộc quyền truy cập của chính bạn và '
            : 'For cloud-synced accounts, stored meal photos live in private user-scoped storage and are '}
          <strong>
            {isVi ? 'tự động xóa sau 30 ngày' : 'automatically deleted after 30 days'}
          </strong>
          {isVi
            ? ' (các chỉ số calo/dinh dưỡng dạng văn bản vẫn được giữ lại). Trong Chế độ Khách, dữ liệu chỉ lưu cục bộ trên trình duyệt/thiết bị của bạn.'
            : ' (text-based nutrition summaries remain). In Guest Mode, data is kept strictly locally on your device.'}
        </p>
      </section>

      {/* 5. Health & Wellness Disclaimer */}
      <section className="rounded-[22px] border border-[#E5A13B]/30 bg-[#FDF5E6]/65 p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#7C5214]">
          <HeartPulse className="h-4 w-4 shrink-0 text-[#B7791F]" />
          <h2>
            {isVi
              ? '5. Miễn trừ trách nhiệm Y tế & Sức khỏe'
              : '5. Health & Wellness Disclaimer'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#5F461E]">
          {isVi
            ? 'ReadyBy là công cụ hỗ trợ theo dõi dinh dưỡng và thói quen lối sống thông thường, KHÔNG phải thiết bị y tế và không thay thế cho tư vấn, chẩn đoán hoặc điều trị y khoa. Mọi chỉ số calo, BMI, BMR/TDEE và nhận xét AI chỉ mang tính tham khảo. Hãy tham khảo ý kiến bác sĩ hoặc chuyên gia dinh dưỡng nếu bạn có bệnh lý nền hoặc nhu cầu y tế đặc biệt.'
            : 'ReadyBy is a general lifestyle and nutrition tracking companion, NOT a medical device, and does not provide medical advice, diagnosis, or treatment. All calorie, BMI, BMR/TDEE estimates, and AI notes are for informational purposes only. Please consult a qualified healthcare professional for medical guidance.'}
        </p>
      </section>

      {/* 6. Ads & Affiliate Links Disclosure */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Megaphone className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>
            {isVi
              ? '6. Công bố Quảng cáo & Liên kết tiếp thị'
              : '6. Ads & Affiliate Links Disclosure'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Để duy trì trải nghiệm cốt lõi dễ tiếp cận, ReadyBy có thể hiển thị quảng cáo có thưởng tùy chọn (rewarded ads) hoặc các liên kết tiếp thị phù hợp ngữ cảnh cho những sản phẩm chăm sóc sức khỏe vật lý (như bình nước, cân điện tử, dụng cụ nhà bếp). Chúng tôi không bán dữ liệu sức khỏe cá nhân của bạn cho bên thứ ba.'
            : 'To keep core features accessible, ReadyBy may display optional rewarded ads or contextual affiliate links for physical wellness products (such as water bottles, kitchen scales, or wellness accessories). We never sell your personal health or nutrition data to third parties.'}
        </p>
      </section>

      {/* 7. User Rights & Data Deletion */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Trash2 className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>
            {isVi
              ? '7. Quyền của bạn & Cách xóa tài khoản / dữ liệu'
              : '7. User Rights & Data Deletion'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Bạn luôn có toàn quyền sở hữu dữ liệu của mình:'
            : 'You always retain full control over your personal data:'}
        </p>
        <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#4A5550] list-disc pl-4">
          <li>
            <strong>{isVi ? 'Trích xuất dữ liệu:' : 'Export your data:'}</strong>{' '}
            {isVi
              ? 'Tải xuống toàn bộ nhật ký của bạn dưới định dạng JSON bất kỳ lúc nào trong mục Mục tiêu & Cài đặt (Profile).'
              : 'Download all your logged tables as a structured JSON file anytime inside Profile settings.'}
          </li>
          <li>
            <strong>{isVi ? 'Xóa vĩnh viễn ngay trong ứng dụng:' : 'In-app permanent deletion:'}</strong>{' '}
            {isVi
              ? 'Mở tab Mục tiêu & Cài đặt → Quyền riêng tư & Dữ liệu → chọn "Xóa tài khoản & Dữ liệu" để xóa vĩnh viễn toàn bộ dữ liệu trên đám mây và thiết bị.'
              : 'Go to Profile → Privacy & Data Controls → tap "Delete Account & Data" to permanently erase all cloud and local records.'}
          </li>
          <li>
            <strong>{isVi ? 'Yêu cầu qua email:' : 'Email deletion request:'}</strong>{' '}
            {isVi
              ? 'Bạn cũng có thể gửi yêu cầu xóa tài khoản từ email đã đăng ký tới '
              : 'You may also email a deletion request from your registered address to '}
            <a
              href="mailto:nangcaosg@gmail.com"
              className="font-semibold text-[#2F7D63] underline underline-offset-2"
            >
              nangcaosg@gmail.com
            </a>
            {isVi ? ' (xử lý trong vòng 7 ngày làm việc).' : ' (processed within 7 business days).'}
          </li>
        </ul>
      </section>
    </LegalLayout>
  );
};
