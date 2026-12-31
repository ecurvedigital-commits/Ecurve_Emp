import api from "../Interceptor/axios";

export const deleteAdminTaskSubmission = async (submissionId) => {
  const response = await api.delete(
    `/admin/task-submissions/${submissionId}`,
  );
  return response.data;
};
