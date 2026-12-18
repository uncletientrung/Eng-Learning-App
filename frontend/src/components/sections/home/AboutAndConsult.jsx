import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AtSign, CircleUser, Lock, Phone } from 'lucide-react'
import { sendConsultation } from '../../../services/consultationApi'
import ConsultSuccessDialog from './ConsultSuccessDialog'

const features = [
  { no: '01', tag: 'Luyện đủ', value: '4 kỹ năng', label: 'Nghe · Đọc · Viết · Nói', color: '#8b6fd6' },
  { no: '02', tag: 'Chấm điểm', value: 'AI', label: 'chấm Writing & Speaking', color: '#f07a45' },
  { no: '03', tag: 'Thư viện', value: '100+', label: 'đề Listening & Reading', color: '#e0679a' },
  { no: '04', tag: 'Miễn phí', value: 'FREE', label: 'từ vựng & ngữ pháp', color: '#f2c94c' },
]

const fields = [
  { name: 'fullName', label: 'Họ và tên', type: 'text', icon: CircleUser, autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', icon: AtSign, autoComplete: 'email' },
  { name: 'phone', label: 'Số điện thoại', type: 'tel', icon: Phone, autoComplete: 'tel' },
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[^\s@.]{2,}$/
// Di động (03x, 05x, 07x, 08x, 09x) hoặc máy bàn (02x), đầu 0 / 84 / +84. Giữ khớp với ConsultationsController.
const VN_PHONE_PATTERN = /^(?:\+?84|0)[ .-]?(?:(?:3[ .-]?[2-9]|5[ .-]?[25689]|7[ .-]?[06-9]|8[ .-]?[1-9]|9[ .-]?[0-9])(?:[ .-]?[0-9]){7}|2(?:[ .-]?[0-9]){9})$/

function validate({ fullName, email, phone }) {
  const errors = {}
  if (!fullName) errors.fullName = 'Vui lòng nhập họ và tên.'
  else if (fullName.length < 2 || fullName.length > 100) errors.fullName = 'Họ và tên phải từ 2 đến 100 ký tự.'
  if (!email) errors.email = 'Vui lòng nhập email.'
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = 'Email không hợp lệ. Ví dụ: ten@gmail.com'
  if (!phone) errors.phone = 'Vui lòng nhập số điện thoại.'
  else if (!VN_PHONE_PATTERN.test(phone)) errors.phone = 'Số điện thoại Việt Nam không hợp lệ. Ví dụ: 0912 345 678'
  return errors
}

function AboutPanel() {
  return (
    <article className="home-panel home-panel--green relative overflow-hidden border-4 border-black px-6 pb-14 pt-7 text-white shadow-[10px_10px_0_#000] md:px-8">
      <p className="flex items-center gap-3 font-mono text-[12px] font-bold uppercase tracking-[0.25em]">
        <span className="bg-[#141414] px-2 py-1">02</span> Về IELTSUNNY
      </p>
      <p className="mt-6 text-[17px] font-extrabold">Học IELTS từng bước</p>
      <h2 className="mt-1 text-[36px] font-black uppercase leading-none tracking-tight [text-shadow:3px_3px_0_#0d3d2a] md:text-[44px]">
        Rạng rỡ mỗi ngày<span className="text-[#ff9f1a]">*</span>
      </h2>
      <p className="mt-4 max-w-[520px] text-[15.5px] font-bold leading-relaxed text-white/90">
        Luyện đề, học từ vựng và nhận chấm điểm ngay trên một nền tảng, theo đúng nhịp học của bạn.
      </p>
      <Link to="/premium" className="mt-6 inline-flex items-stretch shadow-[4px_4px_0_#0d3d2a] transition-transform hover:-translate-y-0.5">
        <span className="grid w-11 place-items-center bg-[#ff9f1a] text-xl font-black text-black">→</span>
        <span className="bg-[#141414] px-4 py-2.5 text-[14px] font-extrabold">Xem các gói học</span>
      </Link>

      <ul className="mt-8 grid gap-5 sm:grid-cols-2">
        {features.map((item) => (
          <li key={item.no} className="border-[3px] border-black bg-[#fff8ea] p-4 text-[#141414] shadow-[5px_5px_0_#0d3d2a]">
            <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#6b665e]">
              <span className="border-2 border-black px-1.5 py-0.5 text-white" style={{ background: item.color }}>{item.no}</span>
              {item.tag}
            </div>
            <p className="mt-3 text-[38px] font-black leading-none tracking-tight">{item.value}</p>
            <span className="mt-2 block h-1 w-10 border border-black" style={{ background: item.color }} />
            <p className="mt-2 text-[14px] font-bold">{item.label}</p>
          </li>
        ))}
      </ul>

      <p className="mt-7 flex items-center gap-3 rounded-full bg-white py-3 pl-3 pr-5 text-[14px] font-bold leading-snug text-[#141414] shadow-[0_6px_0_rgba(0,0,0,0.18)]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#141414] text-[11px] font-black text-[#ffc83d]">SUN</span>
        <span>Giúp bạn <span className="text-[#1f7a52]">đạt mục tiêu hiệu quả</span> nhờ luyện tập đều đặn và phản hồi tức thì.</span>
      </p>
      <div className="home-panel__ground home-panel__ground--green" aria-hidden="true" />
    </article>
  )
}

function ConsultPanel() {
  const [values, setValues] = useState({ fullName: '', email: '', phone: '' })
  const [status, setStatus] = useState({ state: 'idle', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(null)

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const trimmed = {
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
    }
    const nextErrors = validate(trimmed)
    setErrors(nextErrors)
    const firstInvalid = fields.find(({ name }) => nextErrors[name])
    if (firstInvalid) {
      setStatus({ state: 'idle', message: '' })
      form.elements[firstInvalid.name].focus()
      return
    }

    setStatus({ state: 'sending', message: '' })
    try {
      await sendConsultation(trimmed)
      setValues({ fullName: '', email: '', phone: '' })
      setStatus({ state: 'idle', message: '' })
      setSent(trimmed)
    } catch (error) {
      setStatus({ state: 'error', message: error.message })
    }
  }

  return (
    <article className="home-panel home-panel--yellow relative overflow-hidden border-4 border-black px-6 pb-14 pt-7 text-[#141414] shadow-[10px_10px_0_#000] md:px-8">
      <p className="flex items-center gap-3 font-mono text-[12px] font-bold uppercase tracking-[0.25em]">
        <span className="bg-[#141414] px-2 py-1 text-white">03</span> Tư vấn
      </p>
      <h2 className="mt-12 text-[36px] font-black uppercase leading-[1.05] tracking-tight md:text-[44px]">
        Nhận tư vấn
        <br />
        IELTS <span className="text-[#c8410f]">miễn phí</span><span className="text-[#ff9f1a]">*</span>
      </h2>
      <p className="mt-4 max-w-[520px] text-[15.5px] font-bold leading-relaxed text-[#3d3a35]">
        Nhập thông tin để được tư vấn lộ trình học IELTS phù hợp với mục tiêu của bạn.
      </p>

      <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-4">
        {fields.map(({ name, label, type, icon: Icon, autoComplete }) => (
          <div key={name}>
            <label className="flex items-center gap-3 border-[3px] border-black bg-white px-4 py-3 shadow-[4px_4px_0_#e8b93a] focus-within:shadow-[4px_4px_0_#c8410f]">
              <Icon size={17} className="shrink-0 text-[#c8410f]" aria-hidden="true" />
              <span className="sr-only">{label}</span>
              <input
                required
                name={name}
                type={type}
                autoComplete={autoComplete}
                placeholder={label}
                value={values[name]}
                onChange={(event) => {
                  setValues((previous) => ({ ...previous, [name]: event.target.value }))
                  setErrors((previous) => ({ ...previous, [name]: undefined }))
                }}
                aria-invalid={Boolean(errors[name])}
                aria-describedby={errors[name] ? `consult-${name}-error` : undefined}
                className="w-full bg-transparent text-[15px] font-bold outline-none placeholder:text-[#8a7f6c]"
              />
            </label>
            {errors[name] && (
              <p id={`consult-${name}-error`} className="mt-2 text-[13.5px] font-bold text-[#c8410f]">{errors[name]}</p>
            )}
          </div>
        ))}

        <button
          type="submit"
          disabled={status.state === 'sending'}
          className="group mt-2 flex items-stretch shadow-[4px_4px_0_#e8b93a] transition-transform hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70"
        >
          <span className="grid w-14 place-items-center bg-[#ff9f1a] text-2xl font-black transition-transform group-hover:translate-x-1">→</span>
          <span className="flex-1 bg-[#141414] py-3.5 text-center text-[15px] font-extrabold text-white">
            {status.state === 'sending' ? 'Đang gửi...' : 'Gửi!'}
          </span>
        </button>

        <p role="status" aria-live="polite" className="min-h-[20px] text-[14px] font-bold text-[#c8410f]">
          {status.message}
        </p>
        <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#6b5a3a]">
          <Lock size={13} aria-hidden="true" /> Thông tin của bạn chỉ dùng để liên hệ tư vấn
        </p>
      </form>
      <div className="home-panel__ground home-panel__ground--yellow" aria-hidden="true" />
      {sent && <ConsultSuccessDialog fullName={sent.fullName} phone={sent.phone} onClose={() => setSent(null)} />}
    </article>
  )
}

function AboutAndConsult() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <AboutPanel />
      <ConsultPanel />
    </div>
  )
}

export default AboutAndConsult
