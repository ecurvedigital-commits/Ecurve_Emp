import api from "../Interceptor/axios";

export const getFollowUps = async (date) => {
  const response = await api.get("/client-followups", { params: date ? { date } : undefined });
  return response.data;
};

export const getFollowUpClients = async () => {
  const response = await api.get("/client-followups/clients");
  return response.data;
};

export const addFollowUp = async (payload) => {
  const response = await api.post("/client-followups", payload);
  return response.data;
};

export const updateFollowUp = async (id, payload) => {
  const response = await api.patch(`/client-followups/${encodeURIComponent(id)}`, payload);
  return response.data;
};

export const deleteFollowUp = async (id) => {
  const response = await api.delete(`/client-followups/${encodeURIComponent(id)}`);
  return response.data;
};
