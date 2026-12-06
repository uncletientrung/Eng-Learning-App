import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import LinkButton from '../../components/ui/LinkButton'

const skillPlans = [
  {
    icon: '🎙️',
    name: 'SPEAKING · 1 THÁNG',
    price: '149.000đ',
    priceDetail: 'Truy cập trong 30 ngày ~4.967đ / ngày',
    checkColor: '#5a8dff',
    summary: 'Tự tin hơn qua từng lượt trả lời: luyện câu hỏi Part 1–3, ghi âm để nghe lại và xem nhận xét phát âm sau bài. Bạn sẽ biết mình cần chú ý điều gì rồi thử lại, thay vì luyện mãi mà không rõ chỗ nào cần cải thiện.',
    features: [
      'Luyện câu hỏi Speaking Part 1, Part 2 và Part 3 theo từng đề, từ câu trả lời ngắn đến phần trình bày dài hơn.',
      'Ghi âm và lưu từng lượt trả lời để tiện nghe lại quá trình luyện tập của bạn.',
      'Xem nhận xét phát âm ngay cạnh bài nói đã lưu, giúp nhận ra phần cần chú ý.',
      'Nghe lại câu trả lời, chọn điểm muốn cải thiện rồi thu âm lại với mục tiêu rõ ràng hơn.',
    ],
    button: 'CHỌN GÓI NÀY',
    buttonHref: '#skill-plans',
  },
  {
    icon: '✍️',
    name: 'WRITING · 1 THÁNG',
    price: '149.000đ ',
    priceDetail: 'Truy cập trong 30 ngày ~4.967đ / ngày',
    checkColor: '#ff5a9e',
    summary: 'Bắt đầu từ những câu dịch Việt–Anh, rồi tiến tới Writing Task 1 và Task 2. Mỗi bài là dịp luyện cách diễn đạt, nhận đánh giá theo bốn tiêu chí IELTS và quay lại sửa đúng phần còn yếu.',
    features: [
      'Luyện dịch Việt–Anh theo chủ đề, vận dụng từ vựng và ngữ pháp vào cách diễn đạt của chính bạn.',
      'Thực hành Writing Task 1 và Task 2 với các dạng bài có trong thư viện.',
      'Nhận đánh giá theo bốn tiêu chí IELTS để biết điểm mạnh và phần cần cải thiện trong bài viết.',
      'Lưu bài đang làm, xem lại nhận xét rồi tiếp tục hoàn thiện từng câu chữ.',
    ],
    button: 'CHỌN GÓI NÀY',
    buttonHref: '#skill-plans',
  },
  {
    icon: '📖',
    name: 'READING + LISTENING · 1 THÁNG',
    price: '199.000đ',
    priceDetail: 'Truy cập trong 30 ngày ~6.633đ / ngày',
    checkColor: '#6a8042',
    summary: 'Rèn cả đọc và nghe trong một gói: luyện Reading với thư viện bài tập, rồi chuyển sang đề Listening Cambridge có audio ngay trong ứng dụng. Tập trung vào kỹ năng bạn muốn củng cố trong từng buổi học.',
    features: [
      'Luyện đọc hiểu với thư viện Reading và nhiều dạng câu hỏi có trong ứng dụng.',
      'Thực hành Listening với bộ đề Cambridge và mở audio ngay trong ứng dụng.',
      'Chủ động chuyển giữa Reading và Listening để dành thời gian cho kỹ năng cần củng cố.',
      'Một gói cho bạn 30 ngày luyện cả hai kỹ năng.',
    ],
    button: 'CHỌN GÓI NÀY',
    buttonHref: '#skill-plans',
  },
]

const allSkillsFeatures = [
  'Speaking: luyện câu hỏi Part 1–3 theo từng đề, ghi âm câu trả lời, nghe lại và xem nhận xét phát âm.',
  'Writing: luyện dịch Việt–Anh theo chủ đề, thực hành Task 1/2 và nhận đánh giá theo bốn tiêu chí IELTS.',
  'Reading: rèn đọc hiểu với thư viện bài tập và nhiều dạng câu hỏi trong ứng dụng.',
  'Listening: làm các bài trong bộ đề Cambridge và mở audio luyện nghe ngay trong ứng dụng.',
]

