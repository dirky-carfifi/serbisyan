// Initialize data in localStorage if not exists
function initializeStorage() {
  if (!localStorage.getItem("announcements")) {
    localStorage.setItem("announcements", JSON.stringify(sampleAnnouncements));
  }

  if (!localStorage.getItem("requests")) {
    localStorage.setItem("requests", JSON.stringify([]));
  }
}

// Sample data for announcements
const sampleAnnouncements = [
  {
    id: 1,
    title: "Barangay General Assembly",
    date: "2023-08-15",
    content:
      "All residents are invited to attend the quarterly general assembly meeting at the barangay hall. Important community matters will be discussed.",
    time: "9:00 AM - 12:00 PM",
    location: "Barangay Covered Court",
  },
  {
    id: 2,
    title: "Medical Mission",
    date: "2023-08-20",
    content:
      "Free medical check-up, dental services, and medicines for all residents. Sponsored by the City Health Office in partnership with local NGOs.",
    time: "8:00 AM - 4:00 PM",
    location: "Barangay Health Center",
  },
  {
    id: 3,
    title: "Clean-Up Drive",
    date: "2023-08-28",
    content:
      "Help keep our barangay clean! Volunteers needed for the monthly clean-up drive. Gloves and garbage bags will be provided.",
    time: "6:00 AM - 9:00 AM",
    location: "Barangay Hall",
  },
  {
    id: 4,
    title: "Livelihood Training",
    date: "2023-09-05",
    content:
      "Free skills training on soap making and candle making. Limited slots available. Register at the barangay hall.",
    time: "1:00 PM - 4:00 PM",
    location: "Barangay Livelihood Center",
  },
  {
    id: 5,
    title: "Blood Donation Drive",
    date: "2023-09-12",
    content:
      "Help save lives by donating blood. Donors will receive snacks and a certificate of appreciation.",
    time: "8:00 AM - 3:00 PM",
    location: "Barangay Covered Court",
  },
  {
    id: 6,
    title: "Senior Citizens Meeting",
    date: "2023-09-18",
    content:
      "Monthly meeting for senior citizens. Discussion on benefits and upcoming activities.",
    time: "9:00 AM - 11:00 AM",
    location: "Barangay Hall",
  },
];

// DOM elements
const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".nav-link");
const requestBtns = document.querySelectorAll(".request-btn");
const modals = document.querySelectorAll(".modal");
const closeModalBtns = document.querySelectorAll(".close-modal");
const requestForm = document.getElementById("document-request-form");
const adminLoginBtn = document.getElementById("admin-login-btn");
const adminDashboard = document.getElementById("admin-dashboard");
const adminTabs = document.querySelectorAll(".admin-tab");
const tabContents = document.querySelectorAll(".tab-content");
const publishBtn = document.getElementById("publish-announcement");
const logoutBtn = document.getElementById("logout-btn");
const toast = document.getElementById("toast");

