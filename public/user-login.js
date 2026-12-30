
let supabaseClient;

const form = document.getElementById("loginForm");
const notice = document.getElementById("notice");
const button = document.getElementById("loginButton");
const passwordInput = document.getElementById("password");

let currentLanguage = localStorage.getItem("majworld_language") || "bn";

const translations = {
  bn: {
    heading: "আপনার অ্যাকাউন্টে Login করুন",
    subtitle: "Username অথবা Email ও Password দিয়ে প্রবেশ করুন।",
    identifierLabel: "Username অথবা Email",
    identifierPlaceholder: "Username অথবা Gmail লিখুন",
    passwordLabel: "Password",
    passwordPlaceholder: "আপনার Password",
    show: "দেখুন",
    hide: "লুকান",
    forgot: "Password ভুলে গেছেন?",
    login: "Login",
    logging: "Login হচ্ছে...",
    noAccount: "অ্যাকাউন্ট নেই?",
    register: "নতুন Registration করুন",
    home: "Home Page",
    starting: "সিস্টেম চালু হচ্ছে, একটু অপেক্ষা করুন।",
    missing: "Username/Email এবং Password দিন।",
    success: "Login সফল হয়েছে।",
    resetAsk: "আপনার Username অথবা Gmail Address লিখুন:",
    resetSending: "Reset Link পাঠানো হচ্ছে...",
    resetSuccess: "অ্যাকাউন্ট থাকলে Password Reset Link আপনার Gmail-এ পাঠানো হয়েছে।",
    resetCancel: "অনুরোধ বাতিল করা হয়েছে।",
    genericError: "Login তথ্য সঠিক নয়।",
    systemError: "সিস্টেমে সমস্যা হয়েছে। আবার চেষ্টা করুন।"
  },
  en: {
    heading: "Login to Your Account",
    subtitle: "Login using your Username or Email and Password.",
    identifierLabel: "Username or Email",
    identifierPlaceholder: "Enter Username or Gmail",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your Password",
    show: "Show",
    hide: "Hide",
    forgot: "Forgot Password?",
    login: "Login",
    logging: "Logging in...",
    noAccount: "Don't have an account?",
    register: "Create New Account",
    home: "Home Page",
    starting: "System is starting. Please wait.",
    missing: "Enter Username/Email and Password.",
    success: "Login successful.",
    resetAsk: "Enter your Username or Gmail Address:",
    resetSending: "Sending reset link...",
    resetSuccess: "If the account exists, a Password Reset Link has been sent to your Gmail.",
    resetCancel: "Request cancelled.",
    genericError: "Incorrect login details.",
    systemError: "Something went wrong. Please try again."
  }
};

function t(key) {
  return translations[currentLanguage][key];
}

function setLanguage(language) {
  currentLanguage = language;
  localStorage.setItem("majworld_language", language);
  document.documentElement.lang = language;

  document.getElementById("heading").textContent = t("heading");
  document.getElementById("subtitle").textContent = t("subtitle");
  document.getElementById("identifierLabel").textContent = t("identifierLabel");
  document.getElementById("identifier").placeholder = t("identifierPlaceholder");
  document.getElementById("passwordLabel").textContent = t("passwordLabel");
  document.getElementById("password").placeholder = t("passwordPlaceholder");
  document.getElementById("togglePassword").textContent =
    passwordInput.type === "password" ? t("show") : t("hide");
  document.getElementById("forgotPassword").textContent = t("forgot");
  document.getElementById("noAccount").textContent = t("noAccount");
  document.getElementById("registerLink").textContent = t("register");
  document.getElementById("homeLink").textContent = t("home");

  if (!button.disabled) button.textContent = t("login");
}

function showMessage(message, isError = false) {
  notice.textContent = message;
  notice.style.color = isError ? "#dc2626" : "#15803d";
}

document.getElementById("togglePassword").addEventListener("click", () => {
  passwordInput.type =
    passwordInput.type === "password" ? "text" : "password";

  document.getElementById("togglePassword").textContent =
    passwordInput.type === "password" ? t("show") : t("hide");
});

async function initializeSupabase() {
  try {
    const response = await fetch("/api/config");
    const config = await response.json();

    if (!response.ok || !config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error("Supabase configuration পাওয়া যায়নি।");
    }

    supabaseClient = window.supabase.createClient(
      config.supabaseUrl,
      config.supabaseAnonKey
    );

    const { data } = await supabaseClient.auth.getSession();

    if (data.session) {
      const { data: userData } = await supabaseClient.auth.getUser();

      if (userData.user?.email_confirmed_at) {
        window.location.href = "/dashboard";
        return;
      }

      await supabaseClient.auth.signOut();
    }
  } catch (error) {
    showMessage(error.message || t("systemError"), true);
    button.disabled = true;
  }
}

// USER LOGIN
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    showMessage(t("starting"), true);
    return;
  }

  const identifier = document.getElementById("identifier").value.trim();
  const password = passwordInput.value;

  if (!identifier || !password) {
    showMessage(t("missing"), true);
    return;
  }

  button.disabled = true;
  button.textContent = t("logging");

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ identifier, password })
    });

    const result = await response.json();

    if (!response.ok || !result.ok || !result.session) {
      throw new Error(result.error || t("genericError"));
    }

    const { error } = await supabaseClient.auth.setSession({
      access_token: result.session.access_token,
      refresh_token: result.session.refresh_token
    });

    if (error) throw error;

    showMessage(t("success"));
    window.location.href = "/dashboard";

  } catch (error) {
    showMessage(error.message || t("systemError"), true);
  } finally {
    button.disabled = false;
    button.textContent = t("login");
  }
});

// FORGOT PASSWORD
document.getElementById("forgotPassword").addEventListener("click", async () => {
  if (!supabaseClient) {
    showMessage(t("starting"), true);
    return;
  }

  const identifier = document.getElementById("identifier").value.trim();

  const value = identifier || prompt(t("resetAsk"));

  if (!value || !value.trim()) {
    showMessage(t("resetCancel"), true);
    return;
  }

  const forgotElement = document.getElementById("forgotPassword");
  forgotElement.style.pointerEvents = "none";
  showMessage(t("resetSending"));

  try {
    const response = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ identifier: value.trim() })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || t("systemError"));
    }

    showMessage(t("resetSuccess"));

  } catch (error) {
    showMessage(error.message || t("systemError"), true);
  } finally {
    forgotElement.style.pointerEvents = "auto";
  }
});

setLanguage(currentLanguage);
initializeSupabase();
