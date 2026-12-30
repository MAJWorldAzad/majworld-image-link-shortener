
let supabaseClient;

const form = document.getElementById("registerForm");
const notice = document.getElementById("notice");
const button = document.getElementById("registerButton");

const contactType = document.getElementById("contactType");
const contactId = document.getElementById("contactId");
const contactLabel = document.getElementById("contactLabel");
const contactHelp = document.getElementById("contactHelp");

const langBn = document.getElementById("langBn");
const langEn = document.getElementById("langEn");

let currentLanguage = localStorage.getItem("majworld_language") || "bn";
let noticeKey = "";
let noticeIsError = false;

const translations = {
  bn: {
    tag: "CREATE ACCOUNT",
    heading: "নতুন অ্যাকাউন্ট তৈরি করুন",
    intro: "MAJ World ব্যবহার করতে নিচের তথ্যগুলো পূরণ করুন।",
    nameLabel: "আপনার পূর্ণ নাম",
    namePlaceholder: "আপনার নাম",
    usernameHelp: "৩–২০ অক্ষর। ইংরেজি অক্ষর, সংখ্যা ও Underscore (_) ব্যবহার করুন।",
    emailHelp: "শুধুমাত্র @gmail.com ইমেইল গ্রহণযোগ্য।",
    passwordPlaceholder: "কমপক্ষে ৮ অক্ষর",
    confirmLabel: "Confirm Password",
    confirmPlaceholder: "আবার Password লিখুন",
    contactMethod: "যোগাযোগের মাধ্যম নির্বাচন করুন",
    terms: "I Agree — আমি MAJ World-এর নিয়ম ও শর্তাবলি এবং Privacy Policy মেনে নিচ্ছি।",
    createButton: "Create Account",
    creating: "অ্যাকাউন্ট তৈরি হচ্ছে...",
    alreadyAccount: "আগে অ্যাকাউন্ট আছে?",
    loginLink: "Login করুন",
    homeLink: "Home Page",

    telegramLabel: "Telegram Username",
    telegramPlaceholder: "যেমন: @your_username",
    telegramHelp: "আপনার Telegram Username লিখুন।",
    whatsappLabel: "WhatsApp Number",
    whatsappPlaceholder: "+8801XXXXXXXXX",
    whatsappHelp: "দেশের কোডসহ আপনার WhatsApp নম্বর লিখুন।",

    showPassword: "পাসওয়ার্ড দেখুন",
    hidePassword: "পাসওয়ার্ড লুকান",

    configError: "Supabase configuration পাওয়া যায়নি।",
    waiting: "একটু অপেক্ষা করুন, সিস্টেম চালু হচ্ছে।",
    nameError: "আপনার পূর্ণ নাম লিখুন।",
    usernameError: "Username ৩–২০ অক্ষরের হতে হবে। শুধু ইংরেজি অক্ষর, সংখ্যা ও _ ব্যবহার করুন।",
    emailError: "শুধুমাত্র Gmail (@gmail.com) দিয়ে রেজিস্ট্রেশন করা যাবে।",
    passwordError: "Password কমপক্ষে ৮ অক্ষরের হতে হবে।",
    mismatchError: "দুইটি Password মিলছে না।",
    contactTypeError: "Telegram অথবা WhatsApp নির্বাচন করুন।",
    telegramRequired: "আপনার Telegram Username লিখুন।",
    whatsappRequired: "আপনার WhatsApp Number লিখুন।",
    termsError: "Registration করতে I Agree বক্সে টিক দিতে হবে।",
    duplicateError: "এই Username আগে থেকেই ব্যবহার করা হয়েছে। অন্য Username দিন।",
    contactError: "Telegram অথবা WhatsApp-এর সঠিক তথ্য দিন।",
    registerSuccess: "Registration সফল হয়েছে! আপনার Gmail-এ পাঠানো Verification Link খুলে Email Confirm করুন। তারপর Login করুন।",
    genericError: "Registration ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"
  },

  en: {
    tag: "CREATE ACCOUNT",
    heading: "Create a New Account",
    intro: "Fill in the information below to use MAJ World.",
    nameLabel: "Full Name",
    namePlaceholder: "Enter your full name",
    usernameHelp: "3–20 characters. Use English letters, numbers and underscore (_).",
    emailHelp: "Only @gmail.com email addresses are accepted.",
    passwordPlaceholder: "At least 8 characters",
    confirmLabel: "Confirm Password",
    confirmPlaceholder: "Enter your password again",
    contactMethod: "Select Contact Method",
    terms: "I Agree — I accept the MAJ World Terms and Conditions and Privacy Policy.",
    createButton: "Create Account",
    creating: "Creating Account...",
    alreadyAccount: "Already have an account?",
    loginLink: "Login",
    homeLink: "Home Page",

    telegramLabel: "Telegram Username",
    telegramPlaceholder: "Example: @your_username",
    telegramHelp: "Enter your Telegram Username.",
    whatsappLabel: "WhatsApp Number",
    whatsappPlaceholder: "+8801XXXXXXXXX",
    whatsappHelp: "Enter your WhatsApp number with country code.",

    showPassword: "Show password",
    hidePassword: "Hide password",

    configError: "Supabase configuration was not found.",
    waiting: "Please wait, the system is starting.",
    nameError: "Please enter your full name.",
    usernameError: "Username must be 3–20 characters and contain only English letters, numbers and underscore (_).",
    emailError: "Registration is allowed only with a Gmail (@gmail.com) address.",
    passwordError: "Password must be at least 8 characters.",
    mismatchError: "The passwords do not match.",
    contactTypeError: "Please select Telegram or WhatsApp.",
    telegramRequired: "Please enter your Telegram Username.",
    whatsappRequired: "Please enter your WhatsApp Number.",
    termsError: "You must tick the I Agree box to register.",
    duplicateError: "This Username is already taken. Please choose another Username.",
    contactError: "Please enter valid Telegram or WhatsApp details.",
    registerSuccess: "Registration successful! Open the Verification Link sent to your Gmail to confirm your email. Then Login.",
    genericError: "Registration failed. Please try again."
  }
};

