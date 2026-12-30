
let supabaseClient;

const form = document.getElementById("registerForm");
const notice = document.getElementById("notice");
const button = document.getElementById("registerButton");

const contactType = document.getElementById("contactType");
const contactId = document.getElementById("contactId");
const contactLabel = document.getElementById("contactLabel");
const contactHelp = document.getElementById("contactHelp");

function showMessage(message, isError = false) {
  notice.textContent = message;
  notice.style.color = isError ? "#dc2626" : "#15803d";
}

function updateContactField() {
  if (contactType.value === "whatsapp") {
    contactLabel.textContent = "WhatsApp Number";
    contactId.placeholder = "+8801XXXXXXXXX";
    contactHelp.textContent =
      "দেশের কোডসহ আপনার WhatsApp নম্বর লিখুন।";
  } else {
    contactLabel.textContent = "Telegram Username";
    contactId.placeholder = "যেমন: @your_username";
    contactHelp.textContent =
      "আপনার Telegram Username লিখুন।";
  }
}

contactType.addEventListener("change", updateContactField);
updateContactField();

// Password visibility buttons
document.querySelectorAll("[data-toggle]").forEach(toggle => {
  toggle.addEventListener("click", () => {
    const inputId = toggle.dataset.toggle;
    const input = document.getElementById(inputId);

    if (!input) return;

    const showing = input.type === "text";

    input.type = showing ? "password" : "text";
    toggle.textContent = showing ? "👁" : "🙈";
    toggle.title = showing ? "Show password" : "Hide password";
    toggle.setAttribute(
      "aria-label",
      showing ? "Show password" : "Hide password"
    );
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
      throw new Error("Supabase configuration পাওয়া যায়নি।");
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
    return "এই Username আগে থেকেই ব্যবহার করা হয়েছে। অন্য Username দিন।";
  }

  if (
    message.includes("username must") ||
    message.includes("invalid username")
  ) {
    return "Username ৩–২০ অক্ষরের হতে হবে। শুধু ইংরেজি অক্ষর, সংখ্যা ও _ ব্যবহার করুন।";
  }

  if (message.includes("contact")) {
    return "Telegram অথবা WhatsApp-এর সঠিক তথ্য দিন।";
  }

  if (
    message.includes("terms") ||
    message.includes("accept")
  ) {
    return "Registration করতে I Agree বক্সে টিক দিতে হবে।";
  }

  if (
    message.includes("gmail") ||
    message.includes("only")
  ) {
    return "শুধুমাত্র Gmail (@gmail.com) দিয়ে রেজিস্ট্রেশন করা যাবে।";
  }

  return error.message || "Registration ব্যর্থ হয়েছে। আবার চেষ্টা করুন।";
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (!supabaseClient) {
    showMessage("একটু অপেক্ষা করুন, সিস্টেম চালু হচ্ছে।", true);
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
    showMessage("আপনার পূর্ণ নাম লিখুন।", true);
    return;
  }

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    showMessage(
      "Username ৩–২০ অক্ষরের হতে হবে। শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও _ ব্যবহার করুন।",
      true
    );
    return;
  }

  if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(email)) {
    showMessage(
      "শুধুমাত্র Gmail (@gmail.com) দিয়ে রেজিস্ট্রেশন করা যাবে।",
      true
    );
    return;
  }

  if (password.length < 8) {
    showMessage("Password কমপক্ষে ৮ অক্ষরের হতে হবে।", true);
    return;
  }

  if (password !== confirmPassword) {
    showMessage("দুইটি Password মিলছে না।", true);
    return;
  }

  if (!["telegram", "whatsapp"].includes(selectedContactType)) {
    showMessage("Telegram অথবা WhatsApp নির্বাচন করুন।", true);
    return;
  }

  if (!selectedContactId) {
    showMessage(
      selectedContactType === "telegram"
        ? "আপনার Telegram Username লিখুন।"
        : "আপনার WhatsApp Number লিখুন।",
      true
    );
    return;
  }

  if (!termsAccepted) {
    showMessage(
      "Registration করতে I Agree বক্সে টিক দিতে হবে।",
      true
    );
    return;
  }

  button.disabled = true;
  button.textContent = "Creating Account...";
  showMessage("আপনার অ্যাকাউন্ট তৈরি হচ্ছে...");

  try {
    const { data, error } = await supabaseClient.auth.signUp({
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

    showMessage(
      "Registration সফল হয়েছে! আপনার Gmail-এ পাঠানো Verification Link খুলে Email Confirm করুন। তারপর Login করুন।"
    );

    form.reset();
    updateContactField();

    document.querySelectorAll("[data-toggle]").forEach(toggle => {
      toggle.textContent = "👁";
    });

    document.querySelectorAll(".password-wrap input").forEach(input => {
      input.type = "password";
    });

  } catch (error) {
    console.error("Registration error:", error);
    showMessage(friendlyError(error), true);

  } finally {
    button.disabled = false;
    button.textContent = "Create Account";
  }
});

initializeSupabase();
