import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

// Read .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const env = {};
envContent.split("\n").forEach((line) => {
  const [k, ...v] = line.trim().split("=");
  if (k && !k.startsWith("#")) {
    env[k.trim()] = v.join("=").trim().replace(/^["']|["']$/g, "");
  }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function main() {
  const testEmail = "fasootest2026@gmail.com";
  const testPassword = "FasooTestPassword@123";
  const fullName = "Fasoo Test User";

  console.log(`Checking / creating test user: ${testEmail}...`);

  // Check if user already exists
  let userId = null;
  const { data: usersData, error: listError } = await supabase.auth.admin.listUsers();
  if (usersData && usersData.users) {
    const existing = usersData.users.find((u) => u.email === testEmail);
    if (existing) {
      userId = existing.id;
      console.log(`User already exists with ID: ${userId}`);
      // Update password to be sure
      await supabase.auth.admin.updateUserById(userId, {
        password: testPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
    }
  }

  if (!userId) {
    // Create user with email auto-confirmed
    const { data: createdUser, error: createError } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (createError) {
      console.error("Error creating user:", createError.message);
      // Try signUp if admin not permitted
      const anonSupabase = createClient(supabaseUrl, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
      const { data: signupData, error: signupError } = await anonSupabase.auth.signUp({
        email: testEmail,
        password: testPassword,
        options: { data: { full_name: fullName } },
      });
      if (signupError) {
        console.error("Signup fallback failed:", signupError.message);
        process.exit(1);
      }
      userId = signupData.user?.id;
    } else {
      userId = createdUser.user.id;
      console.log(`Created user with ID: ${userId}`);
    }
  }

  // Ensure user is in user_profiles / public.users if needed
  try {
    await supabase.from("user_profiles").upsert({
      id: userId,
      email: testEmail,
      full_name: fullName,
      role: "customer",
    });
  } catch (e) {
    // ignore
  }

  // Check or create referral code
  const referralCode = "FASOO150TEST";
  try {
    const { data: refData, error: refError } = await supabase
      .from("user_referrals")
      .upsert({
        user_id: userId,
        referral_code: referralCode,
        total_invited: 0,
        total_earned: 0,
      }, { onConflict: "user_id" })
      .select();

    if (refError) {
      console.log("Note on user_referrals table:", refError.message);
    } else {
      console.log("Saved referral code in user_referrals table:", referralCode);
    }
  } catch (err) {
    console.log("Could not write to user_referrals:", err.message);
  }

  // Test sign in to verify credentials work
  const clientSupabase = createClient(supabaseUrl, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const { data: signinData, error: signinError } = await clientSupabase.auth.signInWithPassword({
    email: testEmail,
    password: testPassword,
  });

  if (signinError) {
    console.error("Sign-in verification failed:", signinError.message);
  } else {
    console.log("Sign-in verification SUCCESSFUL! Token acquired.");
  }

  const referralLink = `https://fasoofood-git-testing-loan-readiness.vercel.app/?ref=${referralCode}`;

  console.log("\n=======================================================");
  console.log("🎉 TEST ACCOUNT & REFERRAL LINK READY FOR TESTING");
  console.log("=======================================================");
  console.log(`Email:         ${testEmail}`);
  console.log(`Password:      ${testPassword}`);
  console.log(`Referral Code: ${referralCode}`);
  console.log(`Referral Link: ${referralLink}`);
  console.log("=======================================================\n");
}

main().catch(console.error);
