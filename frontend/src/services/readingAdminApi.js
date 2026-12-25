
import { getAccessToken } from "./authApi";
import API_URL from "../constant/apiConfig";

// ================= READING TEST =================

// Lấy tất cả Reading Test
export const getReadingTests = async () => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-tests`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

    if (!response.ok) {
        throw new Error("Không thể lấy danh sách Reading Test");
    }

    const data = await response.json();
    return data;
};

// Lấy Reading Test theo ID
export const getReadingTest = async (testId) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-tests/${testId}`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

    if (!response.ok) {
        throw new Error("Không tìm thấy Reading Test");
    }

    const data = await response.json();
    return data;
};

// Thêm Reading Test
export const createReadingTest = async (payload) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-tests`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error("Không thể tạo Reading Test");
    }

    const data = await response.json();
    return data;
};

// Cập nhật Reading Test
export const updateReadingTest = async (testId, payload) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-tests/${testId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error("Không thể cập nhật Reading Test");
    }

    if (response.status === 204) return null;

    const data = await response.json();
    return data;
};

// Ẩn hoặc công khai Reading Test
export const setReadingTestStatus = async (testId, isActive) => {
    const response = await fetch(`${API_URL}/reading-tests/${testId}/status`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getAccessToken()}`
        },
        body: JSON.stringify({ isActive })
    });

    if (!response.ok) {
        throw new Error("Không thể đổi trạng thái đề Reading");
    }
};

// Xóa Reading Test
export const deleteReadingTest = async (testId) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-tests/${testId}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error("Không thể xóa Reading Test");
    }

    return true;
};


// ================= READING EXERCISE =================
export const getReadingExercises = async (testId) => {
    const token = getAccessToken();
    const response = await fetch(
        `${API_URL}/reading-tests/${testId}/reading-exercises`
        ,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

    if (!response.ok) {
        throw new Error("Không thể lấy danh sách Reading Exercise");
    }

    const data = await response.json();
    return data;
};
export const getReadingExercise = async (testId,exerciseId) => {
    const token = getAccessToken();
    const response = await fetch(
        `${API_URL}/reading-tests/${testId}/reading-exercises/${exerciseId}`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    if (!response.ok) {
        throw new Error("Không tìm thấy Reading Exercise");
    }

    const data = await response.json();
    return data;
};

// Thêm Reading Exercise
export const createReadingExercise = async (testId, payload) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-tests/${testId}/reading-exercises`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            ...payload,
            readingTestId: Number(testId)
        })
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || "Không thể tạo Passage.");
    }

    const data = await response.json();
    return data;
};
export const updateReadingExercise = async (testid,exerciseid, payload) => {
    const token = getAccessToken();
    const response = await fetch(
        `${API_URL}/reading-tests/${testid}/reading-exercises/${exerciseid}`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        }
    );

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || "Không thể cập nhật Passage.");
    }

    if (response.status === 204) return null;

    return await response.json();
};

// Xóa Reading Exercise
export const deleteReadingExercise = async (testId, exerciseId) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-tests/${testId}/reading-exercises/${exerciseId}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error("Không thể xóa Passage");
    }

    return true;
};

// ================= READING QUESTION =================

// Lấy danh sách Question thuộc Exercise
export const getReadingQuestions = async (exerciseId, signal) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-exercises/${exerciseId}/reading-questions`, {
        signal: signal,
        headers:{
            Authorization: `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error("Không thể lấy danh sách Reading Question");
    }

    const data = await response.json();
    return data;
};

// Máy chủ trả lý do từ chối dạng chữ, ví dụ khi đề đã đủ 40 câu.
const questionError = async (response, fallback) => {
    const detail = response.status === 400 ? await response.text() : "";
    return new Error(detail && !/^\s*[{<]/.test(detail) ? detail : fallback);
};

// Thêm Reading Question
export const createReadingQuestion = async (exerciseId, payload) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-exercises/${exerciseId}/reading-questions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            ...payload,
            exerciseId: Number(exerciseId)
        })
    });

    if (!response.ok) {
        throw await questionError(response, "Không thể tạo câu hỏi Reading");
    }

    const data = await response.json();
    return data;
};


// ================= QUESTION OPTION =================


export const updateReadingQuestion = async (exerciseId,optionid, payload) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-exercises/${exerciseId}/reading-questions/${optionid}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    })
    if (!response.ok) {
        throw await questionError(response, "Không thể cập nhật câu hỏi Reading");
    }
}
export const deleteReadingQuestion = async (exerciseId,questionid) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-exercises/${exerciseId}/reading-questions/${questionid}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error("Không thể xóa câu hỏi Reading");
    }

    return true;
};


// ================= FILL BLANK ANSWER =================

// Thêm Fill Blank Answer
export const createFillBlankAnswer = async (payload) => {
    const token = getAccessToken();
    const response = await fetch(`${API_URL}/reading-questions/${payload.questionId}/reading-fill-blank`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error("Không thể tạo Fill Blank Answer");
    }

    const data = await response.json();
    return data;
};
