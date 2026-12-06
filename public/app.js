const state = {
  user: null,
  currentView: "home",
  currentVideo: null,
};

const api = async (path, options = {}) => {
  const res = await fetch(`/api/v1${path}`, {
    credentials: "include",
    ...options,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || `Request failed (${res.status})`);
  }
  return payload;
};

const showToast = (message) => {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.hidden = true;
  }, 3500);
};

const formatDuration = (seconds) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const setActiveView = (viewName) => {
  state.currentView = viewName;
  document.querySelectorAll(".view").forEach((el) => {
    el.hidden = el.id !== `view-${viewName}`;
  });
  document.querySelectorAll(".side-link").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
};

const updateAuthUI = () => {
  const openAuthBtn = document.getElementById("openAuthBtn");
  const openUploadBtn = document.getElementById("openUploadBtn");
  const userPill = document.getElementById("userPill");

  if (state.user) {
    openAuthBtn.hidden = true;
    openUploadBtn.hidden = false;
    userPill.hidden = false;
    document.getElementById("navAvatar").src = state.user.avatar || "";
    document.getElementById("navUsername").textContent = `@${state.user.username}`;
  } else {
    openAuthBtn.hidden = false;
    openUploadBtn.hidden = true;
    userPill.hidden = true;
  }
};

const renderVideoCards = (container, videos, emptyMessage) => {
  if (!videos || videos.length === 0) {
    container.innerHTML = `<div class="empty-state">${escapeHtml(emptyMessage)}</div>`;
    return;
  }

  container.innerHTML = videos
    .map(
      (video) => `
      <article class="video-card" data-video-id="${escapeHtml(video._id)}">
        <div class="thumb-wrap">
          <img src="${escapeHtml(video.thumbnail)}" alt="${escapeHtml(video.title)}" loading="lazy" />
          <span class="duration-badge">${formatDuration(video.duration)}</span>
        </div>
        <div class="card-body">
          <img class="avatar-sm" src="${escapeHtml(video.owner?.avatar || "")}" alt="" />
          <div>
            <h3 class="card-title">${escapeHtml(video.title)}</h3>
            <div class="muted">${escapeHtml(video.owner?.fullName || video.owner?.username || "Creator")}</div>
            <div class="muted">${Number(video.views || 0)} views</div>
          </div>
        </div>
      </article>
    `
    )
    .join("");

  container.querySelectorAll(".video-card").forEach((card) => {
    card.addEventListener("click", () => openWatchView(card.dataset.videoId));
  });
};

const loadFeed = async () => {
  const query = document.getElementById("searchInput").value.trim();
  const [sortBy, sortType] = document.getElementById("sortSelect").value.split(":");
  const params = new URLSearchParams({ page: "1", limit: "24", sortBy, sortType });
  if (query) params.set("query", query);

  const grid = document.getElementById("videoGrid");
  const heading = document.getElementById("feedHeading");
  const count = document.getElementById("feedCount");

  heading.textContent = query ? `Results for "${query}"` : "Latest Videos";

  try {
    const res = await api(`/videos?${params.toString()}`);
    const docs = res.data?.docs || [];
    count.textContent = `${res.data?.totalDocs ?? docs.length} videos`;
    renderVideoCards(
      grid,
      docs,
      "No videos published yet. Sign in and upload the first video."
    );
  } catch (err) {
    count.textContent = "";
    renderVideoCards(grid, [], err.message);
  }
};

const openWatchView = async (videoId) => {
  try {
    const res = await api(`/videos/${videoId}`);
    const video = res.data;
    state.currentVideo = video;

    document.getElementById("watchPlayer").src = video.videoFile;
    document.getElementById("watchTitle").textContent = video.title;
    document.getElementById("watchDescription").textContent = video.description;
    document.getElementById("watchViews").textContent = `${video.views || 0} views`;
    document.getElementById("watchChannelAvatar").src = video.owner?.avatar || "";
    document.getElementById("watchChannelName").textContent =
      video.owner?.fullName || video.owner?.username || "Creator";
    document.getElementById("watchSubCount").textContent = `${video.owner?.subscribersCount || 0} subscribers`;

    const likeBtn = document.getElementById("likeVideoBtn");
    likeBtn.textContent = `${video.isLiked ? "Liked" : "Like"} (${video.likesCount || 0})`;

    const subBtn = document.getElementById("subscribeBtn");
    subBtn.textContent = video.owner?.isSubscribed ? "Subscribed" : "Subscribe";

    setActiveView("watch");
    await loadComments(videoId);
  } catch (err) {
    showToast(err.message);
  }
};