// --- API helpers ---
const api = {
  get: async (path) => {
    try {
      const response = await fetch(path);
      if (!response.ok)
        throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error("API GET Error:", error);
      showToast("Failed to fetch data. Using local storage.", "error");
      // Fallback to localStorage
      if (path === "/api/announcements") {
        return JSON.parse(localStorage.getItem("announcements")) || [];
      } else if (path === "/api/requests") {
        return JSON.parse(localStorage.getItem("requests")) || [];
      }
      return [];
    }
  },

  post: async (path, body) => {
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok)
        throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();

      // Also store in localStorage as backup
      if (path === "/api/requests") {
        const requests = JSON.parse(localStorage.getItem("requests")) || [];
        requests.push({
          ...body,
          id: result.id || Date.now(),
          date: new Date().toISOString(),
          status: "pending",
        });
        localStorage.setItem("requests", JSON.stringify(requests));
      } else if (path === "/api/announcements") {
        const announcements =
          JSON.parse(localStorage.getItem("announcements")) || [];
        announcements.unshift({ ...body, id: result.id || Date.now() });
        localStorage.setItem("announcements", JSON.stringify(announcements));
      }

      return result;
    } catch (error) {
      console.error("API POST Error:", error);
      showToast("Failed to connect to server. Data saved locally.", "error");

      // Fallback to localStorage
      if (path === "/api/requests") {
        const requests = JSON.parse(localStorage.getItem("requests")) || [];
        const newRequest = {
          id: Date.now(),
          ...body,
          date: new Date().toISOString(),
          status: "pending",
        };
        requests.push(newRequest);
        localStorage.setItem("requests", JSON.stringify(requests));
        return newRequest;
      } else if (path === "/api/announcements") {
        const announcements =
          JSON.parse(localStorage.getItem("announcements")) || [];
        const newAnnouncement = {
          id: Date.now(),
          ...body,
        };
        announcements.unshift(newAnnouncement);
        localStorage.setItem("announcements", JSON.stringify(announcements));
        return newAnnouncement;
      }

      return null;
    }
  },

  patch: async (path, body) => {
    try {
      const response = await fetch(path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok)
        throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();

      // Also update localStorage
      if (path.startsWith("/api/requests/")) {
        const requestId = path.split("/").pop();
        const requests = JSON.parse(localStorage.getItem("requests")) || [];
        const requestIndex = requests.findIndex((r) => r.id == requestId);
        if (requestIndex !== -1) {
          requests[requestIndex].status = body.status;
          localStorage.setItem("requests", JSON.stringify(requests));
        }
      }

      return result;
    } catch (error) {
      console.error("API PATCH Error:", error);
      showToast("Failed to update. Changes saved locally.", "error");

      // Fallback to localStorage
      if (path.startsWith("/api/requests/")) {
        const requestId = path.split("/").pop();
        const requests = JSON.parse(localStorage.getItem("requests")) || [];
        const requestIndex = requests.findIndex((r) => r.id == requestId);
        if (requestIndex !== -1) {
          requests[requestIndex].status = body.status;
          localStorage.setItem("requests", JSON.stringify(requests));
          return requests[requestIndex];
        }
      }

      return null;
    }
  },

  delete: async (path) => {
    try {
      const response = await fetch(path, {
        method: "DELETE",
      });
      if (!response.ok)
        throw new Error(`HTTP error! status: ${response.status}`);

      // Also remove from localStorage
      if (path.startsWith("/api/announcements/")) {
        const announcementId = path.split("/").pop();
        const announcements =
          JSON.parse(localStorage.getItem("announcements")) || [];
        const updated = announcements.filter((a) => a.id != announcementId);
        localStorage.setItem("announcements", JSON.stringify(updated));
      }

      return await response.json();
    } catch (error) {
      console.error("API DELETE Error:", error);
      showToast("Failed to delete. Removed locally.", "error");

      // Fallback to localStorage
      if (path.startsWith("/api/announcements/")) {
        const announcementId = path.split("/").pop();
        const announcements =
          JSON.parse(localStorage.getItem("announcements")) || [];
        const updated = announcements.filter((a) => a.id != announcementId);
        localStorage.setItem("announcements", JSON.stringify(updated));
      }

      return { success: true };
    }
  },
};

// Connect to socket.io if available
let socket = null;
if (typeof io !== "undefined") {
  socket = io();

  // Listen for real-time updates from server
  socket.on("new-announcement", (data) => {
    // Update localStorage
    const announcements =
      JSON.parse(localStorage.getItem("announcements")) || [];
    announcements.unshift(data);
    localStorage.setItem("announcements", JSON.stringify(announcements));

    // Refresh UI
    loadAnnouncements("home");
    loadAnnouncements("announcements");
    if (
      document.getElementById("admin-dashboard").classList.contains("active")
    ) {
      loadAdminAnnouncements();
    }

    showToast("New announcement published!", "success");
  });

  socket.on("request-update", (data) => {
    // Update localStorage
    const requests = JSON.parse(localStorage.getItem("requests")) || [];
    const requestIndex = requests.findIndex((r) => r.id === data.id);

    if (requestIndex !== -1) {
      requests[requestIndex] = data;
    } else {
      requests.push(data);
    }
    localStorage.setItem("requests", JSON.stringify(requests));

    // Refresh UI if on admin page
    if (
      document.getElementById("admin-dashboard").classList.contains("active")
    ) {
      loadRequests();
    }
  });
}

