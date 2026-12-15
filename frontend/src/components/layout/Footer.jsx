import { Send } from 'lucide-react'
import GardenScenery from '../sections/home/GardenScenery'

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
      <GardenScenery className="pixel-footer__sky" />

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
