
let supabaseClient;

const form = document.getElementById("loginForm");
const notice = document.getElementById("notice");
const button = document.getElementById("loginButton");

function showMessage(message, isError = false) {
  notice.textContent = message;
  notice.style.color = isError ? "#dc2626" : "#15803d";
}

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

    if (data.session?.user?.email_confirmed_at) {
      window.location.href = "/dashboard";
    }
  } catch (error) {
    showMessage(error.message, true);
    button.disabled = true;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    showMessage("সিস্টেম চালু হচ্ছে, একটু অপেক্ষা করুন।", true);
    return;
  }

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  button.disabled = true;
  button.textContent = "Logging in...";

  try {
    const { data, error } =
      await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    if (!data.user?.email_confirmed_at) {
      await supabaseClient.auth.signOut();
      throw new Error("আগে আপনার Email Verification সম্পন্ন করুন।");
    }

    window.location.href = "/dashboard";

  } catch (error) {
    showMessage(error.message || "Login ব্যর্থ হয়েছে।", true);
  } finally {
    button.disabled = false;
    button.textContent = "Login";
  }
});

initializeSupabase();
