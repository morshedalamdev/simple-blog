"use server";

import { getCollection } from "@/lib/db";
import { LoginFormSchema, RegisterFormSchema } from "@/lib/rules";
import { createSession } from "@/lib/sessions";
import bcrypt from "bcrypt";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function register(state: unknown, formData: FormData) {
  // Validate form fields
  const validatedFields = RegisterFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  // Validate form fields
  if (!validatedFields.success) {
    return {
      error: validatedFields.error.flatten().fieldErrors,
      email: formData.get("email"),
    };
  }

  // Extract form fields
  const { email, password } = validatedFields.data;
  // Check if email is already registered
  const userCollection = await getCollection("users");
  if (!userCollection) return { error: { email: "Server error!" } };

  const existingUser = await userCollection.findOne({ email });
  if (existingUser)
    return { error: { email: "Email already exists in our database!" } };

  // Hash the password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Save in DB
  const results = await userCollection?.insertOne({
    email,
    password: hashedPassword,
  });

  // Create a session
  await createSession(results.insertedId.toString());

  // Redirect
  redirect("/dashboard");
}

export async function login(state: unknown, formData: FormData) {
  
  // Validate form fields
  const validatedFields = LoginFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  // If any form fields are invalid
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      email: formData.get("email"),
    };
  }

  // Extract form fields
  const { email, password } = validatedFields.data;

  // Check if email exists in our DB
  const userCollection = await getCollection('users')
  if (!userCollection) return { errors: { email: "Server error!" } };

  const existingUser = await userCollection.findOne({email})
  if (!existingUser) return { errors: { email: "User dose not excited" } };

  // Check password
  const matchedPassword = await bcrypt.compare(
    password,
    existingUser?.password
  );
  if (!matchedPassword)
    return { errors: { password: "Password is not correct!" } };

  // Create a session
  await createSession(existingUser._id.toString())
  
  // Redirect
  redirect("/dashboard");
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("user session");
  redirect("/");
}