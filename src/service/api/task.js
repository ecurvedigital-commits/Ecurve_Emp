import api from "../Interceptor/axios";

export const submitAssignedTaskUpdate = async ({
  taskId,
  description,
  image,
}) => {
  const formData = new FormData();

  formData.append("taskId", taskId);
  formData.append("description", description);

  if (image) {
    formData.append("image", image);
  }

  const response = await api.post("/employee/tasks/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const getAssignedTasks = async () => {
  const response = await api.get("/employee/tasks");
  return response.data;
};

export const getEmployeeTaskSubmissions = async (date) => {
  const response = await api.get("/employee/task-submissions", {
    params: date ? { date } : {},
  });
  return response.data;
};

export const updateTaskStatus = async (taskId, status) => {
  const response = await api.patch(`/employee/tasks/${taskId}/status`, {
    status,
  });
  return response.data;
};

export const deleteTask = async (taskId) => {
  const response = await api.delete(`/employee/tasks/${taskId}`);
  return response.data;
};
