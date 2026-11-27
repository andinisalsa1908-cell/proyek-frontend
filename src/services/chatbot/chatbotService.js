import API from "../api";

export const getChatbotMessages = () => API.get("/user/chatbot/messages");

export const sendChatbotMessage = (message) =>
  API.post("/user/chatbot/messages", { message });

export const clearChatbotMessages = () => API.delete("/user/chatbot/messages");