// Initialize storage
initializeStorage();

// Navigation
navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const pageId = link.getAttribute("data-page");

    // Update active nav link
    navLinks.forEach((nav) => nav.classList.remove("active"));
    link.classList.add("active");

    // Show selected page
    pages.forEach((page) => page.classList.remove("active"));
    if (pageId === "admin") {
      document.getElementById("admin-login").classList.add("active");
    } else {
      document.getElementById(pageId).classList.add("active");
    }

    // Load data for specific pages
    if (pageId === "home" || pageId === "announcements") {
      loadAnnouncements(pageId);
    } else if (pageId === "admin") {
      // Clear login fields
      document.getElementById("admin-username").value = "";
      document.getElementById("admin-password").value = "";
      document.getElementById("login-message").textContent = "";
    }
  });
});

// Footer links navigation
document.querySelectorAll(".footer-links a").forEach((link) => {
  link.addEventListener("click", (e) => {
    if (link.getAttribute("data-page")) {
      e.preventDefault();
      const pageId = link.getAttribute("data-page");

      // Update active nav link
      navLinks.forEach((nav) => {
        nav.classList.remove("active");
        if (nav.getAttribute("data-page") === pageId) {
          nav.classList.add("active");
        }
      });

      // Show selected page
      pages.forEach((page) => page.classList.remove("active"));
      document.getElementById(pageId).classList.add("active");

      // Load data for specific pages
      if (pageId === "home" || pageId === "announcements") {
        loadAnnouncements(pageId);
      }
    }
  });
});

// Form request buttons
requestBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const formType = btn.getAttribute("data-form");
    document.getElementById(
      "modal-title"
    ).innerHTML = `<i class="fas fa-file-alt"></i> Request ${formType}`;
    document.getElementById("request-type").value = formType;
    showModal("request-modal");
  });
});

// Close modals
closeModalBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    modals.forEach((modal) => (modal.style.display = "none"));
  });
});

// Close modal when clicking outside
window.addEventListener("click", (e) => {
  modals.forEach((modal) => {
    if (e.target === modal) {
      modal.style.display = "none";
    }
  });
});

// Show modal function
function showModal(modalId) {
  modals.forEach((modal) => (modal.style.display = "none"));
  document.getElementById(modalId).style.display = "flex";
}

// Validate form
function validateForm(formData) {
  let isValid = true;

  // Clear previous errors
  document.querySelectorAll(".error-message").forEach((el) => {
    el.style.display = "none";
  });

  // Validate full name
  if (!formData.fullName.trim()) {
    showError("full-name-error", "Full name is required");
    isValid = false;
  }

  // Validate address
  if (!formData.address.trim()) {
    showError("address-error", "Address is required");
    isValid = false;
  }

  // Validate contact
  if (!formData.contact.trim()) {
    showError("contact-error", "Contact number is required");
    isValid = false;
  } else if (!/^\d{11}$/.test(formData.contact)) {
    showError("contact-error", "Please enter a valid 11-digit contact number");
    isValid = false;
  }

  // Validate email if provided
  if (formData.email && !/^\S+@\S+\.\S+$/.test(formData.email)) {
    showError("email-error", "Please enter a valid email address");
    isValid = false;
  }

  // Validate purpose
  if (!formData.purpose.trim()) {
    showError("purpose-error", "Purpose is required");
    isValid = false;
  }

  return isValid;
}

function showError(elementId, message) {
  const errorElement = document.getElementById(elementId);
  errorElement.textContent = message;
  errorElement.style.display = "block";
}

// Submit request form
requestForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = {
    fullName: document.getElementById("full-name").value,
    address: document.getElementById("address").value,
    contact: document.getElementById("contact").value,
    email: document.getElementById("email").value,
    purpose: document.getElementById("purpose").value,
    documentType: document.getElementById("request-type").value,
  };

  if (!validateForm(formData)) return;

  try {
    // Send to server
    await api.post("/api/requests", formData);

    // Show success toast
    showToast("Your request has been submitted successfully!", "success");

    // Close modal and reset form
    document.getElementById("request-modal").style.display = "none";
    requestForm.reset();

    // Emit socket event if available
    if (socket) {
      socket.emit("new-request", formData);
    }
  } catch (error) {
    showToast("Error submitting request. Please try again.", "error");
  }
});

