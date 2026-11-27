import api from "../Interceptor/axios";

export const loginTrainer = async ({ email, password }) => {
  const formData = new FormData();
  formData.append("email", email);
  formData.append("password", password);

  const response = await api.post("/trainer/login", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const getTrainerTaskSubmissions = async () => {
  const response = await api.get("/trainer/task-submissions");
  return response.data;
};

export const getTrainerLeadGeneratorLeads = async ({ status } = {}) => {
  const response = await api.get("/trainer/lead-generators/leads", {
    params: status ? { status } : undefined,
  });
  return response.data;
};

export const reviewTrainerTaskSubmission = async ({
  submissionId,
  status,
  comment,
}) => {
  const response = await api.patch(
    `/trainer/task-submissions/${submissionId}/review`,
    {
      status,
      ...(comment?.trim() ? { comment: comment.trim() } : {}),
    },
  );
  return response.data;
};

export const deleteTrainerCreatorTask = async (taskId) => {
  const response = await api.delete(`/trainer/creator-tasks/${taskId}`);
  return response.data;
};
