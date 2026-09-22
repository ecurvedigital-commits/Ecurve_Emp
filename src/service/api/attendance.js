import api from "../Interceptor/axios";

// Interceptor override karne ke liye custom config
export const punchInEmployee = async (formData) => {
  const response = await api.post("/attendance/punch-in", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    // Ye line ensure karegi ki axios boundary ko delete na kare
    transformRequest: (data) => data,
  });
  return response.data;
};

export const punchOutEmployee = async (formData) => {
  const response = await api.post("/attendance/punch-out", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    transformRequest: (data) => data,
  });
  return response.data;
};

export const getTodayAttendance = async () => {
  const response = await api.get("/attendance/today");
  return response.data;
};
