"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAdminUser, requireAuthenticatedUser } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  actionError,
  actionSuccess,
  AuthenticationError,
  AuthorizationError,
  ValidationError,
} from "@/lib/errors";
import { parseWithSchema } from "@/lib/validations/common";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  resetPasswordWithOtpSchema,
  updateProfileSchema,
} from "@/lib/validations/auth";
import {
  buildPasswordResetOtpEmailTemplate,
  sendBrevoTransactionalEmail,
} from "@/lib/brevo";
import type { ActionResult } from "@/types";

export async function signInAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!url || !/^https?:\/\//.test(url)) {
      throw new ValidationError(
        "Supabase URL is not configured. Set a valid https:// NEXT_PUBLIC_SUPABASE_URL in .env.local."
      );
    }

    const parsed = parseWithSchema(loginSchema, input);
    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.email,
      password: parsed.password,
    });

    if (error) {
      throw new AuthenticationError("Invalid email or password.");
    }

    revalidatePath("/", "layout");
    return actionSuccess({ redirectTo: "/account" });
  } catch (error) {
    return actionError(error);
  }
}

export async function adminSignInAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!url || !/^https?:\/\//.test(url)) {
      throw new ValidationError(
        "Supabase URL is not configured. Set a valid https:// NEXT_PUBLIC_SUPABASE_URL in .env.local."
      );
    }

    const parsed = parseWithSchema(loginSchema, input);
    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.email,
      password: parsed.password,
    });

    if (error || !data.user) {
      throw new AuthenticationError("Invalid administrator email or password.");
    }

    const isAdmin = await isAdminUser(data.user.id);
    if (!isAdmin) {
      await supabase.auth.signOut();
      throw new AuthorizationError(
        "This account does not have administrator access."
      );
    }

    revalidatePath("/", "layout");
    return actionSuccess({ redirectTo: "/admin" });
  } catch (error) {
    return actionError(error);
  }
}

async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

async function findAuthUserByEmail(email: string) {
  const admin = createAdminClient();
  const normalized = email.trim().toLowerCase();
  let page = 1;
  const perPage = 200;

  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error || !data?.users?.length) return null;

    const match = data.users.find(
      (u) => u.email?.trim().toLowerCase() === normalized
    );
    if (match) return match;
    if (data.users.length < perPage) return null;
    page += 1;
  }

  return null;
}