// Admin login
adminLoginBtn.addEventListener("click", async () => {
  const username = document.getElementById("admin-username").value;
  const password = document.getElementById("admin-password").value;
  const messageEl = document.getElementById("login-message");

  // Clear previous errors
  document.getElementById("username-error").style.display = "none";
  document.getElementById("password-error").style.display = "none";

  let isValid = true;

  if (!username) {
    showError("username-error", "Username is required");
    isValid = false;
  }

  if (!password) {
    showError("password-error", "Password is required");
    isValid = false;
  }

  if (!isValid) return;

  try {
    // Send login request to server
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      const result = await response.json();

      // Successful login
      pages.forEach((page) => page.classList.remove("active"));
      adminDashboard.classList.add("active");

      // Set admin nav as active
      navLinks.forEach((nav) => nav.classList.remove("active"));
      document.querySelector('[data-page="admin"]').classList.add("active");

      // Load admin data
      loadRequests();
      loadAdminAnnouncements();
    } else {
      messageEl.textContent = "Invalid username or password";
    }
  } catch (error) {
    // Fallback to client-side authentication
    if (username === "admin" && password === "1234") {
      // Successful login
      pages.forEach((page) => page.classList.remove("active"));
      adminDashboard.classList.add("active");

      // Set admin nav as active
      navLinks.forEach((nav) => nav.classList.remove("active"));
      document.querySelector('[data-page="admin"]').classList.add("active");

      // Load admin data
      loadRequests();
      loadAdminAnnouncements();
    } else {
      messageEl.textContent = "Invalid username or password";
    }
  }
});

// Logout button
logoutBtn.addEventListener("click", () => {
  pages.forEach((page) => page.classList.remove("active"));
  document.getElementById("admin-login").classList.add("active");
  navLinks.forEach((nav) => nav.classList.remove("active"));
  document.querySelector('[data-page="admin"]').classList.remove("active");
});

// Admin tabs
adminTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const tabId = tab.getAttribute("data-tab");

    // Update active tab
    adminTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    // Show selected tab content
    tabContents.forEach((content) => content.classList.remove("active"));
    document.getElementById(`${tabId}-tab`).classList.add("active");
  });
});

// Publish new announcement
publishBtn.addEventListener("click", async function () {
  const title = document.getElementById("announcement-title").value.trim();
  const date = document.getElementById("announcement-date").value;
  const content = document.getElementById("announcement-content").value.trim();
  const time = document.getElementById("announcement-time").value;
  const location = document
    .getElementById("announcement-location")
    .value.trim();

  let isValid = true;

  // Reset errors
  document.getElementById("title-error").style.display = "none";
  document.getElementById("date-error").style.display = "none";
  document.getElementById("content-error").style.display = "none";
  document.getElementById("time-error").style.display = "none";
  document.getElementById("location-error").style.display = "none";

  // Validate
  if (!title) {
    document.getElementById("title-error").textContent = "Title is required.";
    document.getElementById("title-error").style.display = "block";
    isValid = false;
  }
  if (!date) {
    document.getElementById("date-error").textContent = "Date is required.";
    document.getElementById("date-error").style.display = "block";
    isValid = false;
  }
  if (!content) {
    document.getElementById("content-error").textContent =
      "Content is required.";
    document.getElementById("content-error").style.display = "block";
    isValid = false;
  }
  if (!time) {
    document.getElementById("time-error").textContent = "Time is required.";
    document.getElementById("time-error").style.display = "block";
    isValid = false;
  }
  if (!location) {
    document.getElementById("location-error").textContent =
      "Location is required.";
    document.getElementById("location-error").style.display = "block";
    isValid = false;
  }

  if (!isValid) return; // stop if invalid

  // Create announcement object
  const announcement = {
    title,
    date,
    content,
    time,
    location,
  };

  try {
    // Send to server
    await api.post("/api/announcements", announcement);

    // Clear form
    document.getElementById("announcement-title").value = "";
    document.getElementById("announcement-date").value = "";
    document.getElementById("announcement-content").value = "";
    document.getElementById("announcement-time").value = "";
    document.getElementById("announcement-location").value = "";

    // Refresh announcements
    loadAdminAnnouncements();
    loadAnnouncements("announcements");
    loadAnnouncements("home");

    showToast("Announcement published successfully!", "success");

    // Emit socket event if available
    if (socket) {
      socket.emit("new-announcement", announcement);
    }
  } catch (error) {
    showToast("Error publishing announcement. Please try again.", "error");
  }
});

