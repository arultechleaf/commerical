"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { categories } from "@/data/categories";
import { endAdminSession, isAdmin, credentialsMatch, startAdminSession } from "@/lib/adminAuth";
import { deleteProduct, getProduct, removeUpload, saveProduct, saveUpload, setTrending } from "@/lib/productStore";
import { getSlides, saveSlides, SLIDE_COUNT } from "@/lib/marqueeStore";
import { getCategoryImages, HERO_KEY, saveCategoryImages } from "@/lib/categoryImageStore";
import type { CategorySlug } from "@/types/product";
import { deleteRequest, REQUEST_STATUSES, setPaymentVerified, updateRequestStatus, type RequestStatus } from "@/lib/requestStore";

function getAdminReturnParams(formData: FormData) {
  const params = new URLSearchParams();
  const category = String(formData.get("returnCategory") ?? "all");
  const query = String(formData.get("returnQuery") ?? "").trim();
  if (category !== "all" && categories.some((item) => item.slug === category)) params.set("category", category);
  if (query) params.set("q", query);
  const per = String(formData.get("returnPer") ?? "");
  const page = String(formData.get("returnPage") ?? "");
  if (/^\d+$/.test(per)) params.set("per", per);
  if (/^\d+$/.test(page) && page !== "1") params.set("page", page);
  return params;
}

// Where to go back to after a product action: the admin page the form was on (only admin pages are allowed).
function adminPath(formData: FormData, fallback = "/admin/products") {
  const path = String(formData.get("returnPath") ?? "");
  return /^\/admin(\/[a-z-]+)?$/.test(path) ? path : fallback;
}

export async function login(formData: FormData) {
  if (!(await credentialsMatch(String(formData.get("email") ?? ""), String(formData.get("password") ?? "")))) redirect("/admin/login?error=1");
  await startAdminSession();
  redirect("/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

export async function saveProductAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");

  const id = String(formData.get("id") ?? "") || undefined;
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "") as CategorySlug;
  const price = Number(formData.get("price"));
  const compareRaw = String(formData.get("compareAtPrice") ?? "").trim();
  const compareAtPrice = compareRaw ? Number(compareRaw) : undefined;
  const returnParams = getAdminReturnParams(formData);
  const fail = (message: string) => {
    const params = new URLSearchParams(returnParams);
    if (id) params.set("edit", id);
    params.set("error", message);
    redirect(`/admin/add?${params}`);
  };

  if (!name) return fail("Please enter a product name.");
  if (!categories.some((item) => item.slug === category)) return fail("Please choose a category.");
  if (!Number.isFinite(price) || price < 0) return fail("Please enter a valid price.");
  if (compareAtPrice !== undefined && (!Number.isFinite(compareAtPrice) || compareAtPrice < 0)) return fail("Please enter a valid old price.");

  const customId = String(formData.get("code") ?? "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || undefined;
  const existing = id ? await getProduct(id) : undefined;
  let image = existing?.image ?? "";
  let uploadedImage: string | undefined;
  const upload = formData.get("imageFile");
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  try {
    if (upload instanceof File && upload.size > 0) {
      image = await saveUpload(upload);
      uploadedImage = image;
    } else if (imageUrl) {
      if (!/^https?:\/\//.test(imageUrl)) return fail("Image link must start with http:// or https://");
      image = imageUrl;
    }
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Image upload failed.");
  }
  if (!image) return fail("Please upload an image or paste an image link.");

  try {
    await saveProduct({
      id,
      customId: id ? undefined : customId,
      name,
      category,
      price: Math.round(price),
      compareAtPrice: compareAtPrice === undefined ? undefined : Math.round(compareAtPrice),
      image,
      description: String(formData.get("description") ?? "").trim() || `${name} is a lovely little finishing touch.`,
      material: String(formData.get("material") ?? "").trim(),
      featured: formData.get("featured") === "on",
      trending: formData.get("trending") === "on",
      newArrival: formData.get("newArrival") === "on",
    });
  } catch (error) {
    if (uploadedImage) await removeUpload(uploadedImage);
    return fail(error instanceof Error ? error.message : "Could not save the product.");
  }
  if (existing && existing.image !== image) await removeUpload(existing.image);
  revalidatePath("/", "layout");
  returnParams.set("saved", id ? "updated" : "added");
  redirect(`/admin/products?${returnParams}`);
}

export async function saveSlideAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const slot = Number(formData.get("slot"));
  const back = (key: string, value: string) => redirect(`/admin/home-images?${new URLSearchParams({ [key]: value })}`);
  if (!Number.isInteger(slot) || slot < 0 || slot >= SLIDE_COUNT) back("error", "Unknown image slot.");

  const slides = await getSlides();
  const previous = slides[slot].image;
  let image = previous;
  let uploaded: string | undefined;
  const upload = formData.get("imageFile");
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  if (imageUrl && !/^https?:\/\//.test(imageUrl)) back("error", "Image link must start with http:// or https://");
  let failure: string | undefined;
  try {
    if (upload instanceof File && upload.size > 0) image = uploaded = await saveUpload(upload);
    else if (imageUrl) image = imageUrl;
    const productId = String(formData.get("productId") ?? "").trim().toLowerCase();
    if (!image) failure = "Please upload an image or paste an image link.";
    else if (productId && !(await getProduct(productId))) failure = `No product with code ${productId.toUpperCase()}.`;
    else {
      const link = String(formData.get("link") ?? "").trim();
      const amount = (key: string) => {
        const value = Number(String(formData.get(key) ?? "").trim() || NaN);
        return Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined;
      };
      slides[slot] = {
        image,
        title: String(formData.get("title") ?? "").trim().slice(0, 60),
        link: link.startsWith("/") || /^https?:\/\//.test(link) ? link : "",
        offer: String(formData.get("offer") ?? "").trim().slice(0, 30),
        price: amount("price"),
        oldPrice: amount("oldPrice"),
        productId: productId || undefined,
      };
      await saveSlides(slides);
    }
  } catch (error) {
    if (uploaded) await removeUpload(uploaded);
    failure = error instanceof Error ? error.message : "Could not save the image.";
  }
  if (failure) back("error", failure);
  if (previous && previous !== image) await removeUpload(previous);
  revalidatePath("/", "layout");
  back("saved", previous ? "slide-updated" : "slide-added");
}

export async function clearSlideAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const slot = Number(formData.get("slot"));
  const slides = await getSlides();
  let failure: string | undefined;
  if (slides[slot]?.image) {
    const old = slides[slot].image;
    slides[slot] = { image: "", title: "", link: "" };
    try {
      await saveSlides(slides);
      await removeUpload(old);
    } catch (error) {
      failure = error instanceof Error ? error.message : "Could not remove the image.";
    }
  }
  revalidatePath("/", "layout");
  redirect(`/admin/home-images?${new URLSearchParams(failure ? { error: failure } : { saved: "removed" })}`);
}

export async function saveCategoryImageAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const slug = String(formData.get("slug") ?? "");
  const reset = formData.get("reset") === "1";
  const back = (key: string, value: string) => redirect(`/admin/categories?${new URLSearchParams({ [key]: value })}`);
  if (slug !== HERO_KEY && !categories.some((item) => item.slug === slug)) back("error", "Unknown category.");

  const images = await getCategoryImages();
  const previous = images[slug] ?? "";
  let image = previous;
  let uploaded: string | undefined;
  let failure: string | undefined;
  const upload = formData.get("imageFile");
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  if (!reset && imageUrl && !/^https?:\/\//.test(imageUrl)) back("error", "Image link must start with http:// or https://");
  try {
    if (reset) image = "";
    else if (upload instanceof File && upload.size > 0) image = uploaded = await saveUpload(upload);
    else if (imageUrl) image = imageUrl;
    else failure = "Please upload an image or paste an image link.";
    if (!failure) {
      if (image) images[slug] = image;
      else delete images[slug];
      await saveCategoryImages(images);
    }
  } catch (error) {
    if (uploaded) await removeUpload(uploaded);
    failure = error instanceof Error ? error.message : "Could not save the image.";
  }
  if (failure) back("error", failure);
  if (previous && previous !== image) await removeUpload(previous);
  revalidatePath("/", "layout");
  if (formData.get("returnTo") === "/") redirect("/");
  back("saved", reset ? "category-reset" : "category-updated");
}

function requestsBack(params: Record<string, string>, formData: FormData) {
  const filter = String(formData.get("returnFilter") ?? "");
  if (["order", "enquiry"].includes(filter)) params.filter = filter;
  if (formData.get("returnTo") === "admin") redirect(`/admin?${new URLSearchParams(params.error ? { error: params.error } : {})}`);
  redirect(`/admin/requests?${new URLSearchParams(params)}`);
}

export async function updateRequestStatusAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as RequestStatus;
  let failure: string | undefined;
  if (!REQUEST_STATUSES.includes(status)) failure = "Unknown status.";
  else {
    try { await updateRequestStatus(id, status); }
    catch (error) { failure = error instanceof Error ? error.message : "Could not update the status."; }
  }
  requestsBack(failure ? { error: failure } : { saved: id }, formData);
}

