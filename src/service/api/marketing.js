import api from "../Interceptor/axios";

export const loginMarketingEmployee = async ({ email, password }) => {
  const response = await api.post("/marketing/login", { email, password });
  return response.data;
};

export const getMarketingDashboard = async (date) => {
  const response = await api.get("/marketing/dashboard", {
    params: date ? { date } : undefined,
  });
  return response.data;
};

export const getMarketingAttendanceToday = async () => {
  const response = await api.get("/marketing/attendance/today");
  return response.data;
};

export const getMarketingSalary = async () => {
  const response = await api.get("/marketing/salary");
  return response.data;
};

export const getMarketingAttendance = async ({
  view,
  month,
  year,
  date,
}) => {
  const response = await api.get("/marketing/attendance", {
    params: { view, month, year, ...(date ? { date } : {}) },
  });
  return response.data;
};

export const submitMarketingActivity = async ({
  targetId,
  workDate,
  channel,
  activityCount,
  description,
  attachment,
}) => {
  const formData = new FormData();
  formData.append("targetId", targetId);
  formData.append("workDate", workDate);
  formData.append("channel", channel);
  formData.append("activityCount", String(activityCount));
  formData.append("description", description);
  if (attachment) formData.append("attachment", attachment);

  const response = await api.post("/marketing/submissions", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
