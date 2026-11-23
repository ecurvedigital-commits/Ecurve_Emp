import api from "../Interceptor/axios";

export const loginContentCreator = async ({ email, password }) => {
  const response = await api.post("/content-creators/login", {
    email,
    password,
  });
  return response.data;
};

export const getContentCreatorDashboard = async (month) => {
  const response = await api.get("/content-creators/dashboard", {
    params: month ? { month } : undefined,
  });
  return response.data;
};

export const submitContentCreatorVideo = async ({ taskId, videoUrl }) => {
  const response = await api.post("/content-creators/videos", {
    taskId,
    videoUrl,
  });
  return response.data;
};
