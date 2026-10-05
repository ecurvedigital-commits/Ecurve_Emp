import api from "../Interceptor/axios";

export const getActiveClients = async () => {
  const response = await api.get("/active-clients/all");
  return response.data;
};

export const assignActiveClientProject = async (data) => {
  const response = await api.post("/active-clients/assign", data);
  return response.data;
};

export const deleteActiveClientProject = async (id) => {
  const response = await api.delete(`/active-clients/${id}`);
  return response.data;
};

export const getEmployeeAssignedProjects = async () => {
  const response = await api.get("/active-clients/my-projects");
  return response.data;
};

export const submitDailyResponsibility = async (formData) => {
  const response = await api.post("/active-clients/submit-daily", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
