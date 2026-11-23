import api from "../Interceptor/axios";

export const applyEmployeeLeave = async ({
  leaveType,
  startDate,
  endDate,
  reason,
}) => {
  const response = await api.post("/employee/leaves/apply", {
    leaveType,
    startDate,
    endDate,
    reason,
  });
  return response.data;
};

export const getEmployeeLeaves = async () => {
  const response = await api.get("/employee/leaves");
  return response.data;
};
