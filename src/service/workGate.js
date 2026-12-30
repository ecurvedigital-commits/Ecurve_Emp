// Lets the API interceptor open the "add today's task" form when the server
// refuses a punch-out, then retry it once the task is saved.
let openForm = null;

export const registerWorkForm = (handler) => {
  openForm = handler;
  return () => {
    if (openForm === handler) openForm = null;
  };
};

export const retryAfterWorkForm = async (api, error) => {
  const { response, config } = error;
  if (
    response?.status !== 409 ||
    response.data?.code !== "TASK_REQUIRED" ||
    !openForm
  ) {
    return Promise.reject(error);
  }
  // Asked again until enough work is saved or the employee cancels.
  if (!(await openForm(response.data))) return Promise.reject(error);
  return api(config);
};
