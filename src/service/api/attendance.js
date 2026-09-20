import api from "../Interceptor/axios";

export const punchInEmployee = async (data = {}) => {
  const response = await api.post("/attendance/punch-in", data);
  return response.data;
};

export const punchOutEmployee = async (data = {}) => {
  const response = await api.post("/attendance/punch-out", data);
  return response.data;
};

export const getTodayAttendance = async () => {
  const response = await api.get("/attendance/today");
  return response.data;
};
