import api from "../Interceptor/axios";

export const getAdminLeadGenerators = async () => {
  const response = await api.get("/admin/lead-generators");
  return response.data;
};

export const updateAdminLeadGeneratorRate = async (
  leadGeneratorId,
  perLeadRate,
) => {
  const response = await api.put(
    `/admin/lead-generators/${leadGeneratorId}/rate`,
    { perLeadRate },
  );
  return response.data;
};

export const deleteAdminTaskSubmission = async (submissionId) => {
  const response = await api.delete(
    `/admin/task-submissions/${submissionId}`,
  );
  return response.data;
};