const membershipPlans = [
  {
    name: 'ĐỦ 4 KỸ NĂNG · 1 THÁNG',
    price: '299.000đ',
    priceDetail: 'Truy cập trong 30 ngày ~9.967đ / ngày',
    checkColor: '#ff5a5a',
    summary: 'Bắt đầu luyện đủ bốn kỹ năng trong 30 ngày với một gói duy nhất. Bạn có thể đổi trọng tâm giữa Speaking, Writing, Reading và Listening theo mục tiêu của từng buổi học.',
    features: allSkillsFeatures,
  },
  {
    name: 'ĐỦ 4 KỸ NĂNG · 3 THÁNG',
    price: '699.000đ',
    priceDetail: 'Truy cập trong 90 ngày ~233.000đ / tháng · ~7.767đ / ngày',
    summary: 'Ba tháng để xây nhịp học đều đặn: luân phiên cả bốn kỹ năng, quay lại những phần cần cải thiện và duy trì kế hoạch lâu hơn. Đây là lựa chọn cân bằng giữa thời gian luyện tập và mức tiết kiệm.',
    popular: true,
    saving: 'Tiết kiệm 198.000đ so với mua 3 tháng lẻ',
    checkColor: '#4caf6d',
    features: allSkillsFeatures,
  },
  {
    name: 'ĐỦ 4 KỸ NĂNG · 6 THÁNG',
    price: '1.111.111đ',
    priceDetail: 'Truy cập trong 180 ngày ~185.185đ / tháng · ~6.173đ / ngày',
    summary: 'Sáu tháng để duy trì việc luyện tập lâu dài và linh hoạt đổi trọng tâm giữa bốn kỹ năng theo tiến độ của bạn. Gói có mức chi phí trung bình mỗi tháng thấp nhất trong ba lựa chọn.',
    bestValue: true,
    saving: 'Tiết kiệm 682.889đ so với mua 6 tháng lẻ',
    checkColor: '#3b6cf6',
    features: allSkillsFeatures,
  },
]

