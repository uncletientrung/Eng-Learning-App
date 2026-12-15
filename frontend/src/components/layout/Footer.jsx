import { Send } from 'lucide-react'
import { BlossomTree, Bush, Flower, PineTree, RoundTree } from '../sections/home/SoftScenery'
import '../sections/home/HomeCourses.css'

// Dải cây cỏ phía trên footer: vị trí tính theo % chiều ngang.
// sway: cây/hoa đung đưa; delay lệch nhau để không lắc cùng lúc.
const scenery = [
  { Shape: PineTree, height: 92, left: '3%', sway: true, delay: -0.4 },
  { Shape: BlossomTree, height: 118, left: '8%', sway: true, delay: -1.6 },
  { Shape: Flower, height: 26, props: { color: '#f49ab5' }, left: '17%', sway: true, delay: -0.9 },
  { Shape: Bush, height: 32, left: '21%' },
  { Shape: Flower, height: 22, props: { color: '#ffffff' }, left: '29%', sway: true, delay: -2.1 },
  { Shape: RoundTree, height: 108, left: '34%', sway: true, delay: -1.1, className: 'hidden sm:block' },
  { Shape: Flower, height: 26, props: { color: '#ffc83d' }, left: '46%', sway: true, delay: -0.3 },
  { Shape: Bush, height: 28, props: { color: 'pink' }, left: '50%' },
  { Shape: Flower, height: 22, props: { color: '#f49ab5' }, left: '57%', sway: true, delay: -1.8 },
  { Shape: PineTree, height: 104, left: '61%', sway: true, delay: -2.4, className: 'hidden sm:block' },
  { Shape: Flower, height: 24, props: { color: '#ffffff' }, left: '69%', sway: true, delay: -0.7 },
  { Shape: RoundTree, height: 104, left: '73%', sway: true, delay: -1.3, className: 'hidden md:block' },
  { Shape: Flower, height: 26, props: { color: '#ffc83d' }, left: '84%', sway: true, delay: -2.0 },
  { Shape: BlossomTree, height: 118, left: '88%', sway: true, delay: -0.6, className: 'hidden md:block' },
]

const linkGroups = [
  {
    title: 'Luyện thi',
    links: [
      ['IELTS Listening', '/listening'],
      ['IELTS Reading', '/reading'],
      ['IELTS Writing', '/writing'],
      ['IELTS Speaking', '/speaking'],
    ],
  },
  {
    title: 'Tài nguyên',
    links: [
      ['Sổ từ vựng', '/vocabulary/dashboard?tab=notebook'],
      ['Ngữ pháp', '/grammar'],
      ['Shadowing', '/shadowing'],
      ['Kinh Nghiệm Sĩ Tử', '/blog'],
    ],
  },
]

function Footer() {
  return (
    <footer className="text-white">
      <div className="pixel-footer__sky relative h-[130px] overflow-hidden sm:h-[160px]" aria-hidden="true">
        {scenery.map(({ Shape, height, props, left, sway, delay, className }, index) => (
          <Shape
            key={index}
            height={height}
            {...props}
            className={`absolute bottom-[18px] ${sway ? 'pixel-sway' : ''} ${className || ''}`}
            style={{ left, animationDelay: `${delay || 0}s` }}
          />
        ))}
        {/* Đồi cỏ uốn lượn */}
        <svg className="absolute inset-x-0 bottom-0 h-[34px] w-full" viewBox="0 0 1440 34" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 16 C 160 4, 320 4, 480 14 S 800 26, 960 14 S 1280 2, 1440 14 V36 H0 Z" fill="#7ccb4f" stroke="#141414" strokeWidth="4" vectorEffect="non-scaling-stroke" />
          <path d="M0 26 C 200 18, 400 20, 620 26 S 1060 32, 1240 24 S 1400 21, 1440 24" fill="none" stroke="#4e9f37" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      <div className="pixel-footer__soil">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 pb-16 pt-12 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div>
            <h3 className="font-baloo text-[34px] font-extrabold leading-none text-[#ffe27a] [text-shadow:3px_3px_0_#3b2412]">
              IELTSUNNY
            </h3>
            <p className="mt-4 text-sm font-semibold leading-relaxed text-[#ffe9c7]/85">
              Nền tảng học và luyện thi IELTS trực tuyến, đồng hành cùng bạn mỗi ngày tới band điểm mơ ước.
            </p>
          </div>

          {linkGroups.map((group) => (
            <div key={group.title}>
              <h3 className="mb-5 text-lg font-extrabold">{group.title}</h3>
              <ul className="space-y-3 text-sm font-bold text-[#ffe9c7]/85">
                {group.links.map(([label, href]) => (
                  <li key={href}>
                    <a href={href} className="hover:text-white hover:underline">{label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="mb-5 text-lg font-extrabold">Đăng Ký Nhận Tin</h3>
            <p className="mb-4 text-sm font-semibold text-[#ffe9c7]/85">
              Nhận tài liệu độc quyền và thông tin các khóa học ưu đãi hàng tuần.
            </p>
            <div className="flex shadow-[4px_4px_0_#3b2412]">
              <input
                type="email"
                placeholder="Nhập email của bạn..."
                aria-label="Email nhận tin"
                className="min-w-0 flex-1 border-[3px] border-r-0 border-black bg-[#fff8ea] px-3 py-2.5 text-sm font-semibold text-[#141414] outline-none placeholder:text-[#8a7f6c]"
              />
              <span className="grid w-12 place-items-center border-[3px] border-black bg-[#ff9f1a] text-black" aria-hidden="true">
                <Send size={18} />
              </span>
            </div>
          </div>
        </div>
        <p className="border-t-2 border-[#6f4527] py-5 text-center text-xs font-bold text-[#ffe9c7]/70">
          © {new Date().getFullYear()} IELTSUNNY
        </p>
      </div>
    </footer>
  )
}

export default Footer
