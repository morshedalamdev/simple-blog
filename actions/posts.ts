"use server";

import { getCollection } from "@/lib/db";
import getAuthUser from "@/lib/getAuthUser";
import { BlogPostSchema } from "@/lib/rules";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";


export async function createPost(state:unknown, formData: FormData) {
  // Check is user is signed in
  const user = await getAuthUser();
  if (!user) return redirect("/");

  // Validate form fields
  const title = formData.get("title");
  const content = formData.get("content");

  const validatedFields = BlogPostSchema.safeParse({
    title,
    content,
  });

  // If any form fields are invalid
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      title,
      content,
    };
  }

  // Save the new post in DB
try {
     const postsCollection = await getCollection('posts');
     if (!postsCollection) {
       console.error("Posts collection is not available");
       return {
         errors: { server: ["Database collection not available"] },
         title: validatedFields.data?.title ?? title,
         content: validatedFields.data?.content ?? content,
       };
     }
     const userIdHex = String((user as any).userId);
     const post = {
       title: validatedFields.data.title,
       content: validatedFields.data.content,
       userId: ObjectId.createFromHexString(userIdHex),
     };
     await postsCollection.insertOne(post);
} catch (error) {
     console.error(error);
     const message = error instanceof Error ? error.message : String(error);
     return {
       errors: { server: [message] },
       title: validatedFields.data?.title ?? title,
       content: validatedFields.data?.content ?? content,
     };
}

  // Redirect
  redirect("/dashboard");
}
export async function updatePost(state:unknown, formData: FormData) {
  // Check is user is signed in
  const user = await getAuthUser();
  if (!user) return redirect("/");

  // Validate form fields
  const title = formData.get("title");
  const content = formData.get("content");
  const postId = formData.get("postId");

  const validatedFields = BlogPostSchema.safeParse({
    title,
    content,
  });

  // If any form fields are invalid
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      title,
      content,
    };
  }

  // Find the post
  const postsCollection = await getCollection("posts")
  if (!postId || typeof postId !== "string") {
    return {
      errors: { postId: ["Post id is required"] },
      title: validatedFields.data?.title ?? title,
      content: validatedFields.data?.content ?? content,
    };
  }
  const post = await postsCollection?.findOne({
    _id: ObjectId.createFromHexString(postId),
  });

  // Check the post exists and the user owns it
  if (!post) {
    return {
      errors: { postId: ["Post not found"] },
      title: validatedFields.data?.title ?? title,
      content: validatedFields.data?.content ?? content,
    };
  }
  if (String((user as any).userId) !== post.userId.toString()) return redirect("/");

  // Update the post in DB
  postsCollection?.findOneAndUpdate(
    { _id: post._id },
    {
      $set: {
        title: validatedFields.data.title,
        content: validatedFields.data.content,
      },
    }
  );

  // Redirect
  redirect("/dashboard");
}
export async function deletePost(formData: FormData) {
  // Check is user is signed in
  const user = await getAuthUser();
  if (!user) return redirect("/");

  // Find the post
  const postsCollection = await getCollection("posts")
  const postId = formData.get("postId");
  if (!postId || typeof postId !== "string") {
    return {
      errors: { postId: ["Post id is required"] },
    };
  }

  const post = await postsCollection?.findOne({
    _id: ObjectId.createFromHexString(postId)
  })

  // Check the auth user owns the post
  if (!post) {
    return {
      errors: { postId: ["Post not found"] },
    };
  }
  if (String((user as any).userId) !== post.userId.toString()) return redirect("/");

  // Delete the post
  await postsCollection?.findOneAndDelete({ _id: post._id });

  revalidatePath("/dashboard");
  
}