function t(key) {
  return translations[currentLanguage][key] || translations.en[key] || key;
}

function showMessage(message, isError = false) {
  notice.textContent = message;
  notice.style.color = isError ? "#dc2626" : "#15803d";
}

function showTranslationMessage(key, isError = false) {
  noticeKey = key;
  noticeIsError = isError;
  showMessage(t(key), isError);
}

function updateContactField() {
  if (contactType.value === "whatsapp") {
    contactLabel.textContent = t("whatsappLabel");
    contactId.placeholder = t("whatsappPlaceholder");
    contactHelp.textContent = t("whatsappHelp");
  } else {
    contactLabel.textContent = t("telegramLabel");
    contactId.placeholder = t("telegramPlaceholder");
    contactHelp.textContent = t("telegramHelp");
  }
}

function updatePasswordButtons() {
  document.querySelectorAll("[data-toggle]").forEach(toggle => {
    const input = document.getElementById(toggle.dataset.toggle);
    if (!input) return;

    const showing = input.type === "text";

    toggle.textContent = showing ? "🙈" : "👁";
    toggle.title = showing ? t("hidePassword") : t("showPassword");
    toggle.setAttribute(
      "aria-label",
      showing ? t("hidePassword") : t("showPassword")
    );
  });
}

function applyLanguage(language) {
  if (!["bn", "en"].includes(language)) return;

  currentLanguage = language;
  localStorage.setItem("majworld_language", language);

  document.documentElement.lang = language;

  document.querySelectorAll("[data-i18n]").forEach(element => {
    const key = element.dataset.i18n;
    element.textContent = t(key);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
    const key = element.dataset.i18nPlaceholder;
    element.placeholder = t(key);
  });

  langBn.classList.toggle("active", language === "bn");
  langEn.classList.toggle("active", language === "en");

  langBn.setAttribute("aria-pressed", language === "bn");
  langEn.setAttribute("aria-pressed", language === "en");

  updateContactField();
  updatePasswordButtons();

  if (noticeKey) {
    showMessage(t(noticeKey), noticeIsError);
  }
}