// Load announcements for public view
async function loadAnnouncements(pageId = "home") {
  const container = document.querySelector(`#${pageId} .announcements-grid`);
  if (!container) return;

  container.innerHTML = "";
  const announcements = await api.get("/api/announcements");

  // For home page, show only first 3 announcements
  const displayAnnouncements =
    pageId === "home" ? announcements.slice(0, 3) : announcements;

  if (displayAnnouncements.length === 0) {
    container.innerHTML = `<div class="no-data">No announcements available</div>`;
    return;
  }

  displayAnnouncements.forEach((announcement) => {
    const formattedDate = formatDate(announcement.date);

    container.innerHTML += `
      <div class="announcement-card">
        <div class="announcement-header">
          <div class="announcement-date">${formattedDate}</div>
          <div class="announcement-title">${announcement.title}</div>
        </div>
        <div class="announcement-body">
          <p class="announcement-description">${announcement.content}</p>
          <p><strong><i class="fas fa-clock"></i> Time:</strong> ${announcement.time}</p>
          <p><strong><i class="fas fa-map-marker-alt"></i> Location:</strong> ${announcement.location}</p>
        </div>
      </div>
    `;
  });
}

// Load existing announcements in admin view
async function loadAdminAnnouncements() {
  const container = document.getElementById("admin-announcements");
  if (!container) return;

  container.innerHTML = "";
  const announcements = await api.get("/api/announcements");

  if (announcements.length === 0) {
    container.innerHTML = `<div class="no-data">No announcements available</div>`;
    return;
  }

  announcements.forEach((announcement) => {
    const formattedDate = formatDate(announcement.date);

    container.innerHTML += `
      <div class="announcement-card" data-id="${announcement.id}">
        <div class="announcement-header">
          <div class="announcement-date">${formattedDate}</div>
          <div class="announcement-title">${announcement.title}</div>
        </div>
        <div class="announcement-body">
          <p>${announcement.content}</p>
          <p><strong><i class="fas fa-clock"></i> Time:</strong> ${announcement.time}</p>
          <p><strong><i class="fas fa-map-marker-alt"></i> Location:</strong> ${announcement.location}</p>
          <div class="action-buttons">
            <button class="btn btn-small edit-announcement"><i class="fas fa-edit"></i> Edit</button>
            <button class="btn btn-small btn-error delete-announcement"><i class="fas fa-trash"></i> Delete</button>
          </div>
        </div>
      </div>
    `;
  });

  // Add event listeners for delete buttons
  document.querySelectorAll(".delete-announcement").forEach((btn) => {
    btn.addEventListener("click", function () {
      const announcementId =
        this.closest(".announcement-card").getAttribute("data-id");
      deleteAnnouncement(announcementId);
    });
  });
}

// Delete announcement
async function deleteAnnouncement(id) {
  if (!confirm("Are you sure you want to delete this announcement?")) return;

  try {
    await api.delete(`/api/announcements/${id}`);

    loadAdminAnnouncements();
    loadAnnouncements("announcements");
    loadAnnouncements("home");

    showToast("Announcement deleted successfully!", "success");
  } catch (error) {
    showToast("Error deleting announcement. Please try again.", "error");
  }
}

