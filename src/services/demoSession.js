// A demo admin session lets visitors try the admin console against a private
// copy of the sample data. It lives in sessionStorage and holds no secrets.
const KEY = "vista-square:demo-admin";

export const isDemoSession = () => {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export const setDemoSession = (active) => {
  try {
    if (active) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: the session simply won't persist */
  }
};
