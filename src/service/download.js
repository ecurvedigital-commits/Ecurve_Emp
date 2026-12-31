import api from "./Interceptor/axios";

// Saves a PDF the API sends back. Pass a body to POST for it.
export const downloadPdf = async (url, filename, body) => {
  try {
    const { data } = await api.request({
      url,
      method: body ? "post" : "get",
      data: body,
      responseType: "blob",
      timeout: 60000,
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (error) {
    // The error body arrives as a Blob too.
    const message = await error.response?.data
      ?.text?.()
      .then((value) => JSON.parse(value).message)
      .catch(() => "");
    throw new Error(message || "Could not download the PDF.", { cause: error });
  }
};
