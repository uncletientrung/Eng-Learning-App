import { getAccessToken } from "./authApi";
import { API_BASE_URL } from "../constant/apiConfig";

const BASE = API_BASE_URL;

// Gửi JWT cho các API backend, giữ nguyên URL và payload.
const responseError = async (response, message) => {
  const text = await response.text();
  let detail = text;
  try {
    const data = JSON.parse(text);
    const errors = Object.entries(data.errors ?? {}).map(([key, value]) => `${key}: ${value}`);
    detail = errors.join("; ") || data.message || data.detail || data.title || text;
  } catch { /* Giữ nguyên nội dung lỗi dạng text. */ }
  if (typeof detail !== "string") detail = JSON.stringify(detail);
  if (/^\s*</.test(detail)) detail = "Server trả về HTML thay vì JSON";
  // Lý do từ chối do máy chủ viết sẵn (ví dụ đề đã đủ 40 câu) thì hiện nguyên văn.
  if (response.status === 400 && detail === text && /^Mỗi đề/.test(text)) return new Error(text);
  return new Error(`${message} (HTTP ${response.status})${detail ? `: ${detail.slice(0, 1000)}` : ""}`);
};

const readJson = async (response) => {
  const text = await response.text();
  return text.trim() ? JSON.parse(text) : null;
};

// ================= LISTENING TEST =================

// Lấy tất cả Listening Test
export const getListeningTests = async (signal) => {
  const response = await fetch(`${BASE}/api/listening-tests`,
      {
          signal,
          headers: {
              authorization: `Bearer ${getAccessToken()}`,
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể lấy danh sách Listening Test");
  }

  const data = await readJson(response);
  return data;
};

// Lấy Listening Test theo ID
export const getListeningTest = async (testId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}`,
      {
          headers:{
              authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không tìm thấy Listening Test");
  }

  const data = await readJson(response);
  return data;
};

// Thêm Listening Test
export const createListeningTest = async (payload) => {
  const response = await fetch(`${BASE}/api/listening-tests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
        authorization:`Bearer ${getAccessToken()}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw await responseError(response, "Không thể tạo Listening Test");
  }

  const data = await readJson(response);
  return data;
};

// Cập nhật Listening Test
export const updateListeningTest = async (testId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể cập nhật Listening Test");
  }

  if (response.status === 204) return null;

  return await readJson(response);
};

// Ẩn hoặc công khai Listening Test
export const setListeningTestStatus = async (testId, isActive) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${getAccessToken()}`
        },
        body: JSON.stringify({ isActive })
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể đổi trạng thái Listening Test");
  }
};

// Xóa Listening Test
export const deleteListeningTest = async (testId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}`,
      {
        method: "DELETE",
          headers: {
            authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể xóa Listening Test");
  }

  return true;
};


// ================= LISTENING EXERCISE =================

// Lấy danh sách Listening Exercise thuộc Test
export const getListeningExercises = async (testId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises`,
      {
          headers:{
              authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể lấy danh sách Listening Exercise");
  }

  const data = await readJson(response);
  return data;
};

// Lấy Listening Exercise theo ID
export const getListeningExercise = async (testId, exerciseId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises/${exerciseId}`,
      {
          headers: {
              authorization: `Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không tìm thấy Listening Exercise");
  }

  const data = await readJson(response);
  return data;
};

// Thêm Listening Exercise
export const createListeningExercise = async (testId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify({
          ...payload,
          listeningTestId: Number(testId)
        })
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể tạo Listening Exercise");
  }

  const data = await readJson(response);
  return data;
};

// Cập nhật Listening Exercise
export const updateListeningExercise = async (
    testId,
    exerciseId,
    payload
) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises/${exerciseId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể cập nhật Listening Exercise");
  }

  if (response.status === 204) return null;

  return await readJson(response);
};

// Xóa Listening Exercise
export const deleteListeningExercise = async (testId, exerciseId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises/${exerciseId}`,
      {
        method: "DELETE",
          headers: {
            authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể xóa Listening Exercise");
  }

  return true;
};


// ================= LISTENING QUESTION =================

// Lấy danh sách Question thuộc Exercise
export const getListeningQuestions = async (exerciseId, signal) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions`,
      {
        signal: signal,
          headers: {
            authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể lấy danh sách Listening Question");
  }

  const data = await readJson(response);
  return data;
};

// Lấy Listening Question theo ID
export const getListeningQuestion = async (exerciseId, questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions/${questionId}`,
      {
          headers: {
              authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không tìm thấy Listening Question");
  }

  const data = await readJson(response);
  return data;
};

// Thêm Listening Question
export const createListeningQuestion = async (exerciseId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify({
          ...payload,
          exerciseId: Number(exerciseId)
        })
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể tạo Listening Question");
  }

  const data = await readJson(response);
  return data;
};

// Cập nhật Listening Question
export const updateListeningQuestion = async (
    exerciseId,
    questionId,
    payload
) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions/${questionId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify({
          ...payload,
          id: Number(questionId),
          exerciseId: Number(exerciseId)
        })
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể cập nhật Listening Question");
  }

  if (response.status === 204) return null;

  return await readJson(response);
};

// Xóa Listening Question
export const deleteListeningQuestion = async (exerciseId, questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions/${questionId}`,
      {
        method: "DELETE",
          headers: {
            authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể xóa Listening Question");
  }

  return true;
};


// ================= LISTENING QUESTION OPTION =================

// Lấy danh sách Question Option
export const getListeningOptions = async (questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options`,
      {
          headers: {
              authorization: `Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể lấy danh sách Listening Option");
  }

  const data = await readJson(response);
  return data;
};

// Lấy Question Option theo ID
export const getListeningOption = async (questionId, optionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options/${optionId}`,
      {
          headers: {
              authorization: `Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không tìm thấy Listening Option");
  }

  const data = await readJson(response);
  return data;
};

