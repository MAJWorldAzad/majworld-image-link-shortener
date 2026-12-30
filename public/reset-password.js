
let supabaseClient;
let currentLanguage = localStorage.getItem("majworld_language") || "bn";

const form = document.getElementById("resetForm");
const passwordInput = document.getElementById("newPassword");
const confirmInput = document.getElementById("confirmPassword");
const notice = document.getElementById("notice");
const saveButton = document.getElementById("saveButton");

const translations = {
  bn: {
    heading: "নতুন Password সেট করুন",
    subtitle: "আপনার নতুন Password লিখুন।",
    passwordLabel: "নতুন Password",
    confirmLabel: "নতুন Password আবার লিখুন",
    show: "দেখুন",
    hide: "লুকান",
    save: "Password পরিবর্তন করুন",
    saving: "সংরক্ষণ হচ্ছে...",
    login: "Login পেজে ফিরে যান",
    home: "Home Page",
    mismatch: "দুটি Password একই নয়।",
    short: "Password কমপক্ষে ৮ অক্ষরের হতে হবে।",
    success: "Password সফলভাবে পরিবর্তন হয়েছে। এখন Login করুন।",
    invalid: "Reset Link সঠিক নয় অথবা মেয়াদ শেষ হয়েছে। নতুন Reset Link নিন।",
    error: "Password পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।",
    loading: "যাচাই করা হচ্ছে..."
  },
  en: {
    heading: "Set a New Password",
    subtitle: "Enter your new password.",
    passwordLabel: "New Password",
    confirmLabel: "Confirm New Password",
    show: "Show",
    hide: "Hide",
    save: "Change Password",
    saving: "Saving...",
    login: "Back to Login",
    home: "Home Page",
    mismatch: "The passwords do not match.",
    short: "Password must be at least 8 characters.",
    success: "Password changed successfully. Please login.",
    invalid: "Reset link is invalid or expired. Request a new reset link.",
    error: "Could not change password. Please try again.",
    loading: "Verifying..."
  }
};

function t(key) {
  return translations[currentLanguage][key];
}

function showMessage(message, isError = false) {
  notice.textContent = message;
  notice.style.color = isError ? "#dc2626" : "#15803d";
}

function setLanguage(language) {
  currentLanguage = language;
  localStorage.setItem("majworld_language", language);
  document.documentElement.lang = language;

  document.getElementById("heading").textContent = t("heading");
  document.getElementById("subtitle").textContent = t("subtitle");
  document.getElementById("passwordLabel").textContent = t("passwordLabel");
  document.getElementById("confirmLabel").textContent = t("confirmLabel");
  document.getElementById("saveButton").textContent = t("save");
  document.getElementById("loginLink").textContent = t("login");
  document.getElementById("homeLink").textContent = t("home");

  document.getElementById("togglePassword").textContent =
    passwordInput.type === "password" ? t("show") : t("hide");
}

document.getElementById("togglePassword").addEventListener("click", () => {
  passwordInput.type =
    passwordInput.type === "password" ? "text" : "password";

  document.getElementById("togglePassword").textContent =
    passwordInput.type === "password" ? t("show") : t("hide");
});

async function initializeSupabase() {
  saveButton.disabled = true;
  showMessage(t("loading"));

  try {
    const response = await fetch("/api/config");
    const config = await response.json();

    if (!response.ok || !config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error("Supabase configuration missing");
    }

    supabaseClient = window.supabase.createClient(
      config.supabaseUrl,
      config.supabaseAnonKey
    );

    // Supabase recovery link may contain a code or recovery tokens.
    const url = new URL(window.location.href);
    const code = url.searchParams.get("code");
    const hashParams = new URLSearchParams(
      url.hash.startsWith("#") ? url.hash.slice(1) : url.hash
    );

    const tokenHash = url.searchParams.get("token_hash");
    const type = url.searchParams.get("type") || hashParams.get("type");

    let session = null;

    if (code) {
      const { data, error } =
        await supabaseClient.auth.exchangeCodeForSession(code);

      if (error) throw error;
      session = data.session;
    } else if (tokenHash && type === "recovery") {
      const { data, error } =
        await supabaseClient.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery"
        });

      if (error) throw error;
      session = data.session;
    } else {
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");

      if (accessToken && refreshToken) {
        const { data, error } =
          await supabaseClient.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });

        if (error) throw error;
        session = data.session;
      }
    }

    if (!session) {
      const { data, error } = await supabaseClient.auth.getSession();

      if (error) throw error;
      session = data.session;
    }

    if (!session) {
      throw new Error("Invalid recovery session");
    }

    // Remove recovery tokens from browser address bar.
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );

    saveButton.disabled = false;
    notice.textContent = "";

  } catch (error) {
    console.error("Reset initialization error:", error);
    showMessage(t("invalid"), true);
    saveButton.disabled = true;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    showMessage(t("invalid"), true);
    return;
  }

  const password = passwordInput.value;
  const confirmPassword = confirmInput.value;

  if (password.length < 8) {
    showMessage(t("short"), true);
    return;
  }

  if (password !== confirmPassword) {
    showMessage(t("mismatch"), true);
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = t("saving");

  try {
    const { data, error } = await supabaseClient.auth.updateUser({
      password
    });

    if (error) throw error;

    showMessage(t("success"));

    await supabaseClient.auth.signOut();

    form.reset();

    setTimeout(() => {
      window.location.href = "/user-login";
    }, 2500);

  } catch (error) {
    console.error("Password update error:", error);
    showMessage(error.message || t("error"), true);

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = t("save");
  }
});

setLanguage(currentLanguage);
initializeSupabase();
