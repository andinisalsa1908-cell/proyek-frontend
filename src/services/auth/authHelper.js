export const normalizeRole = (role) => {
  const raw =
    typeof role === "string"
      ? role
      : role && typeof role === "object"
      ? role.name
      : "";

  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");
};

export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

export const getUserRole = (user) => {
  if (!user) return "";

  if (user.role) {
    return normalizeRole(user.role);
  }

  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return normalizeRole(user.roles[0]);
  }

  return "";
};

export const getRole = () => {
  return getUserRole(getUser());
};

export const isLoggedIn = () => {
  return !!localStorage.getItem("token");
};

export const ADMIN_ROLE_ROUTES = {
  super_admin: "/super-admin",
  admin_basecamp: "/admin-basecamp",
  admin_gunung: "/admin-gunung",
};

export const isAdminRole = (role) => {
  return !!ADMIN_ROLE_ROUTES[normalizeRole(role)];
};

export const getAdminDashboardPath = (role) => {
  return ADMIN_ROLE_ROUTES[normalizeRole(role)] || "";
};