export async function signUpAction(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<ActionResult<{ requiresEmailVerification: boolean }>> {
  try {
    const ip = await getClientIp();
    try {
      enforceRateLimit(`signup:${ip}`, 10, 60_000);
    } catch {
      throw new ValidationError(
        "Too many registration attempts. Please wait a minute and try again."
      );
    }

    const parsed = parseWithSchema(registerSchema, input);
    const admin = createAdminClient();

    // Create user directly as confirmed so no verification/confirmation email is sent
    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email: parsed.email,
        password: parsed.password,
        email_confirm: true,
        user_metadata: {
          full_name: parsed.fullName,
        },
      });

    if (createError || !created.user) {
      const msg = (createError?.message || "").toLowerCase();
      if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
        throw new ValidationError(
          "An account with this email already exists. Please sign in."
        );
      }
      throw new ValidationError(
        "Unable to create account. Please verify your details and try again."
      );
    }

    // Ensure profile row has the user's full name
    await admin.from("profiles").upsert(
      {
        id: created.user.id,
        full_name: parsed.fullName,
      },
      { onConflict: "id" }
    );

    // Sign the newly created user in immediately
    const supabase = await createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: parsed.email,
      password: parsed.password,
    });

    if (signInError) {
      throw new ValidationError(
        "Account created, please sign in with your email and password."
      );
    }

    revalidatePath("/", "layout");
    return actionSuccess({
      requiresEmailVerification: false,
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function adminSignOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
  redirect("/admin/login");
}

export async function requestPasswordResetAction(input: {
  email: string;
  scope?: "customer" | "admin";
}): Promise<ActionResult<{ message: string }>> {
  try {
    const ip = await getClientIp();
    try {
      enforceRateLimit(`forgot_otp:${ip}`, 8, 60_000);
    } catch {
      throw new ValidationError(
        "Too many OTP requests. Please wait a minute and try again."
      );
    }

    const parsed = parseWithSchema(forgotPasswordSchema, {
      email: input.email,
      scope: input.scope ?? "customer",
    });

    // Only send OTP to emails that are actually registered
    const existingUser = await findAuthUserByEmail(parsed.email);
    if (!existingUser) {
      throw new ValidationError(
        "No registered account found for this email address."
      );
    }

    const admin = createAdminClient();
    if (parsed.scope === "admin") {
      const { data: adminRow } = await admin
        .from("admin_users")
        .select("id")
        .eq("id", existingUser.id)
        .maybeSingle();

      if (!adminRow) {
        throw new AuthorizationError(
          "This email is not registered as an administrator."
        );
      }
    }

    const { data: linkData, error: linkError } =
      await admin.auth.admin.generateLink({
        type: "recovery",
        email: parsed.email,
      });

    const otp = linkData?.properties?.email_otp;
    if (linkError || !otp) {
      throw new ValidationError(
        "Unable to generate OTP right now. Please try again in a moment."
      );
    }

    const fullName =
      typeof existingUser.user_metadata?.full_name === "string"
        ? existingUser.user_metadata.full_name
        : "";
    const { subject, htmlContent } = buildPasswordResetOtpEmailTemplate({
      recipientName: fullName,
      otp,
    });

    try {
      await sendBrevoTransactionalEmail({
        toEmail: parsed.email,
        toName: fullName || parsed.email,
        subject,
        htmlContent,
      });
    } catch {
      throw new ValidationError(
        "Unable to send OTP email via Brevo right now. Please try again in a moment."
      );
    }

    return actionSuccess({
      message: `A ${otp.length}-digit OTP has been sent to ${parsed.email}.`,
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function resetPasswordWithOtpAction(input: {
  email: string;
  otp: string;
  password: string;
  confirmPassword: string;
  scope?: "customer" | "admin";
}): Promise<ActionResult<{ message: string }>> {
  try {
    const ip = await getClientIp();
    try {
      enforceRateLimit(`reset_otp:${ip}`, 10, 60_000);
    } catch {
      throw new ValidationError(
        "Too many verification attempts. Please wait a minute and try again."
      );
    }

    const parsed = parseWithSchema(resetPasswordWithOtpSchema, {
      ...input,
      scope: input.scope ?? "customer",
    });

    const supabase = await createClient();
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email: parsed.email,
      token: parsed.otp,
      type: "recovery",
    });

    if (verifyError || !data.user) {
      throw new ValidationError(
        "Invalid or expired OTP code. Please check your email or request a new OTP."
      );
    }

    if (parsed.scope === "admin") {
      const admin = createAdminClient();
      const { data: adminRow } = await admin
        .from("admin_users")
        .select("id")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!adminRow) {
        await supabase.auth.signOut();
        throw new AuthorizationError(
          "This account does not have administrator access."
        );
      }
    }

    const admin = createAdminClient();
    const { error: updateErr } = await admin.auth.admin.updateUserById(
      data.user.id,
      { password: parsed.password }
    );

    if (updateErr) {
      throw new ValidationError(
        "Unable to update password. Please request a fresh OTP and try again."
      );
    }

    // Clear temporary recovery session so user signs in cleanly with their new password
    await supabase.auth.signOut();
    revalidatePath("/", "layout");

    return actionSuccess({
      message: "Password updated successfully. Please sign in with your new password.",
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function updatePasswordAction(input: {
  password: string;
  confirmPassword: string;
}): Promise<ActionResult<{ message: string }>> {
  try {
    await requireAuthenticatedUser();
    const parsed = parseWithSchema(resetPasswordSchema, input);
    const supabase = await createClient();

    const { error } = await supabase.auth.updateUser({
      password: parsed.password,
    });

    if (error) {
      throw new ValidationError(
        "Unable to update password. Please request a fresh recovery link."
      );
    }

    revalidatePath("/account");
    return actionSuccess({ message: "Your password has been updated." });
  } catch (error) {
    return actionError(error);
  }
}

export async function updateProfileAction(input: {
  fullName: string;
  phone?: string;
}): Promise<ActionResult<{ message: string }>> {
  try {
    const user = await requireAuthenticatedUser();
    const parsed = parseWithSchema(updateProfileSchema, input);
    const supabase = await createClient();

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.fullName,
        phone: parsed.phone,
      })
      .eq("id", user.id);

    if (error) {
      throw new ValidationError("Unable to update profile at this time.");
    }

    revalidatePath("/account");
    return actionSuccess({ message: "Profile updated." });
  } catch (error) {
    return actionError(error);
  }
}
