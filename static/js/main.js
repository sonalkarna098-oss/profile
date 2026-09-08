document.addEventListener("DOMContentLoaded", () => {
  // -------------------------------------------------------------
  // 1. Live Indian Standard Time (IST) Clock
  // -------------------------------------------------------------
  const clockEl = document.getElementById("live-ist-clock");
  function tickClock() {
    if (!clockEl) return;
    const opts = { timeZone: "Asia/Kolkata", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" };
    clockEl.textContent = new Intl.DateTimeFormat([], opts).format(new Date()) + " IST";
  }
  setInterval(tickClock, 1000);
  tickClock();

  // -------------------------------------------------------------
  // 2. Interactive Expanding Card Carousel Engine (Data-Driven)
  // -------------------------------------------------------------
  const sliderTrack = document.getElementById("slider-track");
  const nextBtn = document.getElementById("next-btn");
  const prevBtn = document.getElementById("prev-btn");
  const navBtns = document.querySelectorAll(".nav-link-btn");

  let isSliding = false;
  // Slides are tracked by a stable content key (data-section), never by
  // DOM position — position shifts every time moveNext/movePrev rotates
  // the track, so indexing by position was the source of "random slide"
  // jumps whenever a nav button assumed a fixed numeric slot.
  let currentSectionKey = null;
  const SLIDE_DEBOUNCE = 750;

  function syncNavButtons() {
    navBtns.forEach((btn) => {
      const key = btn.getAttribute("data-target");
      btn.classList.toggle("active", !!key && key === currentSectionKey);
    });
  }

  // Read the active section from the slide that is actually on display.
  // Per style.css, .slide-item:nth-child(2) is the only slot with
  // .slide-content switched on (nth-child(1) is the outgoing crossfade
  // layer underneath) — so slot index 1 (0-based), not the front child,
  // is the "currently shown" slide.
  function updateActiveIndexFromDOM() {
    const visibleItem = sliderTrack ? sliderTrack.children[1] : null;
    if (visibleItem) {
      const key = visibleItem.getAttribute("data-section");
      if (key) currentSectionKey = key;
    }
    syncNavButtons();
  }

  function moveNext() {
    if (isSliding || !sliderTrack) return;
    isSliding = true;

    sliderTrack.appendChild(sliderTrack.firstElementChild);
    updateActiveIndexFromDOM();

    setTimeout(() => {
      isSliding = false;
    }, SLIDE_DEBOUNCE);
  }

  function movePrev() {
    if (isSliding || !sliderTrack) return;
    isSliding = true;

    sliderTrack.prepend(sliderTrack.lastElementChild);
    updateActiveIndexFromDOM();

    setTimeout(() => {
      isSliding = false;
    }, SLIDE_DEBOUNCE);
  }

  if (nextBtn) nextBtn.addEventListener("click", moveNext);
  if (prevBtn) prevBtn.addEventListener("click", movePrev);

  // Mobile hamburger menu
  const navToggle = document.getElementById("nav-toggle");
  const navLinksList = document.getElementById("nav-links");

  function closeMobileNav() {
    if (!navToggle || !navLinksList) return;
    navToggle.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navLinksList.classList.remove("open");
  }

  if (navToggle && navLinksList) {
    navToggle.addEventListener("click", () => {
      const isOpen = navLinksList.classList.toggle("open");
      navToggle.classList.toggle("open", isOpen);
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinksList.addEventListener("click", (e) => {
      if (e.target.closest(".nav-link-btn")) closeMobileNav();
    });
  }

  // -------------------------------------------------------------
  // Bulletproof Slide Jumper
  // -------------------------------------------------------------
  // Targets a slide by its stable data-section key (e.g. "home", "project").
  // Important: the slide that's actually visible (content + top art) lives
  // in slot index 1 (nth-child(2) in CSS), not slot 0 — slot 0 is the
  // outgoing layer during the crossfade. So we rotate until the target
  // sits in slot 1, not slot 0, or every jump lands one slide early.
  window.goToSlide = function(targetKey) {
    if (!sliderTrack || isSliding) return;

    const targetItem = sliderTrack.querySelector(`.slide-item[data-section="${targetKey}"]`);
    if (!targetItem) return;

    if (sliderTrack.children[1] === targetItem) {
      currentSectionKey = targetKey;
      syncNavButtons();
      return;
    }

    isSliding = true;
    currentSectionKey = targetKey;

    // Rotate elements until the targeted card sits in the visible slot (index 1)
    while (sliderTrack.children[1] !== targetItem) {
      sliderTrack.appendChild(sliderTrack.firstElementChild);
    }

    syncNavButtons();

    setTimeout(() => {
      isSliding = false;
    }, SLIDE_DEBOUNCE);
  };

  // Wire up any element carrying [data-target="sectionKey"] — nav links,
  // the logo, and in-slide call-to-action buttons like "View Production
  // Work" all use this attribute now. Checking it before the thumbnail
  // delegation below means an in-slide button's own target always wins
  // over "whatever slide it happens to be sitting inside."
  document.addEventListener("click", (e) => {
    const targetEl = e.target.closest("[data-target]");
    if (!targetEl) return;
    e.preventDefault();
    window.goToSlide(targetEl.getAttribute("data-target"));
    closeMobileNav();
  });

  // Thumbnail Queue Click Interactions — clicking one of the small queued
  // preview cards jumps straight to it. Skip clicks already handled by a
  // [data-target] control above (e.g. a button inside the active slide).
  if (sliderTrack) {
    sliderTrack.addEventListener("click", (e) => {
      if (e.target.closest("[data-target]")) return;
      const clickedCard = e.target.closest(".slide-item");
      if (!clickedCard || isSliding) return;

      const targetKey = clickedCard.getAttribute("data-section");
      if (targetKey) {
        window.goToSlide(targetKey);
      }
    });
  }

  // Force-align the carousel on load: rotate the intended landing section
  // (Home) into the visible slot regardless of what order the slides
  // happen to be written in the HTML. Without this, reordering the
  // markup (as happened here — Home moved from slide 2 to slide 1) desyncs
  // "what's visible" from "what the nav highlights" all over again.
  if (sliderTrack) {
    sliderTrack.classList.add("no-anim");
    window.goToSlide("home");
    void sliderTrack.offsetWidth; // force reflow before re-enabling transitions
    sliderTrack.classList.remove("no-anim");
  } else {
    updateActiveIndexFromDOM();
  }

  // -------------------------------------------------------------
  // 2b. Scroll Reveal for Secondary Sections
  // -------------------------------------------------------------
  const revealTargets = document.querySelectorAll(".reveal-up");
  if (revealTargets.length && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    revealTargets.forEach(el => revealObserver.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add("is-visible"));
  }

  // -------------------------------------------------------------
  // 3. Telemetry: Dynamic GitHub API Synchronization
  // -------------------------------------------------------------
  const reposContainer = document.getElementById("github-repos-container");
  const metaRepos = document.getElementById("meta-repos");
  const metaFollowers = document.getElementById("meta-followers");
  const apiStatus = document.getElementById("api-status-badge");

  async function fetchDeveloperData() {
    try {
      const res = await fetch("/api/github-profile");
      const payload = await res.json();

      if (payload.success) {
        if (apiStatus) {
          apiStatus.textContent = "Active (Connected)";
          apiStatus.style.color = "#27ae60";
        }

        if (metaRepos) metaRepos.textContent = payload.profile.public_repos || "30+";
        if (metaFollowers) metaFollowers.textContent = payload.profile.followers;

        if (reposContainer && payload.repos.length > 0) {
          reposContainer.innerHTML = "";
          payload.repos.forEach(repo => {
            const card = document.createElement("div");
            card.className = "repo-card";

            const link = document.createElement("a");
            link.href = repo.html_url || "#";
            link.target = "_blank";
            link.rel = "noopener";
            link.textContent = repo.name || "Untitled repository";

            const desc = document.createElement("p");
            desc.textContent = repo.description || "No description provided.";

            const meta = document.createElement("div");
            meta.className = "repo-meta";
            meta.innerHTML = `
              <span>● ${repo.language || "Unknown"}</span>
              <span>★ ${repo.stars ?? 0}</span>
              <span>Updated: ${repo.updated_at || "—"}</span>
            `;

            card.append(link, desc, meta);
            reposContainer.appendChild(card);
          });
        }
      } else {
        throw new Error(payload.error || "Failed API status");
      }
    } catch (err) {
      if (apiStatus) {
        apiStatus.textContent = "Offline (Cached)";
        apiStatus.style.color = "#c89666";
      }
      if (reposContainer) {
        reposContainer.innerHTML = `<div class="terminal-loader">Static telemetry active — unable to reach GitHub endpoints right now.</div>`;
      }
    }
  }
  fetchDeveloperData();

  // -------------------------------------------------------------
  // 4. Contact Form Transmission & Toast Handling
  // -------------------------------------------------------------
  const contactForm = document.getElementById("contact-form");
  const toast = document.getElementById("toast");

  window.displayToast = function(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3600);
  };

  if (contactForm) {
    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const submitBtnDefaultText = submitBtn ? submitBtn.textContent : "";

    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById("form-name").value,
        email: document.getElementById("form-email").value,
        message: document.getElementById("form-message").value
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute("aria-busy", "true");
        submitBtn.textContent = "Transmitting...";
      }

      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const result = await response.json();
        window.displayToast(result.message || (response.ok ? "Message sent." : "Something went wrong."));
        if (response.ok) contactForm.reset();
      } catch (err) {
        window.displayToast("Transmission failure. Check telemetry connection.");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute("aria-busy");
          submitBtn.textContent = submitBtnDefaultText;
        }
      }
    });
  }
});

// -------------------------------------------------------------
// Projects Modal Dashboard Controls
// -------------------------------------------------------------
function openProjectsModal() {
  const modal = document.getElementById('projects-modal');
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

function closeProjectsModal() {
  const modal = document.getElementById('projects-modal');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
  }
}

window.addEventListener('click', function(event) {
  const modal = document.getElementById('projects-modal');
  if (event.target === modal) {
    closeProjectsModal();
  }
});