const loadComments = async (videoId) => {
  const list = document.getElementById("commentsList");
  try {
    const res = await api(`/comments/${videoId}?limit=30`);
    const docs = res.data?.docs || [];
    if (docs.length === 0) {
      list.innerHTML = `<div class="muted">No comments yet.</div>`;
      return;
    }

    list.innerHTML = docs
      .map((c) => {
        const canDelete = state.user && c.owner?._id === state.user._id;
        return `
          <div class="comment-item">
            <div>
              <strong>@${escapeHtml(c.owner?.username || "user")}</strong>
              <div>${escapeHtml(c.content)}</div>
            </div>
            ${
              canDelete
                ? `<button type="button" class="btn-link" data-delete-comment="${escapeHtml(c._id)}">Delete</button>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    list.querySelectorAll("[data-delete-comment]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api(`/comments/c/${btn.dataset.deleteComment}`, { method: "DELETE" });
          await loadComments(videoId);
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } catch (err) {
    list.innerHTML = `<div class="muted">${escapeHtml(err.message)}</div>`;
  }
};

const loadHistory = async () => {
  const grid = document.getElementById("historyGrid");
  if (!state.user) {
    renderVideoCards(grid, [], "Sign in to see your watch history.");
    return;
  }
  try {
    const res = await api("/users/history");
    renderVideoCards(grid, res.data || [], "You have not watched any videos yet.");
  } catch (err) {
    renderVideoCards(grid, [], err.message);
  }
};

const loadLiked = async () => {
  const grid = document.getElementById("likedGrid");
  if (!state.user) {
    renderVideoCards(grid, [], "Sign in to see your liked videos.");
    return;
  }
  try {
    const res = await api("/likes/videos");
    const videos = (res.data || []).map((item) => item.video).filter(Boolean);
    renderVideoCards(grid, videos, "You have not liked any videos yet.");
  } catch (err) {
    renderVideoCards(grid, [], err.message);
  }
};

const loadStudio = async () => {
  const list = document.getElementById("studioVideos");
  if (!state.user) {
    list.innerHTML = `<div class="empty-state">Sign in to manage your channel and videos.</div>`;
    return;
  }

  try {
    const [statsRes, videosRes] = await Promise.all([
      api("/dashboard/stats"),
      api("/dashboard/videos"),
    ]);

    const stats = statsRes.data || {};
    document.getElementById("statVideos").textContent = stats.totalVideos ?? 0;
    document.getElementById("statViews").textContent = stats.totalViews ?? 0;
    document.getElementById("statSubs").textContent = stats.totalSubscribers ?? 0;
    document.getElementById("statLikes").textContent = stats.totalLikes ?? 0;

    const videos = videosRes.data || [];
    if (videos.length === 0) {
      list.innerHTML = `<div class="empty-state">No uploads yet. Click Upload Video to publish your first video.</div>`;
      return;
    }

    list.innerHTML = videos
      .map(
        (v) => `
        <div class="studio-row">
          <div class="studio-row-left">
            <img src="${escapeHtml(v.thumbnail)}" alt="${escapeHtml(v.title)}" />
            <div>
              <strong>${escapeHtml(v.title)}</strong>
              <div class="muted">${v.views || 0} views &middot; ${v.isPublished ? "Published" : "Unlisted"}</div>
            </div>
          </div>
          <div class="studio-row-actions">
            <button type="button" class="btn btn-secondary" data-toggle-pub="${escapeHtml(v._id)}">
              ${v.isPublished ? "Unpublish" : "Publish"}
            </button>
            <button type="button" class="btn btn-secondary" data-delete-video="${escapeHtml(v._id)}">Delete</button>
          </div>
        </div>
      `
      )
      .join("");

    list.querySelectorAll("[data-toggle-pub]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api(`/videos/toggle/publish/${btn.dataset.togglePub}`, { method: "PATCH" });
          await loadStudio();
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    list.querySelectorAll("[data-delete-video]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api(`/videos/${btn.dataset.deleteVideo}`, { method: "DELETE" });
          showToast("Video deleted");
          await loadStudio();
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } catch (err) {
    list.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
};

const checkSession = async () => {
  try {
    const res = await api("/users/current-user");
    state.user = res.data;
  } catch {
    state.user = null;
  }
  updateAuthUI();
};

const checkHealth = async () => {
  const el = document.getElementById("apiStatus");
  try {
    await api("/healthcheck");
    el.textContent = "API online";
  } catch {
    el.textContent = "API offline";
  }
};

const wireEvents = () => {
  document.getElementById("homeBrand").addEventListener("click", () => {
    setActiveView("home");
    loadFeed();
  });

  document.getElementById("backToFeedBtn").addEventListener("click", () => {
    document.getElementById("watchPlayer").pause();
    setActiveView("home");
    loadFeed();
  });

  document.querySelectorAll(".side-link").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.view;
      setActiveView(view);
      if (view === "home") loadFeed();
      if (view === "history") loadHistory();
      if (view === "liked") loadLiked();
      if (view === "studio") loadStudio();
    });
  });

  document.getElementById("searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    setActiveView("home");
    loadFeed();
  });

  document.getElementById("sortSelect").addEventListener("change", () => {
    setActiveView("home");
    loadFeed();
  });

  document.getElementById("openAuthBtn").addEventListener("click", () => {
    document.getElementById("authModal").hidden = false;
  });

  const openUpload = () => {
    if (!state.user) {
      document.getElementById("authModal").hidden = false;
      return;
    }
    document.getElementById("uploadModal").hidden = false;
  };
  document.getElementById("openUploadBtn").addEventListener("click", openUpload);
  document.getElementById("studioUploadBtn").addEventListener("click", openUpload);

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeModal).hidden = true;
    });
  });

  document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      const mode = tab.dataset.authTab;
      document.querySelectorAll("[data-auth-tab]").forEach((t) => {
        t.classList.toggle("active", t === tab);
      });
      document.getElementById("loginForm").hidden = mode !== "login";
      document.getElementById("registerForm").hidden = mode !== "register";
    });
  });

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const identifier = String(form.get("identifier") || "").trim();
    const password = String(form.get("password") || "");
    const body = identifier.includes("@")
      ? { email: identifier, password }
      : { username: identifier, password };

    try {
      const res = await api("/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      state.user = res.data?.user || null;
      updateAuthUI();
      document.getElementById("authModal").hidden = true;
      e.target.reset();
      showToast("Signed in successfully");
      loadFeed();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      await api("/users/register", {
        method: "POST",
        body: formData,
      });
      showToast("Account created. Sign in with your credentials.");
      document.querySelector('[data-auth-tab="login"]').click();
      e.target.reset();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    try {
      await api("/users/logout", { method: "POST" });
    } catch {
      // clear local state even if session expired
    }
    state.user = null;
    updateAuthUI();
    showToast("Logged out");
    setActiveView("home");
    loadFeed();
  });

  document.getElementById("uploadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("uploadSubmitBtn");
    btn.disabled = true;
    btn.textContent = "Uploading...";
    try {
      const formData = new FormData(e.target);
      await api("/videos", {
        method: "POST",
        body: formData,
      });
      document.getElementById("uploadModal").hidden = true;
      e.target.reset();
      showToast("Video published");
      setActiveView("home");
      await loadFeed();
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Publish Video";
    }
  });

  document.getElementById("likeVideoBtn").addEventListener("click", async () => {
    if (!state.currentVideo) return;
    if (!state.user) {
      document.getElementById("authModal").hidden = false;
      return;
    }
    try {
      await api(`/likes/toggle/v/${state.currentVideo._id}`, { method: "POST" });
      await openWatchView(state.currentVideo._id);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("subscribeBtn").addEventListener("click", async () => {
    if (!state.currentVideo?.owner?._id) return;
    if (!state.user) {
      document.getElementById("authModal").hidden = false;
      return;
    }
    try {
      await api(`/subscriptions/c/${state.currentVideo.owner._id}`, { method: "POST" });
      await openWatchView(state.currentVideo._id);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("commentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.currentVideo) return;
    if (!state.user) {
      document.getElementById("authModal").hidden = false;
      return;
    }
    const input = document.getElementById("commentInput");
    const content = input.value.trim();
    if (!content) return;
    try {
      await api(`/comments/${state.currentVideo._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      input.value = "";
      await loadComments(state.currentVideo._id);
    } catch (err) {
      showToast(err.message);
    }
  });
};

const init = async () => {
  wireEvents();
  await Promise.all([checkHealth(), checkSession()]);
  await loadFeed();
};

init();
