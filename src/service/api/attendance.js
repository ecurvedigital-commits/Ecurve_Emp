import api from "../Interceptor/axios";

export const punchInEmployee = async (data) => {
  // Yahan explicitly headers mein multipart/form-data add kiya hai
  const response = await api.post("/attendance/punch-in", data, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const punchOutEmployee = async (data) => {
  // Punch-out ke liye bhi same header add kiya hai
  const response = await api.post("/attendance/punch-out", data, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const getTodayAttendance = async () => {
  const response = await api.get("/attendance/today");
  return response.data;
};
