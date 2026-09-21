import api from "../Interceptor/axios";

export const getMySalary = async () => {
  const response = await api.get("/employee/salary");
  return response.data;
};
