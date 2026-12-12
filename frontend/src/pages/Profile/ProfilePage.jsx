import Toast from "../../components/ui/Toast";
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, AtSign, ChevronRight, History, Layers, LoaderCircle, LockKeyhole, Phone, RotateCcw, UserRound } from 'lucide-react'
import { getMyProfile, updateMyProfile } from '../../services/authApi'
import './ProfilePage.css'

function ProfileForm({ profile, onSaved }) {
  const [draft, setDraft] = useState({ fullname: profile.fullname, phone: profile.phone || '' })
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const changed = draft.fullname.trim() !== profile.fullname || draft.phone.trim() !== (profile.phone || '')
  const change = (field, value) => { setDraft((previous) => ({ ...previous, [field]: value })); setFeedback(null) }
  const reset = () => { setDraft({ fullname: profile.fullname, phone: profile.phone || '' }); setFeedback(null) }
  const save = async (event) => {
    event.preventDefault()
    if (saving || !changed) return
    setSaving(true)
    setFeedback(null)
    try {
      const updated = await updateMyProfile({ fullname: draft.fullname.trim(), phone: draft.phone.trim() })
      setDraft({ fullname: updated.fullname, phone: updated.phone || '' })
      onSaved(updated)
      setFeedback({ success: true, message: 'Đã lưu thông tin của bạn.' })
    } catch (error) {
      setFeedback({ success: false, message: error.message })
    } finally { setSaving(false) }
  }
  return <section className="profile-form-panel" id="profile-form" aria-labelledby="profile-form-title">
    <div className="profile-section-heading"><div><h2 id="profile-form-title">Thông tin cá nhân</h2></div><UserRound size={23} aria-hidden="true" /></div>
    <form onSubmit={save}>
      <fieldset disabled={saving}>
        <label className="profile-field" htmlFor="profile-name">
          <span className="profile-field-label">Họ và tên <span aria-hidden="true">*</span></span>
          <span className="profile-input-wrap"><UserRound size={19} aria-hidden="true" /><input id="profile-name" name="fullname" autoComplete="name" placeholder="Họ và tên của bạn" required maxLength={255} value={draft.fullname} onChange={(event) => change('fullname', event.target.value)} /></span>
        </label>
        <label className="profile-field" htmlFor="profile-email">
          <span className="profile-field-label">Email đăng nhập</span>
          <span className="profile-input-wrap is-readonly"><AtSign size={19} aria-hidden="true" /><input id="profile-email" type="email" name="email" autoComplete="email" value={profile.email} readOnly aria-describedby="profile-email-hint" /><LockKeyhole size={15} aria-hidden="true" /></span>
          <small id="profile-email-hint">Địa chỉ email đang dùng để đăng nhập tài khoản.</small>
        </label>
        <label className="profile-field" htmlFor="profile-phone">
          <span className="profile-field-label">Số điện thoại <small>(không bắt buộc)</small></span>
          <span className="profile-input-wrap"><Phone size={19} aria-hidden="true" /><input id="profile-phone" type="tel" name="phone" autoComplete="tel" placeholder="Thêm số điện thoại" maxLength={30} value={draft.phone} onChange={(event) => change('phone', event.target.value)} /></span>
        </label>
      </fieldset>
      <Toast message={feedback?.message} type={feedback?.success ? 'success' : 'error'} onClose={() => setFeedback(null)} />
      <div className="profile-form-actions">
        <button type="button" className="profile-reset" disabled={!changed || saving} onClick={reset}>Hủy thay đổi</button>
        <button type="submit" className="profile-save" disabled={!changed || !draft.fullname.trim() || saving}><span aria-hidden="true">{saving ? <LoaderCircle size={21} className="profile-spinner" /> : <ArrowRight size={24} />}</span><strong>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</strong></button>
      </div>
    </form>
  </section>
}