export async function setPaymentVerifiedAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const id = String(formData.get("id") ?? "");
  const verified = formData.get("verified") === "1";
  let failure: string | undefined;
  try { await setPaymentVerified(id, verified); }
  catch (error) { failure = error instanceof Error ? error.message : "Could not update the payment."; }
  requestsBack(failure ? { error: failure } : { saved: `${id} payment` }, formData);
}

export async function deleteRequestAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const id = String(formData.get("id") ?? "");
  let failure: string | undefined;
  try { await deleteRequest(id); }
  catch (error) { failure = error instanceof Error ? error.message : "Could not delete."; }
  requestsBack(failure ? { error: failure } : { deleted: id }, formData);
}

export async function toggleTrendingAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const returnParams = getAdminReturnParams(formData);
  try {
    await setTrending(String(formData.get("id") ?? ""), formData.get("trending") === "on");
  } catch (error) {
    returnParams.set("error", error instanceof Error ? error.message : "Could not update Trending.");
    redirect(`${adminPath(formData)}?${returnParams}`);
  }
  revalidatePath("/", "layout");
  returnParams.set("saved", formData.get("trending") === "on" ? "trend-on" : "trend-off");
  redirect(`${adminPath(formData)}?${returnParams}`);
}

export async function deleteProductAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const returnParams = getAdminReturnParams(formData);
  let removed;
  try {
    removed = await deleteProduct(String(formData.get("id") ?? ""));
  } catch (error) {
    returnParams.set("error", error instanceof Error ? error.message : "Could not delete the product.");
    redirect(`${adminPath(formData)}?${returnParams}`);
  }
  if (removed) await removeUpload(removed.image);
  revalidatePath("/", "layout");
  returnParams.set("deleted", "1");
  redirect(`${adminPath(formData)}?${returnParams}`);
}
