import axios from "axios";
import { URL } from "../../../context/url";

export const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

export const errorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.response?.data?.msg || fallback;

const sendFile = async (route, file, settings) => {
  const formData = new FormData();
  formData.append("file", file);
  if (settings) formData.append("settings", JSON.stringify(settings));
  const { data } = await axios.post(`${URL}/stock-import/${route}`, formData, {
    headers: { ...authHeaders(), "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const inspectFile = (file, settings) => sendFile("inspect", file, settings);
export const previewFile = (file, settings) => sendFile("preview", file, settings);
export const applyFile = (file, settings) => sendFile("apply", file, settings);

export const saveProfile = (settings, headers) =>
  axios.put(`${URL}/stock-import/profiles`, { settings, headers }, { headers: authHeaders() });

// A choice whose value is null is forgotten.
export const saveChoices = (choices) =>
  axios.put(`${URL}/stock-import/choices`, { choices }, { headers: authHeaders() });