// Thêm Question Option
export const createListeningOption = async (questionId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify(
            (Array.isArray(payload) ? payload : [payload]).map(option => ({
              ...option,
              questionId: Number(questionId)
            }))
        )
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể tạo Listening Option");
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

// Cập nhật Question Option
export const updateListeningOption = async (
    questionId,
    optionId,
    payload
) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options/${optionId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể cập nhật Listening Option");
  }

  if (response.status === 204) return null;

  return await readJson(response);
};

// Xóa Question Option
export const deleteListeningOption = async (questionId, optionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options/${optionId}`,
      {
        method: "DELETE",
          headers: {
            authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể xóa Listening Option");
  }

  return true;
};


// ================= LISTENING FILL BLANK ANSWER =================

// Lấy danh sách Fill Blank Answer
export const getListeningFillBlankAnswers = async (questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-fill-blank`,
      {
          headers: {
              authorization: `Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể lấy danh sách Fill Blank Answer");
  }

  const data = await readJson(response);
  return data;
};

// Lấy Fill Blank Answer theo ID
export const getListeningFillBlankAnswer = async (questionId, answerId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-fill-blank/${answerId}`,
      {
          headers: {
              authorization: `Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không tìm thấy Fill Blank Answer");
  }

  const data = await readJson(response);
  return data;
};

// Thêm Fill Blank Answer
export const createListeningFillBlankAnswer = async (payload) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${payload.questionId}/listening-fill-blank`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể tạo Fill Blank Answer");
  }

  const data = await readJson(response);
  return data;
};

// Cập nhật Fill Blank Answer
export const updateListeningFillBlankAnswer = async (
    questionId,
    answerId,
    payload
) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-fill-blank/${answerId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
            authorization:`Bearer ${getAccessToken()}`
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể cập nhật Fill Blank Answer");
  }

  if (response.status === 204) return null;

  return await readJson(response);
};

// Xóa Fill Blank Answer
export const deleteListeningFillBlankAnswer = async (
    questionId,
    answerId
) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-fill-blank/${answerId}`,
      {
        method: "DELETE",
          headers: {
            authorization:`Bearer ${getAccessToken()}`
          }
      }
  );

  if (!response.ok) {
    throw await responseError(response, "Không thể xóa Fill Blank Answer");
  }

  return true;
};
// ================= UPLOAD AUDIO =================

export const uploadListeningAudio = async (file) => {

    const response = await fetch(
        `/api/upload-audio?filename=${encodeURIComponent(file.name)}`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/octet-stream"
            },

            body: file
        }
    );

    if (!response.ok) {
        const error = await response.json();

        throw new Error(
            error.message || "Không thể upload audio"
        );
    }

    const data = await response.json();
    return data;
};


//load dữ liệu bài thi listening
export const getListeningQuestionsTest = async (exercises, signal) => {
    const token = getAccessToken();
    const results = await Promise.all(
        exercises.map(async exercise => {
            const response = await fetch(
                `${BASE}/api/listening-exercises/${exercise.id}/listening-questions`, {
                    signal,
                    headers: token ? { Authorization: `Bearer ${getAccessToken()}` } : {}
                }
            );
            if (!response.ok) {
                throw new Error("Không lấy được câu hỏi Listening.");
            }
            const data = await response.json();
            const items = Array.isArray(data) ? data : data?.items;
            if (!Array.isArray(items))
            {
                throw new Error("Dữ liệu câu hỏi không hợp lệ.");
            }
            return items.map(q => ({...q, exerciseId: exercise.id}));
        })
    );
    return results.flat();
};
export const submitTest = async (userId,Payload) =>{
    const response = await fetch(`${BASE}/api/users/${userId}/listening-attempts`,
        {
            method: 'POST',
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${getAccessToken()}`
            }    ,
            body: JSON.stringify(Payload)
        }
    )

    if (!response.ok) {
        throw await responseError(response, "Không thể lưu kết quả Listening");
    }
    return await response.json();
}