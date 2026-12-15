import API_URL from "../constant/apiConfig";

export async function sendConsultation({ fullName, email, phone }) {
  let response;
  try {
    response = await fetch(`${API_URL}/consultations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, phone }),
    });
  } catch (error) {
    throw new Error("Không kết nối được máy chủ. Vui lòng thử lại.", { cause: error });
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 429) throw new Error("Bạn gửi quá nhiều lần. Vui lòng thử lại sau ít phút.");
    const validationError = Object.values(data?.errors || {}).flat()[0];
    throw new Error(validationError || data?.message || "Không gửi được yêu cầu. Vui lòng thử lại.");
  }
  return data;
}
