import api from "../Interceptor/axios";

export const loginMeetingCoordinator = async ({ email, password }) => {
  const response = await api.post("/meeting-coordinator/login", {
    email,
    password,
  });
  return response.data;
};

export const getMeetingCoordinatorDashboard = async (month) => {
  const response = await api.get("/meeting-coordinator/dashboard", {
    params: month ? { month } : undefined,
  });
  return response.data;
};

export const getMeetingCoordinatorTaskSummary = async (month) => {
  const response = await api.get("/meeting-coordinator/tasks/summary", {
    params: month ? { month } : undefined,
  });
  return response.data;
};

export const submitMeetingCoordinatorTask = async ({
  taskDate,
  title,
  description,
  screenshot,
}) => {
  const formData = new FormData();
  formData.append("taskDate", taskDate);
  formData.append("title", title);
  formData.append("description", description);
  formData.append("screenshot", screenshot);

  const response = await api.post("/meeting-coordinator/tasks", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
