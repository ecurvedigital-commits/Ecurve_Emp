import api from "../Interceptor/axios";

export const loginMeetingCoordinator = async ({ email, password }) => {
  const response = await api.post("/meeting-coordinator/login", {
    email,
    password,
  });
  return response.data;
};

export const getMeetingCoordinatorDashboard = async (month) => {
  const response = await api.get("/meeting-coordinator/dashboard", {
    params: month ? { month } : undefined,
  });
  return response.data;
};

export const getMeetingCoordinatorApprovedLeads = async ({
  month,
  status,
  meetingStatus,
} = {}) => {
  const response = await api.get("/meeting-coordinator/approved-leads", {
    params: {
      ...(month ? { month } : {}),
      ...(status && status !== "all" ? { status } : {}),
      ...(meetingStatus ? { meetingStatus } : {}),
    },
  });
  return response.data;
};

export const getMeetingCoordinatorLeadGeneratorSubmissions = async ({
  month,
  status,
} = {}) => {
  const response = await api.get(
    "/meeting-coordinator/lead-generator-submissions",
    {
      params: {
        ...(month ? { month } : {}),
        ...(status && status !== "all" ? { status } : {}),
      },
    },
  );
  return response.data;
};

export const updateMeetingCoordinatorLeadStatus = async ({
  leadId,
  meetingStatus,
  screenshot,
}) => {
  const formData = new FormData();
  formData.append("meetingStatus", meetingStatus);
  if (screenshot) formData.append("screenshot", screenshot);

  const response = await api.patch(
    `/meeting-coordinator/approved-leads/${encodeURIComponent(leadId)}/meeting-status`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );
  return response.data;
};

export const replaceMeetingCoordinatorLeadScreenshot = async ({
  leadId,
  screenshot,
}) => {
  const formData = new FormData();
  formData.append("screenshot", screenshot);

  const response = await api.put(
    `/meeting-coordinator/approved-leads/${encodeURIComponent(leadId)}/meeting-screenshot`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );
  return response.data;
};

export const removeMeetingCoordinatorLeadScreenshot = async (leadId) => {
  const response = await api.delete(
    `/meeting-coordinator/approved-leads/${encodeURIComponent(leadId)}/meeting-screenshot`,
  );
  return response.data;
};

export const getMeetingCoordinatorTasks = async ({ month, status } = {}) => {
  const response = await api.get("/meeting-coordinator/tasks", {
    params: {
      ...(month ? { month } : {}),
      ...(status && status !== "all" ? { status } : {}),
    },
  });
  return response.data;
};

export const getMeetingCoordinatorTaskSummary = async (month) => {
  const response = await api.get("/meeting-coordinator/tasks/summary", {
    params: month ? { month } : undefined,
  });
  return response.data;
};

export const submitMeetingCoordinatorTask = async ({
  taskType,
  count,
  description,
  screenshots = [],
}) => {
  const formData = new FormData();
  formData.append("taskType", taskType);
  if (count !== undefined && count !== "") formData.append("count", count);
  if (description) formData.append("description", description);
  screenshots.forEach((file) => formData.append("screenshots", file));

  const response = await api.post("/meeting-coordinator/tasks", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const getMeetingCoordinatorAttendanceToday = async () => {
  const response = await api.get("/meeting-coordinator/attendance/today");
  return response.data;
};

export const getMeetingCoordinatorAttendance = async (params) => {
  const response = await api.get("/meeting-coordinator/attendance", { params });
  return response.data;
};

export const getMeetingCoordinatorSalary = async () => {
  const response = await api.get("/meeting-coordinator/salary");
  return response.data;
};
