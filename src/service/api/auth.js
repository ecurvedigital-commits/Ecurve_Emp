import api from "../Interceptor/axios";

export const loginEmployee = async ({ email, password }) => {
  const formData = new FormData();
  formData.append("email", email);
  formData.append("password", password);

  const response = await api.post("/employee/login", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const logoutEmployee = async () => {
  const response = await api.post("/employee/logout");
  return response.data;
};

export const getEmployeeProfile = async () => {
  const response = await api.get('/employee/profile');
  return response.data;
};

