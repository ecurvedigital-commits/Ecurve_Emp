import api from "../Interceptor/axios";

export const getClientPromises = async () => {
  const response = await api.get("/client-promises");
  return response.data;
};

export const getPromiseAssignees = async () => {
  const response = await api.get("/client-promises/assignees");
  return response.data;
};

export const assignClientPromise = async (clientId, promiseId, assigneeId) => {
  const response = await api.patch(
    `/client-promises/${encodeURIComponent(clientId)}/${encodeURIComponent(promiseId)}/assign`,
    { assigneeId },
  );
  return response.data;
};

export const updatePromiseTarget = async (clientId, promiseId, target) => {
  const response = await api.patch(
    `/client-promises/${encodeURIComponent(clientId)}/${encodeURIComponent(promiseId)}/target`,
    { target },
  );
  return response.data;
};

export const completeClientPromise = async (clientId, promiseId, payload = {}) => {
  const url = `/client-promises/${encodeURIComponent(clientId)}/${encodeURIComponent(promiseId)}/complete`;
  if (!payload.screenshot) {
    const response = await api.patch(url, payload);
    return response.data;
  }
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== "") form.append(key, value);
  });
  const response = await api.patch(url, form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
  return response.data;
};

export const getMyNotifications = async () => {
  const response = await api.get("/client-promises/notifications");
  return response.data;
};

export const markMyNotificationRead = async (notificationId) => {
  const response = await api.patch(
    `/client-promises/notifications/${encodeURIComponent(notificationId)}/read`,
  );
  return response.data;
};

export const getPromiseClients = async () => {
  const response = await api.get("/client-promises/clients");
  return response.data;
};

export const createClientPromise = async (clientId, payload) => {
  const response = await api.post(
    `/client-promises/clients/${encodeURIComponent(clientId)}`,
    payload,
  );
  return response.data;
};
