"use strict";

async function prepareProfilePhoto(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  try {
    const side = Math.min(image.width, image.height);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 512, 512);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 512, 512);
  } finally {
    image.close();
  }
  // Re-encoding keeps the original file name and camera metadata out of Storage.
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .9));
  if (!blob) throw new Error("Image conversion failed");
  return blob;
}

function setupProfilePhoto(client) {
  const avatar = document.querySelector(".header-avatar");
  const dialog = document.querySelector("#profile-photo");
  const preview = dialog.querySelector(".photo-preview");
  const picker = dialog.querySelector("input");
  const upload = dialog.querySelector(".photo-upload");
  const remove = dialog.querySelector(".photo-remove");
  const status = dialog.querySelector(".account-message");
  const photos = () => client.storage.from("profile-photos");
  let current = null;
  let pickingFor = null;
  let objectUrl = null;

  function display(blob) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = blob ? URL.createObjectURL(blob) : null;
    const url = objectUrl || (current?.path === null && current.provider);
    for (const target of [avatar, preview]) {
      target.textContent = current ? current.initial : "";
      if (!url) continue;
      const image = new Image();
      image.alt = "";
      image.hidden = true;
      image.referrerPolicy = "no-referrer";
      image.onload = () => { image.hidden = false; };
      image.onerror = () => image.remove();
      target.append(image);
      image.src = url;
    }
  }

  function controls(busy, message = "") {
    current.busy = busy;
    upload.disabled = busy;
    upload.textContent = !busy && current.path === undefined ? "Retry" : "Upload Photo";
    remove.disabled = busy || !(current.path || (current.path === null && current.provider));
    status.textContent = message;
  }

  async function load(owner) {
    if (current !== owner) return;
    controls(true, "Loading photo…");
    try {
      const { data, error } = await client.from("profiles")
        .select("avatar_path").eq("id", owner.id).single();
      if (current !== owner) return;
      if (error) throw error;
      owner.path = data.avatar_path;
      if (owner.path) {
        const result = await photos().download(owner.path);
        if (current !== owner) return;
        if (result.error) {
          display(null);
          controls(false, "The photo could not load. You can replace or remove it.");
          return;
        }
        display(result.data);
      } else {
        display(null);
      }
      controls(false);
    } catch (error) {
      if (current !== owner) return;
      owner.path = undefined;
      const missing = ["42703", "PGRST204"].includes(error.code);
      controls(false, missing ? "Profile photo storage hasn't been set up yet."
        : "Could not load your profile. Please try again.");
    }
  }

  async function changePhoto(file) {
    const owner = current;
    if (!owner || owner.busy || owner.path === undefined) return;
    if (file && (!["image/jpeg", "image/png", "image/webp"].includes(file.type)
        || file.size > 10 * 1024 * 1024)) {
      controls(false, "Choose a JPG, PNG or WebP file up to 10 MB.");
      return;
    }

    const previous = owner.path;
    // An empty path hides an existing provider image after explicit removal.
    let next = owner.provider ? "" : null;
    let blob = null;
    controls(true, file ? "Uploading photo…" : "Removing photo…");
    try {
      if (file) {
        blob = await prepareProfilePhoto(file);
        if (current !== owner) return;
        next = owner.id + "/" + crypto.randomUUID() + ".jpg";
        const { error } = await photos().upload(next, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        if (current !== owner) return;
      }

      // Switch the profile only after upload. Never delete the old photo
      // before the database confirms the replacement.
      const result = await client.rpc("set_profile_photo", {
        p_user_id: owner.id, p_previous: previous, p_path: next
      });
      if (current !== owner) return;
      if (result.error || !result.data) {
        // A lost response can mean the write committed. Only discard a file
        // when the database positively rejected the update.
        if (next && (!result.error || (result.status >= 400 && result.status < 500))) {
          await photos().remove([next]);
        }
        if (current !== owner) return;
        if (result.error) throw result.error;
        await load(owner);
        if (current === owner && owner.path !== undefined) {
          controls(false, "Your photo changed elsewhere. Please try again.");
        }
        return;
      }

      owner.path = next;
      display(blob);
      if (previous) {
        const { error } = await photos().remove([previous]);
        if (current !== owner) return;
        if (error) throw error;
      }
      controls(false, file ? "Photo updated." : "Photo removed.");
    } catch {
      if (current !== owner) return;
      if (owner.path !== previous) {
        controls(false, "Profile updated, but the previous file could not be deleted from storage.");
        return;
      }
      controls(false, file && !blob ? "Could not read that photo. Choose another image."
        : "Could not save the change. Please try again.");
    }
  }

  avatar.addEventListener("click", () => {
    if (!current) return;
    dialog.showModal();
  });
  dialog.querySelector(".account-close").addEventListener("click", () => dialog.close());
  upload.addEventListener("click", () => {
    if (current.path === undefined) return load(current);
    pickingFor = current;
    picker.click();
  });
  picker.addEventListener("change", () => {
    const file = picker.files[0];
    picker.value = "";
    if (file && pickingFor === current) changePhoto(file);
    pickingFor = null;
  });
  remove.addEventListener("click", () => changePhoto(null));

  return user => {
    const metadata = user?.user_metadata;
    const provider = [metadata?.avatar_url, metadata?.picture].find(
      value => typeof value === "string" && /^https:\/\//i.test(value)
    );
    const initial = (user?.email?.[0] || "?").toUpperCase();
    if (current && user && user.id === current.id && current.initial === initial && current.provider === provider) return;

    if (dialog.open) dialog.close();
    pickingFor = null;
    picker.value = "";
    current = user ? { id: user.id, initial, provider } : null;
    display(null);
    status.textContent = "";
    if (current) {
      controls(true, "Loading photo…");
      // Start the Supabase request after the auth callback releases its lock.
      const owner = current;
      setTimeout(() => load(owner), 0);
    }
  };
}
