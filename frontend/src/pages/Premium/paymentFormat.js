export function formatAmount(value) {
  return `${new Intl.NumberFormat('vi-VN').format(value)}đ`
}

export function formatDateTime(value) {
  if (!value) return 'Chưa ghi nhận'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Chưa ghi nhận'
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function paymentStatusLabel(status) {
  if (status === 'PAID') return 'Đã thanh toán'
  if (status === 'REJECTED') return 'Từ chối'
  return 'Chờ xác nhận'
}
