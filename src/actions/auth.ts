"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminUser, requireAuthenticatedUser } from "@/lib/auth";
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
  updateProfileSchema,
} from "@/lib/validations/auth";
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

export async function signUpAction(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<ActionResult<{ requiresEmailVerification: boolean }>> {
  try {
    const parsed = parseWithSchema(registerSchema, input);
    const supabase = await createClient();
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      "http://localhost:3000";

    const { data, error } = await supabase.auth.signUp({
      email: parsed.email,
      password: parsed.password,
      options: {
        data: {
          full_name: parsed.fullName,
        },
        emailRedirectTo: `${siteUrl}/auth/callback?next=/account`,
      },
    });

    if (error) {
      throw new ValidationError(
        "Unable to create account. Please verify your details or try signing in."
      );
    }

    revalidatePath("/", "layout");
    return actionSuccess({
      requiresEmailVerification: !data.session,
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

export async function requestPasswordResetAction(input: {
  email: string;
}): Promise<ActionResult<{ message: string }>> {
  try {
    const parsed = parseWithSchema(forgotPasswordSchema, input);
    const supabase = await createClient();
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      "http://localhost:3000";

    // Always return a generic success message to prevent account enumeration.
    await supabase.auth.resetPasswordForEmail(parsed.email, {
      redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
    });

    return actionSuccess({
      message:
        "If an account exists for that email, a password recovery link has been sent.",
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
