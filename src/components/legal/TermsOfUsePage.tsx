import React from 'react';
import {
  CheckCircle2,
  Cpu,
  FileText,
  HeartPulse,
  Mail,
  UserX,
} from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { LegalLayout } from './LegalLayout';

export const TermsOfUsePage: React.FC = () => {
  const { locale } = useReadyBy();
  const isVi = locale === 'vi';

  return (
    <LegalLayout
      currentRoute="/terms"
      title={isVi ? 'Điều khoản Sử dụng' : 'Terms of Use'}
      subtitle={
        isVi
          ? 'Các điều khoản ngắn gọn, minh bạch khi bạn sử dụng ứng dụng theo dõi dinh dưỡng và nước uống ReadyBy.'
          : 'Clear, straightforward terms governing your use of the ReadyBy nutrition and hydration companion.'
      }
      effectiveDate={
        isVi ? 'Ngày hiệu lực: 24 thg 12, 2026' : 'Effective Date: December 24, 2026'
      }
    >
      {/* 1. Acceptance & Acceptable Use */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>{isVi ? '1. Phạm vi & Sử dụng hợp lệ' : '1. Acceptance & Acceptable Use'}</h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Bằng việc truy cập hoặc sử dụng ReadyBy (dưới dạng tài khoản đăng nhập hoặc Chế độ Khách), bạn đồng ý sử dụng ứng dụng cho mục đích cá nhân, hợp pháp. Bạn cam kết không tải lên nội dung trái pháp luật, không cố tình đưa thẻ ngân hàng/giấy tờ tùy thân vào tính năng chụp ảnh và không can thiệp trái phép vào hệ thống hoặc giới hạn API của ứng dụng.'
            : 'By accessing or using ReadyBy (as a signed-in user or in Guest Mode), you agree to use the app for lawful personal use. You agree not to upload unlawful content, intentionally submit sensitive financial/ID documents to camera features, or attempt to disrupt or abuse our services or APIs.'}
        </p>
      </section>

      {/* 2. Wellness / Non-Medical Disclaimer */}
      <section className="rounded-[22px] border border-[#E5A13B]/30 bg-[#FDF5E6]/65 p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#7C5214]">
          <HeartPulse className="h-4 w-4 shrink-0 text-[#B7791F]" />
          <h2>
            {isVi
              ? '2. Miễn trừ Y tế (Không phải tư vấn y khoa)'
              : '2. Wellness & Non-Medical Disclaimer'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#5F461E]">
          {isVi
            ? 'ReadyBy chỉ phục vụ mục đích theo dõi lối sống, dinh dưỡng và thói quen uống nước hàng ngày. Ứng dụng không cung cấp tư vấn y khoa, chẩn đoán hay điều trị bệnh lý. Bạn chịu trách nhiệm tự điều chỉnh mục tiêu năng lượng phù hợp thể trạng và nên tham vấn bác sĩ trước khi thay đổi chế độ ăn nếu đang mang thai, cho con bú hoặc có tình trạng sức khỏe đặc biệt.'
            : 'ReadyBy is designed strictly for general wellness, nutrition, and hydration awareness. It does not provide medical advice, diagnosis, or treatment. Always consult a qualified physician or registered dietitian before making significant dietary changes, especially if you have underlying health conditions.'}
        </p>
      </section>

      {/* 3. AI Nutrition Estimates */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Cpu className="h-4 w-4 shrink-0 text-[#3B9AE1]" />
          <h2>
            {isVi
              ? '3. Độ chính xác của ước lượng AI'
              : '3. AI Nutrition Estimate Accuracy'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Phân tích khẩu phần, calo và dưỡng chất bằng AI Vision (kể cả khi dùng chế độ cân chỉnh nắm tay) mang tính ước lượng dựa trên hình ảnh và thông tin bạn bổ sung. Các thành phần ẩn như dầu ăn, nước sốt hay đường có thể sai lệch so với thực tế — bạn luôn có thể tinh chỉnh nhanh bằng thanh trượt khẩu phần hoặc câu hỏi 1 chạm trước khi lưu.'
            : 'Portion, calorie, and macronutrient analyses powered by AI Vision (including calibrated fist mode) are estimates based on visual cues and your inputs. Hidden ingredients such as oils, sauces, or sweeteners may vary — you can always review and fine-tune items before saving.'}
        </p>
      </section>

      {/* 4. Service Availability & Third-Party Links */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <FileText className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>
            {isVi
              ? '4. Thay đổi dịch vụ & Liên kết bên thứ ba'
              : '4. Service Updates & Third-Party Links'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Chúng tôi có thể cập nhật tính năng, giao diện hoặc điều khoản này theo thời gian để cải thiện trải nghiệm. Ứng dụng có thể chứa quảng cáo có thưởng tùy chọn hoặc liên kết tiếp thị tới sản phẩm vật lý của bên thứ ba; ReadyBy không chịu trách nhiệm về nội dung hoặc giao dịch trên trang của bên thứ ba.'
            : 'We may update features or these terms periodically to improve ReadyBy. The app may feature optional rewarded ads or third-party product affiliate links; ReadyBy is not responsible for external websites or third-party transactions.'}
        </p>
      </section>

      {/* 5. Account Termination & Data Deletion */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <UserX className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>
            {isVi
              ? '5. Chấm dứt tài khoản & Xóa dữ liệu'
              : '5. Account Termination & Data Deletion'}
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Bạn có thể ngừng sử dụng hoặc xóa vĩnh viễn tài khoản và toàn bộ dữ liệu bất kỳ lúc nào ngay trong mục Mục tiêu & Cài đặt (Profile). Chúng tôi có quyền tạm ngừng hoặc chấm dứt tài khoản nếu phát hiện hành vi lạm dụng hệ thống hoặc vi phạm nghiêm trọng điều khoản này.'
            : 'You may stop using ReadyBy or permanently delete your account and all data at any time from Profile settings. We reserve the right to suspend or terminate accounts involved in system abuse or serious violations of these terms.'}
        </p>
      </section>

      {/* 6. Contact */}
      <section className="rounded-[22px] border border-[#ECEAE3] bg-white p-4 sm:p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Mail className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <h2>{isVi ? '6. Liên hệ' : '6. Contact'}</h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#4A5550]">
          {isVi
            ? 'Mọi thắc mắc về Điều khoản sử dụng, vui lòng gửi về email hỗ trợ chính thức: '
            : 'For any questions regarding these Terms of Use, please reach us at: '}
          <a
            href="mailto:nangcaosg@gmail.com"
            className="font-semibold text-[#2F7D63] underline underline-offset-2 hover:text-[#225E4A]"
          >
            nangcaosg@gmail.com
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
};
