import api from "../Interceptor/axios";

export const loginLeadGenerator = async ({ email, password }) => {
  const response = await api.post("/lead-generator/login", {
    email,
    password,
  });
  return response.data;
};

export const getLeadGeneratorDashboard = async (month) => {
  const response = await api.get("/lead-generator/dashboard", {
    params: month ? { month } : undefined,
  });
  return response.data;
};

export const getLeadGeneratorLeads = async ({ month, status } = {}) => {
  const response = await api.get("/lead-generator/leads", {
    params: {
      ...(month ? { month } : {}),
      ...(status && status !== "all" ? { status } : {}),
    },
  });
  return response.data;
};

export const getLeadGeneratorSalary = async () => {
  const response = await api.get("/lead-generator/salary");
  return response.data;
};

export const submitLeadGeneratorLead = async ({
  taskDate,
  title,
  description,
  screenshot,
}) => {
  const formData = new FormData();
  formData.append("taskDate", taskDate);
  formData.append("title", title);
  formData.append("description", description);
  formData.append("screenshot", screenshot);

  const response = await api.post("/lead-generator/leads", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
