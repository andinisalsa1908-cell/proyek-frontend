import API from "../api";

export const getRecommendations = ({ refresh = false, gunungId, basecampId } = {}) =>
  API.get("/user/recommendations", {
    params: {
      ...(refresh ? { refresh: 1 } : {}),
      ...(gunungId ? { gunung_id: gunungId } : {}),
      ...(basecampId ? { basecamp_id: basecampId } : {}),
    },
  });

export const logRecommendationEvent = (payload) =>
  API.post("/user/recommendations/events", payload);
