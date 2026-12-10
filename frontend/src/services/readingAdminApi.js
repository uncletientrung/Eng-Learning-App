
// ================= READING TEST =================

// Lấy tất cả Reading Test
export const getReadingTests = async () => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch("http://localhost:5167/api/reading-tests",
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
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-tests/${testId}`,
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
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch("http://localhost:5167/api/reading-tests", {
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
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-tests/${testId}`, {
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

// Xóa Reading Test
export const deleteReadingTest = async (testId) => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-tests/${testId}`, {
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
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(
        `http://localhost:5167/api/reading-tests/${testId}/reading-exercises`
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
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(
        `http://localhost:5167/api/reading-tests/${testId}/reading-exercises/${exerciseId}`,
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
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-tests/${testId}/reading-exercises`, {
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
        throw new Error("Không thể tạo Reading Exercise");
    }

    const data = await response.json();
    return data;
};
export const updateReadingExercise = async (testid,exerciseid, payload) => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(
        `http://localhost:5167/api/reading-tests/${testid}/reading-exercises/${exerciseid}`,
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
        throw new Error("Không thể cập nhật Reading Exercise");
    }

    if (response.status === 204) return null;

    return await response.json();
};

// ================= READING QUESTION =================

// Lấy danh sách Question thuộc Exercise
export const getReadingQuestions = async (exerciseId, signal) => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-exercises/${exerciseId}/reading-questions`, {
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

// Thêm Reading Question
export const createReadingQuestion = async (exerciseId, payload) => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-exercises/${exerciseId}/reading-questions`, {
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
        throw new Error("Không thể tạo Reading Question");
    }

    const data = await response.json();
    return data;
};


// ================= QUESTION OPTION =================

// Thêm Question Option
export const createReadingOption = async (payload) => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-questions/${payload.questionId}/reading-question-options`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error("Không thể tạo Question Option");
    }

    const data = await response.json();
    return data;
};
export const updateReadingQuestion = async (optionid, payload) => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-questions/${optionid}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    })
    if (!response.ok) {
        throw new Error("Không thể sửa Question Option")
    }
}

// ================= FILL BLANK ANSWER =================

// Thêm Fill Blank Answer
export const createFillBlankAnswer = async (payload) => {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`http://localhost:5167/api/reading-questions/${payload.questionId}/reading-fill-blank`, {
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
