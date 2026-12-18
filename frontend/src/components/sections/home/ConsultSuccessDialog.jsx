import { useEffect, useRef } from 'react'
import { Check } from 'lucide-react'

// Dùng <dialog> gốc: showModal() tự giữ focus trong popup, đóng bằng Esc và trả focus về chỗ cũ.
function ConsultSuccessDialog({ fullName, phone, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="consult-success-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[440px] border-4 border-black bg-[#fff8ea] text-[#141414] shadow-[8px_8px_0_#000] backdrop:bg-black/60"
    >
      <div className="px-6 py-8 text-center md:px-8">
        <span className="mx-auto grid h-16 w-16 place-items-center border-[3px] border-black bg-[#1f7a52] text-white shadow-[4px_4px_0_#000]">
          <Check size={34} strokeWidth={3.5} aria-hidden="true" />
        </span>
        <h2 id="consult-success-title" className="mt-6 text-[26px] font-black leading-tight tracking-tight">
          Gửi thông tin tư vấn thành công!
        </h2>
        <p className="mt-3 break-words text-[15px] font-bold leading-relaxed text-[#3d3a35]">
          Cảm ơn {fullName}. IELTSUNNY sẽ sớm liên hệ với bạn qua số {phone}.
        </p>
        <button
          type="button"
          autoFocus
          onClick={() => dialogRef.current.close()}
          className="mt-7 w-full bg-[#141414] py-3.5 text-[15px] font-extrabold text-white shadow-[4px_4px_0_#e8b93a] transition-transform hover:-translate-y-0.5"
        >
          Đã hiểu
        </button>
      </div>
    </dialog>
  )
}

export default ConsultSuccessDialog
