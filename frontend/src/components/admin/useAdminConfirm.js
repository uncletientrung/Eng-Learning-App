import { createContext, useContext } from "react";

export const AdminConfirmContext = createContext(null);

// Trả về hàm ask(options): Promise nhận false khi hủy, { reason } khi đồng ý.
export default function useAdminConfirm() {
  return useContext(AdminConfirmContext);
}
