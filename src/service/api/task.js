import api from "../Interceptor/axios";

export const uploadDailyTask = async ({
  projectName,
  title,
  description,
  image,
  category = "Other",
  priority = "Medium",
  dueDate,
}) => {
  const formData = new FormData();

  formData.append("projectName", projectName);
  formData.append("title", title);
  formData.append("description", description);
  formData.append("category", category);
  formData.append("priority", priority);

  if (dueDate) {
    formData.append("dueDate", dueDate);
  }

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

export const getDailyTasks = async (date) => {
  const params = date ? { date } : {};
  const response = await api.get("/employee/tasks", { params });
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