// Load requests for admin
async function loadRequests() {
  const tbody = document.getElementById("requests-body");
  if (!tbody) return;

  tbody.innerHTML = "";
  const requests = await api.get("/api/requests");

  if (!requests.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="no-data">No requests available</td></tr>`;
    return;
  }

  requests.forEach((req) => {
    const formattedDate = formatDate(req.date);
    const statusClass = `status-${req.status}`;
    const statusText = req.status.charAt(0).toUpperCase() + req.status.slice(1);

    tbody.innerHTML += `
      <tr>
        <td>${req.id}</td>
        <td>${req.fullName}</td>
        <td>${req.documentType}</td>
        <td>${formattedDate}</td>
        <td class="${statusClass}">${statusText}</td>
        <td>
          <button class="btn btn-small view-request" data-id="${req.id}"><i class="fas fa-eye"></i> View</button>
        </td>
      </tr>`;
  });

  document.querySelectorAll(".view-request").forEach((btn) => {
    btn.addEventListener("click", function () {
      const requestId = this.getAttribute("data-id");
      viewRequestDetails(requestId);
    });
  });
}

// View request details
async function viewRequestDetails(id) {
  try {
    // Try to get from server first
    const requests = await api.get("/api/requests");
    const request = requests.find((r) => r.id == id);

    if (!request) {
      showToast("Request not found", "error");
      return;
    }

    const formattedDate = formatDate(request.date);

    document.getElementById(
      "request-details-title"
    ).innerHTML = `<i class="fas fa-info-circle"></i> Request #${id}`;

    document.getElementById("request-details-content").innerHTML = `
      <div class="form-group">
        <label><i class="fas fa-file-alt"></i> Document Type</label>
        <p>${request.documentType}</p>
      </div>
      
      <div class="form-group">
        <label><i class="fas fa-user"></i> Full Name</label>
        <p>${request.fullName}</p>
      </div>
      
      <div class="form-group">
        <label><i class="fas fa-map-marker-alt"></i> Address</label>
        <p>${request.address}</p>
      </div>
      
      <div class="form-group">
        <label><i class="fas fa-phone"></i> Contact Number</label>
        <p>${request.contact}</p>
      </div>
      
      <div class="form-group">
        <label><i class="fas fa-envelope"></i> Email</label>
        <p>${request.email || "N/A"}</p>
      </div>
      
      <div class="form-group">
        <label><i class="fas fa-question-circle"></i> Purpose</label>
        <p>${request.purpose}</p>
      </div>
      
      <div class="form-group">
        <label><i class="fas fa-calendar"></i> Date Requested</label>
        <p>${formattedDate}</p>
      </div>
      
      <div class="form-group">
        <label><i class="fas fa-check-circle"></i> Status</label>
        <p class="status-${request.status}">${
      request.status.charAt(0).toUpperCase() + request.status.slice(1)
    }</p>
      </div>
      
      <div class="action-buttons">
        <button class="btn btn-success" id="approve-btn"><i class="fas fa-check"></i> Approve</button>
        <button class="btn btn-error" id="reject-btn"><i class="fas fa-times"></i> Reject</button>
      </div>
    `;

    // Add event listeners for action buttons
    document.getElementById("approve-btn")?.addEventListener("click", () => {
      updateRequestStatus(id, "approved");
    });

    document.getElementById("reject-btn")?.addEventListener("click", () => {
      updateRequestStatus(id, "rejected");
    });

    showModal("request-details-modal");
  } catch (error) {
    showToast("Error loading request details", "error");
  }
}

// Update request status
async function updateRequestStatus(id, status) {
  try {
    await api.patch(`/api/requests/${id}`, { status });

    loadRequests();
    document.getElementById("request-details-modal").style.display = "none";
    showToast(`Request ${status} successfully!`, "success");

    // Emit socket event if available
    if (socket) {
      socket.emit("request-update", { id, status });
    }
  } catch (error) {
    showToast("Error updating request status", "error");
  }
}

// Helper function to format dates
function formatDate(dateString) {
  const options = { year: "numeric", month: "long", day: "numeric" };
  return new Date(dateString).toLocaleDateString(undefined, options);
}

// Show toast notification
function showToast(message, type = "success") {
  const icon = type === "success" ? "fa-check-circle" : "fa-exclamation-circle";
  toast.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
  toast.className = "toast";
  if (type === "error") toast.classList.add("error");
  toast.style.display = "flex";

  // Hide after 3 seconds
  setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}

// Initialize the page
document.addEventListener("DOMContentLoaded", () => {
  loadAnnouncements("home");
});
