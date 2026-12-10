const BASE = (
    import.meta.env.VITE_BACKEND_ENDPOINT || "http://localhost:5167"
).replace(/\/+$/, "");

// ================= LISTENING TEST =================

// Lấy tất cả Listening Test
export const getListeningTests = async () => {
  const response = await fetch(`${BASE}/api/listening-tests`);

  if (!response.ok) {
    throw new Error("Không thể lấy danh sách Listening Test");
  }

  const data = await response.json();
  return data;
};

// Lấy Listening Test theo ID
export const getListeningTest = async (testId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}`
  );

  if (!response.ok) {
    throw new Error("Không tìm thấy Listening Test");
  }

  const data = await response.json();
  return data;
};

// Thêm Listening Test
export const createListeningTest = async (payload) => {
  const response = await fetch(`${BASE}/api/listening-tests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error("Không thể tạo Listening Test");
  }

  const data = await response.json();
  return data;
};

// Cập nhật Listening Test
export const updateListeningTest = async (testId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw new Error("Không thể cập nhật Listening Test");
  }

  if (response.status === 204) return null;

  return await response.json();
};

// Xóa Listening Test
export const deleteListeningTest = async (testId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}`,
      {
        method: "DELETE"
      }
  );

  if (!response.ok) {
    throw new Error("Không thể xóa Listening Test");
  }

  return true;
};


// ================= LISTENING EXERCISE =================

// Lấy danh sách Listening Exercise thuộc Test
export const getListeningExercises = async (testId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises`
  );

  if (!response.ok) {
    throw new Error("Không thể lấy danh sách Listening Exercise");
  }

  const data = await response.json();
  return data;
};

// Lấy Listening Exercise theo ID
export const getListeningExercise = async (testId, exerciseId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises/${exerciseId}`
  );

  if (!response.ok) {
    throw new Error("Không tìm thấy Listening Exercise");
  }

  const data = await response.json();
  return data;
};

// Thêm Listening Exercise
export const createListeningExercise = async (testId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...payload,
          listeningTestId: Number(testId)
        })
      }
  );

  if (!response.ok) {
    throw new Error("Không thể tạo Listening Exercise");
  }

  const data = await response.json();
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
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw new Error("Không thể cập nhật Listening Exercise");
  }

  if (response.status === 204) return null;

  return await response.json();
};

// Xóa Listening Exercise
export const deleteListeningExercise = async (testId, exerciseId) => {
  const response = await fetch(
      `${BASE}/api/listening-tests/${testId}/listening-exercises/${exerciseId}`,
      {
        method: "DELETE"
      }
  );

  if (!response.ok) {
    throw new Error("Không thể xóa Listening Exercise");
  }

  return true;
};


// ================= LISTENING QUESTION =================

// Lấy danh sách Question thuộc Exercise
export const getListeningQuestions = async (exerciseId, signal) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions`,
      {
        signal: signal
      }
  );

  if (!response.ok) {
    throw new Error("Không thể lấy danh sách Listening Question");
  }

  const data = await response.json();
  return data;
};

// Lấy Listening Question theo ID
export const getListeningQuestion = async (exerciseId, questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions/${questionId}`
  );

  if (!response.ok) {
    throw new Error("Không tìm thấy Listening Question");
  }

  const data = await response.json();
  return data;
};

// Thêm Listening Question
export const createListeningQuestion = async (exerciseId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...payload,
          exerciseId: Number(exerciseId)
        })
      }
  );

  if (!response.ok) {
    throw new Error("Không thể tạo Listening Question");
  }

  const data = await response.json();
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
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...payload,
          id: Number(questionId),
          exerciseId: Number(exerciseId)
        })
      }
  );

  if (!response.ok) {
    throw new Error("Không thể cập nhật Listening Question");
  }

  if (response.status === 204) return null;

  return await response.json();
};

// Xóa Listening Question
export const deleteListeningQuestion = async (exerciseId, questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-exercises/${exerciseId}/listening-questions/${questionId}`,
      {
        method: "DELETE"
      }
  );

  if (!response.ok) {
    throw new Error("Không thể xóa Listening Question");
  }

  return true;
};


// ================= LISTENING QUESTION OPTION =================

// Lấy danh sách Question Option
export const getListeningOptions = async (questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options`
  );

  if (!response.ok) {
    throw new Error("Không thể lấy danh sách Listening Option");
  }

  const data = await response.json();
  return data;
};

// Lấy Question Option theo ID
export const getListeningOption = async (questionId, optionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options/${optionId}`
  );

  if (!response.ok) {
    throw new Error("Không tìm thấy Listening Option");
  }

  const data = await response.json();
  return data;
};

// Thêm Question Option
export const createListeningOption = async (questionId, payload) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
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
    throw new Error("Không thể tạo Listening Option");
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
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw new Error("Không thể cập nhật Listening Option");
  }

  if (response.status === 204) return null;

  return await response.json();
};

// Xóa Question Option
export const deleteListeningOption = async (questionId, optionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-question-options/${optionId}`,
      {
        method: "DELETE"
      }
  );

  if (!response.ok) {
    throw new Error("Không thể xóa Listening Option");
  }

  return true;
};


// ================= LISTENING FILL BLANK ANSWER =================

// Lấy danh sách Fill Blank Answer
export const getListeningFillBlankAnswers = async (questionId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-fill-blank`
  );

  if (!response.ok) {
    throw new Error("Không thể lấy danh sách Fill Blank Answer");
  }

  const data = await response.json();
  return data;
};

// Lấy Fill Blank Answer theo ID
export const getListeningFillBlankAnswer = async (questionId, answerId) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-fill-blank/${answerId}`
  );

  if (!response.ok) {
    throw new Error("Không tìm thấy Fill Blank Answer");
  }

  const data = await response.json();
  return data;
};

// Thêm Fill Blank Answer
export const createListeningFillBlankAnswer = async (payload) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${payload.questionId}/listening-fill-blank`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw new Error("Không thể tạo Fill Blank Answer");
  }

  const data = await response.json();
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
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
  );

  if (!response.ok) {
    throw new Error("Không thể cập nhật Fill Blank Answer");
  }

  if (response.status === 204) return null;

  return await response.json();
};

// Xóa Fill Blank Answer
export const deleteListeningFillBlankAnswer = async (
    questionId,
    answerId
) => {
  const response = await fetch(
      `${BASE}/api/listening-questions/${questionId}/listening-fill-blank/${answerId}`,
      {
        method: "DELETE"
      }
  );

  if (!response.ok) {
    throw new Error("Không thể xóa Fill Blank Answer");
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