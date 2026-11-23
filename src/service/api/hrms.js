import api from "../Interceptor/axios";

export const getMonthlyHRMSReport = async ({ month, year }) => {
  const response = await api.get("/hrms/monthly-report", {
    params: { month, year },
  });
  return response.data;
};

export const getYearlyHRMSReport = async (year) => {
  const response = await api.get("/hrms/yearly-report", {
    params: { year },
  });
  return response.data;
};