function FeatureList({ features, checkColor }) {
  return (
    <ul className="space-y-3">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-2.5 text-[14px] leading-6 text-[#242424]">
          <span
            className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#111] text-[#111]"
            style={{ backgroundColor: checkColor }}
            aria-hidden="true"
          >
            <Check size={12} strokeWidth={3} className="text-white"/>
          </span>
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  )
}

function PriceCard({ plan }) {
  return (
    <article className="relative flex h-full flex-col rounded-[20px] border-4 border-[#111] bg-white shadow-[8px_8px_0_rgba(0,0,0,0.12)]">
      <div className="flex flex-1 flex-col px-5 pb-6 pt-6 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] border-[3px] border-[#111] bg-[#ffe08a] text-2xl shadow-[3px_3px_0_#111]">
            {plan.icon}
          </span>
          <h3 className="font-baloo text-[18px] font-extrabold leading-tight text-[#111]">{plan.name}</h3>
        </div>


        <div className="mt-4">
          <p className="font-baloo text-[34px] font-extrabold leading-none text-[#111]">{plan.price}</p>
          <p className="mt-1 inline-flex max-w-full rounded-[10px] border-2 border-[#111] bg-[#ffe08a] px-2.5 py-[3px] text-[12px] font-bold text-[#111]">
            {plan.priceDetail}
          </p>
        </div>

        <div className="my-3 h-[4px] rounded-sm bg-[#111] " />
        <FeatureList features={plan.features} checkColor={plan.checkColor} />

        <div className="mt-auto pt-6">
          <a
            href={plan.buttonHref}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border-[3px] border-[#111] bg-white p-3 text-center font-baloo text-[15px] font-bold text-[#111] shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-1"
          >
            {plan.button} <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  )
}

function MembershipCard({ plan }) {
  const cardStyle = plan.popular
    ? 'z-[3] border-[6px] border-[#111] bg-[#fff3c9] shadow-[14px_14px_0_rgba(0,0,0,0.3)] md:-translate-y-2 md:scale-[1.05]'
    : plan.bestValue
      ? 'border-4 border-[#111] bg-[#ffe4e1] shadow-[8px_8px_0_rgba(0,0,0,0.16)]'
      : 'border-4 border-[#111] bg-white shadow-[8px_8px_0_rgba(0,0,0,0.12)]'

  return (
    <article className={`relative flex h-full flex-col rounded-[20px] ${cardStyle}`}>
      {plan.popular && (
        <div className="absolute -top-[22px] left-1/2 z-[2] -translate-x-1/2 -rotate-3 whitespace-nowrap rounded-[30px] border-[3px] border-[#111] bg-[#ff5a36] px-[22px] py-2 font-baloo text-[15px] font-bold text-white shadow-[4px_4px_0_rgba(0,0,0,0.3)]">
          🔥 PHỔ BIẾN
        </div>
      )}
      {plan.bestValue && (
        <div className="absolute -top-[18px] left-1/2 z-[2] -translate-x-1/2 -rotate-3 whitespace-nowrap rounded-[30px] border-[3px] border-[#111] bg-[#ff9f45] px-[18px] py-1.5 font-baloo text-[13px] font-bold text-[#111]">
          TIẾT KIỆM NHẤT
        </div>
      )}

      <div className={`flex flex-1 flex-col px-5 pb-6 ${plan.popular ? 'pt-9' : 'pt-8'} sm:px-7 sm:pb-7`}>
        <h3 className="font-baloo text-[22px] font-extrabold text-[#111]">{plan.name}</h3>
        <div className="mt-4">
          <p className="font-baloo text-[34px] font-extrabold leading-none text-[#111]">{plan.price}</p>
          <p
            className={`mt-1 inline-flex max-w-full rounded-[10px] border-2 border-[#111] px-2.5 py-[3px] text-[12px] font-bold text-[#111] ${
              plan.popular ? "bg-white" : "bg-[#ffe08a]"
            }`}
          >            
            {plan.priceDetail}
          </p>
        </div>

        {plan.saving && (
          <p className="mt-4 rounded-[14px] border-[3px] border-[#111] bg-[#ff5a36] px-3 py-2 text-center text-[13px] font-extrabold text-white shadow-[3px_3px_0_#111]">
            {plan.saving}
          </p>
        )}

        <div className="my-5 h-[2px] bg-[#111]/10" />
        <FeatureList features={plan.features} checkColor={plan.checkColor} />

        <a
          href="#all-skills"
          className={`mt-auto flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border-[3px] border-[#111] p-3.5 text-center font-baloo font-bold transition-transform hover:-translate-y-1 ${
            plan.popular
              ? 'mt-6 bg-[#ff5a36] text-[17px] text-white shadow-[6px_6px_0_#111]'
              : 'mt-6 bg-[#ffe08a] text-[15px] text-[#111] shadow-[4px_4px_0_#111]'
          }`}
        >
          CHỌN GÓI NÀY <ArrowRight size={18} aria-hidden="true" />
        </a>
      </div>
    </article>
  )
}

function PremiumPage() {
  return (
    <main className="min-h-screen bg-[#111] p-1.5 font-nunito text-[#111] sm:p-2">
      <div className="relative min-h-screen w-full overflow-hidden rounded-[20px] border-[10px] border-[#111] bg-[#6b8944] bg-[radial-gradient(rgba(255,255,255,0.35)_2px,transparent_2px)] bg-[length:32px_32px] p-4 pt-0 sm:rounded-[28px] sm:border-[14px] sm:p-9 sm:pt-13">
        <div className="pointer-events-none absolute right-[70px] top-5 z-[1] animate-[spin_6s_linear_infinite] text-[28px]" aria-hidden="true">✦</div>
        <div className="pointer-events-none absolute right-6 top-4 z-[1] animate-[spin_5s_linear_infinite_reverse] text-[18px]" aria-hidden="true">✦</div>
        <div className="pointer-events-none absolute bottom-[30px] left-10 z-[3] animate-[bounce_5s_ease-in-out_infinite] text-[26px]" aria-hidden="true">☁️</div>
        <div className="pointer-events-none absolute bottom-[60px] right-[50px] z-[3] animate-[spin_7s_linear_infinite] text-[20px]" aria-hidden="true">✦</div>

        <div className="relative z-[2] mx-auto mt-5 max-w-[1400px]">
          <LinkButton
            to="/"
            backgroundColor="bg-white"
            textColor="text-black"
            className="mb-5 px-10 py-2"
          >
            <ArrowLeft size={16} />
            Trở về
          </LinkButton>

          <section className="mb-12 overflow-hidden rounded-[20px] border-4 border-[#111] bg-white shadow-[14px_14px_0_rgba(0,0,0,0.15)]">
            <div className="flex items-center gap-2.5 border-b-4 border-[#111] bg-[linear-gradient(90deg,#ff9f45,#ff5a36)] px-4 py-3.5 sm:px-6">
              <div className="flex-1 text-center font-baloo text-[12px] font-bold text-[#111] sm:text-[16px]">
                THE IELTS DICTIONARY - HỌC IELTS TỪNG BƯỚC
              </div>
            </div>
            <div className="px-5 pb-8 pt-8 text-center sm:px-10 sm:pb-10 sm:pt-9">
              <h1 className="mb-2 font-baloo text-[30px] font-extrabold text-[#111] sm:text-[42px]">
                BẢNG GIÁ GÓI LUYỆN IELTS
              </h1>
              <p className="mx-auto max-w-3xl text-[15px] leading-7 text-[#555] sm:text-[17px]">
                Nền tảng học tập toàn diện, công nghệ cao — đưa bạn đến mục tiêu mình mong muốn.
              </p>
              <p className="mx-auto mt-4 inline-flex rounded-full border-2 border-[#111] bg-[#e8f0ff] px-4 py-2 font-baloo text-sm font-bold text-[#111] shadow-[3px_3px_0_#111]">
                Học từ vựng và ngữ pháp miễn phí - không cần đầu tư chi phí
              </p>
            </div>
          </section>

          <section id="skill-plans" aria-labelledby="skill-plans-label" className="mb-14 scroll-mt-6">
            <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[18px] border-[3px] border-[#111] bg-[#ffe08a] px-4 py-3 shadow-[8px_8px_0_rgba(0,0,0,0.12)] sm:gap-4 sm:px-5">
              <h2 id="skill-plans-label" className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 font-baloo text-[13px] font-extrabold uppercase tracking-wide text-[#111] sm:px-5">
                Gói theo kỹ năng
              </h2>
              <p className="flex-1 font-baloo text-[13px] font-extrabold leading-5 sm:text-[15px]">
                Chọn Speaking, Writing hoặc kết hợp Reading + Listening — phù hợp khi bạn muốn tập trung thời gian và ngân sách vào đúng kỹ năng cần cải thiện.
              </p>
              <p className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 text-sm font-bold text-[#111]">
                Vocab + Grammar vẫn miễn phí
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {skillPlans.map((plan) => <PriceCard key={plan.name} plan={plan} />)}
            </div>
          </section>

          <section id="all-skills" aria-labelledby="all-skills-label" className="mb-8 scroll-mt-6">
            <div className="mb-15 flex flex-wrap items-center gap-3 rounded-[18px] border-[3px] border-[#111] bg-[#ffe08a] px-4 py-3 shadow-[8px_8px_0_rgba(0,0,0,0.12)] sm:gap-4 sm:px-5">
              <h2 id="all-skills-label" className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 font-baloo text-[13px] font-extrabold uppercase tracking-wide text-[#111] sm:px-5">
                Đủ 4 kỹ năng
              </h2>
              <p className="flex-1 font-baloo text-[13px] font-extrabold leading-5 sm:text-[15px]">
                Luyện Speaking, Writing, Reading và Listening trong cùng một gói. Cả ba lựa chọn có cùng quyền lợi; chọn 1, 3 hoặc 6 tháng theo kế hoạch học và mức tiết kiệm bạn mong muốn.
              </p>
              <p className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 text-sm font-bold text-[#111]">
                Vocab + Grammar vẫn miễn phí
              </p>
            </div>
            <div className="grid grid-cols-1 gap-x-7 gap-y-14 md:grid-cols-3">
              {membershipPlans.map((plan) => <MembershipCard key={plan.name} plan={plan} />)}
            </div>
          </section>

        </div>
      </div>
    </main>
  )
}

export default PremiumPage
