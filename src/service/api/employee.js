import api from "../Interceptor/axios";

export const getEmployeeAssignedProjects = async () => {
  const response = await api.get("/employee/client-projects");
  return response.data;
};

export const getEmployeeProjectTasks = async (assignmentId) => {
  const response = await api.get(
    `/employee/client-project-assignments/${encodeURIComponent(assignmentId)}/tasks`,
  );
  return response.data;
};

export const submitEmployeeProjectTask = async (
  assignmentId,
  { title, description, screenshots },
) => {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("description", description);
  (screenshots || []).forEach((file) => formData.append("screenshot", file));

  const response = await api.post(
    `/employee/client-project-assignments/${encodeURIComponent(assignmentId)}/tasks`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" }, timeout: 120000 },
  );
  return response.data;
};

export const getEmployeeProjectUploadProductivity = async () => {
  const response = await api.get("/employee/project-upload-productivity");
  return response.data;
};

export const getEmployeeNotifications = async () => {
  const response = await api.get("/employee/notifications");
  return response.data;
};

export const getEmployeeExpenses = async ({ month, year } = {}) => {
  const response = await api.get("/employee/expenses", {
    params: month && year ? { month, year } : undefined,
  });
  return response.data;
};

export const submitEmployeeExpense = async ({
  title,
  amount,
  expenseDate,
}) => {
  const response = await api.post("/employee/expenses", {
    title,
    amount,
    expenseDate,
  });
  return response.data;
};

export const markEmployeeNotificationRead = async (notificationId) => {
  const response = await api.patch(
    `/employee/notifications/${notificationId}/read`,
  );
  return response.data;
};