function ProfileGarden() {
  const plants = [
    { image: "forest-pine", left: "1.3%", width: "max(80px, 7.7vw)", swaying: true },
    { image: "forest-tree-pink", left: "8%", width: "max(130px, 12.5vw)", desktop: true },
    { image: "forest-tree-green", left: "34%", width: "max(110px, 10.15vw)", swaying: true, delay: "-.35s" },
    { image: "forest-bush-pink", left: "50%", width: "4.65vw", desktop: true },
    { image: "forest-pine", left: "60%", width: "max(90px, 8.9vw)", swaying: true, delay: "-.7s" },
    { image: "forest-tree-green", left: "72.1%", width: "max(120px, 10.7vw)", desktop: true },
    { image: "forest-tree-pink", left: "86%", width: "max(130px, 12.5vw)", swaying: true, delay: "-1.05s" },
  ]
  return <div className="profile-garden" aria-hidden="true">
    <div className="profile-garden-trees">
      {plants.map((plant) => <img key={plant.left} src={`/assets/pixel/${plant.image}.png`} alt="" draggable="false" decoding="async" className={`profile-garden-plant${plant.swaying ? " is-swaying" : ""}${plant.desktop ? " is-desktop" : ""}`} style={{ '--plant-left': plant.left, '--plant-width': plant.width, animationDelay: plant.delay }} />)}
      <span className="profile-garden-bush-green" />
      {[[18, '#f5a2bb'], [30, '#f3e8a3'], [46, '#efd23a'], [57, '#f5a2bb'], [69, '#f3e8a3'], [88, '#efd23a']].map(([left, color]) => <span key={left} className="profile-garden-flower" style={{ left: `${left}%`, '--flower-color': color }} />)}
    </div>
    <div className="profile-garden-grass" />
  </div>
}

export default function ProfilePage() {
  const [state, setState] = useState({ profile: null, error: '' })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getMyProfile(controller.signal).then((profile) => {
      if (!controller.signal.aborted) setState({ profile, error: '' })
    }).catch((error) => {
      if (!controller.signal.aborted) setState({ profile: null, error: error.message })
    })
    return () => controller.abort()
  }, [version])
  const profile = state.profile
  return <main className="profile-page">
    <div className="profile-sky" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <span key={index} />)}</div>
    <div className="profile-hero"><div className="profile-container">
      <Link className="profile-back" to="/"><ArrowLeft size={17} aria-hidden="true" />Quay lại chọn kỹ năng</Link>
      <header className="profile-heading"><span>TÀI KHOẢN CỦA BẠN</span><h1>Thông tin người dùng</h1></header>
    </div></div>
    <div className="profile-container profile-body">
    {state.error ? <section className="profile-loading" role="alert"><Toast message={state.error} type="error" /><p>{state.error}</p><button type="button" className="profile-small-button" onClick={() => { setState({ profile: null, error: '' }); setVersion((value) => value + 1) }}><RotateCcw size={16} />Thử lại</button></section>
      : !profile ? <div className="profile-loading" role="status"><LoaderCircle size={24} className="profile-spinner" />Đang tải thông tin của bạn...</div>
        : <div className="profile-layout">
          <aside className="profile-summary" aria-label="Tài khoản và lối tắt">
            <div className="profile-identity"><span className="profile-avatar" aria-hidden="true">{profile.fullname.trim().charAt(0).toLocaleUpperCase('vi-VN') || 'B'}</span><h2>{profile.fullname}</h2></div>
            <nav aria-label="Tài khoản"><a href="#profile-form" aria-current="page"><UserRound size={18} />Thông tin cá nhân</a><Link to="/vocabulary/dashboard?tab=history"><History size={18} />Lịch sử làm đề<ChevronRight size={15} /></Link><Link to="/vocabulary/dashboard?tab=notebook"><Layers size={18} />Sổ từ vựng<ChevronRight size={15} /></Link></nav>
          </aside>
          <div className="profile-content">
            <ProfileForm profile={profile} onSaved={(updated) => setState({ profile: updated, error: '' })} />
          </div>
        </div>}
    </div>
    <ProfileGarden />
  </main>
}
