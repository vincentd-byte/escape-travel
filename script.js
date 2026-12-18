import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAqpK8uHioosrOstW3rixs5STSmLr8qMP4",
  authDomain: "escape-travel-94285.firebaseapp.com",
  databaseURL: "https://escape-travel-94285-default-rtdb.firebaseio.com",
  projectId: "escape-travel-94285",
  storageBucket: "escape-travel-94285.firebasestorage.app",
  messagingSenderId: "614203361436",
  appId: "1:614203361436:web:d1cba8ae2a576e8de48559",
  measurementId: "G-95ZVRW51LE"
};

const sampleDestinations = [
  { id: "bali", name: "Bali", country: "Indonesia", category: "Tropical", description: "Discover beautiful beaches, tropical forests and peaceful island escapes.", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=85", price: "$1,200", duration: "7 DAYS", featured: true },
  { id: "santorini", name: "Santorini", country: "Greece", category: "Coastal", description: "Explore white architecture, blue rooftops and stunning ocean views.", image: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=85", price: "$1,500", duration: "5 DAYS", featured: true },
  { id: "kyoto", name: "Kyoto", country: "Japan", category: "Culture", description: "Experience traditional streets, temples and beautiful Japanese gardens.", image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=85", price: "$1,800", duration: "8 DAYS", featured: false }
];

const destinationGrid = document.getElementById("destinationGrid");
const filterList = document.getElementById("filterList");
const searchInput = document.getElementById("searchInput");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");
const databaseStatus = document.getElementById("databaseStatus");
const destinationDialog = document.getElementById("destinationDialog");
const dialogContent = document.getElementById("dialogContent");
const mainNav = document.getElementById("mainNav");
const menuToggle = document.getElementById("menuToggle");
const resetFilters = document.getElementById("resetFilters");

let destinations = [];
let activeCategory = "All";
let searchTerm = "";

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function normalizeDestination(id, data = {}) {
  return {
    id,
    name: data.name || data.title || "Untitled Destination",
    country: data.country || data.location || "",
    category: data.category || "Other",
    description: data.description || "Discover somewhere new and experience something unforgettable.",
    image: data.image || data.imageUrl || "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=85",
    price: data.price || "Explore destination",
    duration: data.duration || "Flexible",
    featured: data.featured === true || data.featured === "true"
  };
}

function setStatus(message, connected = false) {
  databaseStatus.textContent = message;
  databaseStatus.classList.toggle("connected", connected);
}

function renderFilters() {
  const categories = ["All", ...new Set(destinations.map(item => item.category).filter(Boolean))];
  if (!categories.includes(activeCategory)) activeCategory = "All";
  filterList.innerHTML = categories.map(category => `
    <button class="filter-chip ${activeCategory === category ? "active" : ""}" data-category="${escapeHTML(category)}" type="button">
      ${escapeHTML(category === "All" ? "All places" : category)}
    </button>
  `).join("");
  filterList.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      renderFilters();
      renderDestinations();
    });
  });
}

function renderDestinations() {
  const filtered = destinations.filter(item => {
    const categoryMatch = activeCategory === "All" || item.category === activeCategory;
    const searchable = `${item.name} ${item.country} ${item.category} ${item.description}`.toLowerCase();
    return categoryMatch && searchable.includes(searchTerm);
  });

  destinationGrid.innerHTML = filtered.map(item => `
    <article class="destination-card">
      <button class="destination-card-button" type="button" data-open-destination="${escapeHTML(item.id)}" aria-label="View ${escapeHTML(item.name)}">
        <div class="card-image">
          <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy">
          <span class="card-category">${escapeHTML(item.category)}</span>
          ${item.featured ? '<span class="featured-label">FEATURED</span>' : ""}
          <span class="card-arrow">↗</span>
        </div>
        <div class="card-copy">
          <p class="card-location">${escapeHTML(item.country)}</p>
          <h3 class="card-title">${escapeHTML(item.name)}</h3>
          <p class="card-description">${escapeHTML(item.description)}</p>
          <div class="card-bottom"><span class="card-price">${escapeHTML(item.price)}</span><span>${escapeHTML(item.duration)}</span></div>
        </div>
      </button>
    </article>
  `).join("");

  resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? "destination" : "destinations"}`;
  emptyState.hidden = filtered.length !== 0;
  destinationGrid.querySelectorAll("[data-open-destination]").forEach(button => {
    button.addEventListener("click", () => openDestination(button.dataset.openDestination));
  });
}

function openDestination(id) {
  const item = destinations.find(destination => destination.id === id);
  if (!item) return;
  dialogContent.innerHTML = `
    <img class="dialog-image" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}">
    <div class="dialog-body">
      <span class="dialog-kicker">${escapeHTML(item.category)}</span>
      <h2>${escapeHTML(item.name)}</h2>
      <p>${escapeHTML(item.country)}</p>
      <p>${escapeHTML(item.description)}</p>
      <div class="dialog-meta"><span>PRICE: ${escapeHTML(item.price)}</span><span>STAY: ${escapeHTML(item.duration)}</span></div>
    </div>`;
  destinationDialog.showModal();
}

function closeDialog() {
  if (destinationDialog.open) destinationDialog.close();
}

document.getElementById("currentYear").textContent = new Date().getFullYear();
document.getElementById("dialogClose").addEventListener("click", closeDialog);
destinationDialog.addEventListener("click", event => {
  if (event.target === destinationDialog) closeDialog();
});

searchInput.addEventListener("input", event => {
  searchTerm = event.target.value.trim().toLowerCase();
  renderDestinations();
});

resetFilters.addEventListener("click", () => {
  activeCategory = "All";
  searchTerm = "";
  searchInput.value = "";
  renderFilters();
  renderDestinations();
});

menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
}));

function showDestinations(data, message, connected = false) {
  destinations = data;
  activeCategory = "All";
  renderFilters();
  renderDestinations();
  setStatus(message, connected);
}

try {
  const app = initializeApp(firebaseConfig);
  const database = getDatabase(app);
  onValue(ref(database, "destinations"), snapshot => {
    const data = snapshot.val();
    if (data && typeof data === "object") {
      const items = Array.isArray(data)
        ? data.map((item, index) => normalizeDestination(String(index), item || {}))
        : Object.entries(data).map(([id, item]) => normalizeDestination(id, item || {}));
      showDestinations(items, "Destinations updated from the ESCAPE database.", true);
    } else {
      showDestinations(sampleDestinations, "Your database is connected, but no destinations have been added yet. Showing examples.", true);
    }
  }, error => {
    console.error("Firebase database error:", error);
    showDestinations(sampleDestinations, "Could not read Firebase. Check your Realtime Database rules. Showing examples.");
  });
} catch (error) {
  console.error("Firebase setup error:", error);
  showDestinations(sampleDestinations, "Firebase could not start. Showing example destinations.");
}