langBn.addEventListener("click", () => applyLanguage("bn"));
langEn.addEventListener("click", () => applyLanguage("en"));

contactType.addEventListener("change", updateContactField);

// Password visibility buttons
document.querySelectorAll("[data-toggle]").forEach(toggle => {
  toggle.addEventListener("click", () => {
    const inputId = toggle.dataset.toggle;
    const input = document.getElementById(inputId);

    if (!input) return;

    input.type = input.type === "text" ? "password" : "text";
    updatePasswordButtons();
  });
});

async function initializeSupabase() {
  try {
    const response = await fetch("/api/config");
    const config = await response.json();

    if (
      !response.ok ||
      !config.supabaseUrl ||
      !config.supabaseAnonKey
    ) {
      throw new Error(t("configError"));
    }

    supabaseClient = window.supabase.createClient(
      config.supabaseUrl,
      config.supabaseAnonKey
    );

  } catch (error) {
    showMessage(error.message, true);
    button.disabled = true;
  }
}

function friendlyError(error) {
  const message = String(error.message || "").toLowerCase();

  if (
    message.includes("profiles_username_unique") ||
    message.includes("duplicate key") ||
    message.includes("already exists")
  ) {
    return t("duplicateError");
  }

  if (
    message.includes("username must") ||
    message.includes("invalid username")
  ) {
    return t("usernameError");
  }

  if (message.includes("contact")) {
    return t("contactError");
  }

  if (
    message.includes("terms") ||
    message.includes("accept")
  ) {
    return t("termsError");
  }

  if (
    message.includes("gmail") ||
    message.includes("only")
  ) {
    return t("emailError");
  }

  return error.message || t("genericError");
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  noticeKey = "";

  if (!supabaseClient) {
    showTranslationMessage("waiting", true);
    return;
  }

  const name = document.getElementById("name").value.trim();

  const username = document.getElementById("username").value
    .trim()
    .toLowerCase();

  const email = document.getElementById("email").value
    .trim()
    .toLowerCase();

  const password = document.getElementById("password").value;

  const confirmPassword =
    document.getElementById("confirmPassword").value;

  const selectedContactType = contactType.value;
  const selectedContactId = contactId.value.trim();

  const termsAccepted =
    document.getElementById("agreeTerms").checked;

  if (!name) {
    showTranslationMessage("nameError", true);
    return;
  }

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    showTranslationMessage("usernameError", true);
    return;
  }

  if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(email)) {
    showTranslationMessage("emailError", true);
    return;
  }

  if (password.length < 8) {
    showTranslationMessage("passwordError", true);
    return;
  }

  if (password !== confirmPassword) {
    showTranslationMessage("mismatchError", true);
    return;
  }

  if (!["telegram", "whatsapp"].includes(selectedContactType)) {
    showTranslationMessage("contactTypeError", true);
    return;
  }

  if (!selectedContactId) {
    showTranslationMessage(
      selectedContactType === "telegram"
        ? "telegramRequired"
        : "whatsappRequired",
      true
    );
    return;
  }

  if (!termsAccepted) {
    showTranslationMessage("termsError", true);
    return;
  }

  button.disabled = true;
  button.textContent = t("creating");

  showTranslationMessage("waiting");

  try {
    const { error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          username: username,
          contact_type: selectedContactType,
          contact_id: selectedContactId,
          terms_accepted: true
        },
        emailRedirectTo: window.location.origin
      }
    });

    if (error) {
      throw error;
    }

    form.reset();

    updateContactField();
    updatePasswordButtons();

    showTranslationMessage("registerSuccess");

  } catch (error) {
    console.error("Registration error:", error);

    noticeKey = "";
    showMessage(friendlyError(error), true);

  } finally {
    button.disabled = false;
    button.textContent = t("createButton");
  }
});

// Apply saved language
applyLanguage(currentLanguage);

// Initialize Supabase
initializeSupabase();
