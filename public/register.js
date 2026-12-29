
let supabaseClient;

const form = document.getElementById("registerForm");
const notice = document.getElementById("notice");
const button = document.getElementById("registerButton");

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
  } catch (error) {
    showMessage(error.message, true);
    button.disabled = true;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    showMessage("একটু অপেক্ষা করুন, সিস্টেম চালু হচ্ছে।", true);
    return;
  }

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (password.length < 8) {
    showMessage("Password কমপক্ষে ৮ অক্ষরের হতে হবে।", true);
    return;
  }

  if (password !== confirmPassword) {
    showMessage("দুইটি Password মিলছে না।", true);
    return;
  }

  button.disabled = true;
  button.textContent = "Creating Account...";

  try {
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name
        },
        emailRedirectTo: window.location.origin
      }
    });

    if (error) throw error;

    showMessage(
      "Registration সফল হয়েছে! আপনার ইমেইলে পাঠানো Verification Link খুলে Email Confirm করুন। তারপর Login করুন।"
    );

    form.reset();
  } catch (error) {
    showMessage(error.message || "Registration ব্যর্থ হয়েছে।", true);
  } finally {
    button.disabled = false;
    button.textContent = "Create Account";
  }
});

initializeSupabase();
