const countries = [
    "Afghanistan", "Albania", "Algeria", "Argentina", "Australia", "Austria",
    "Bangladesh", "Belgium", "Brazil", "Bulgaria", "Canada", "Chile", "China",
    "Colombia", "Croatia", "Czech Republic", "Denmark", "Egypt", "Estonia",
    "Finland", "France", "Germany", "Greece", "Hungary", "Iceland", "India",
    "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Japan", "Jordan",
    "Kazakhstan", "Kenya", "Kuwait", "Latvia", "Lebanon", "Lithuania", "Malaysia",
    "Mexico", "Morocco", "Nepal", "Netherlands", "New Zealand", "Nigeria",
    "Norway", "Oman", "Pakistan", "Peru", "Philippines", "Poland", "Portugal",
    "Qatar", "Romania", "Russia", "Saudi Arabia", "Serbia", "Singapore",
    "Slovakia", "Slovenia", "South Africa", "South Korea", "Spain", "Sri Lanka",
    "Sweden", "Switzerland", "Taiwan", "Thailand", "Turkey", "Ukraine",
    "United Arab Emirates", "United Kingdom", "United States", "Vietnam"
];

let allUniversities = [];

// Live country autocomplete suggestions while typing
function showSuggestions() {
    const input = document.getElementById("country");
    const suggestionsBox = document.getElementById("suggestions");
    if (!suggestionsBox) return;

    const query = input.value.trim().toLowerCase();
    suggestionsBox.innerHTML = "";

    if (query === "") {
        suggestionsBox.style.display = "none";
        return;
    }

    const startsWith = countries.filter(c => c.toLowerCase().startsWith(query));
    const includes = countries.filter(
        c => !c.toLowerCase().startsWith(query) && c.toLowerCase().includes(query)
    );
    const matches = [...startsWith, ...includes].slice(0, 6);

    if (matches.length === 0) {
        suggestionsBox.style.display = "none";
        return;
    }

    matches.forEach(countryName => {
        const li = document.createElement("li");
        li.innerText = countryName;
        li.onclick = function () {
            input.value = countryName;
            suggestionsBox.style.display = "none";
            searchUniversity();
        };
        suggestionsBox.appendChild(li);
    });

    suggestionsBox.style.display = "block";
}

document.addEventListener("click", function (e) {
    const suggestionsBox = document.getElementById("suggestions");
    if (suggestionsBox && !e.target.closest(".autocomplete-wrapper")) {
        suggestionsBox.style.display = "none";
    }
});

async function searchUniversity() {
    const country = document.getElementById("country").value.trim();
    const message = document.getElementById("message");
    const result = document.getElementById("result");
    const stateSelect = document.getElementById("stateSelect");
    const suggestionsBox = document.getElementById("suggestions");

    if (suggestionsBox) suggestionsBox.style.display = "none";
    result.innerHTML = "";
    allUniversities = [];

    if (stateSelect) {
        stateSelect.innerHTML = '<option value="">All States / Provinces</option>';
        stateSelect.style.display = "none";
    }

    if (country === "") {
        message.innerText = "Please enter a country name.";
        return;
    }

    message.innerText = "Loading universities...";

    try {
        let data = [];

        // 1. Try your original Hipolabs HTTP API first
        try {
            const url = "http://universities.hipolabs.com/search?country=" +
                        encodeURIComponent(country);
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error("API error: " + response.status);
            }
            data = await response.json();
        } catch (httpErr) {
            // 2. Fallback to HTTPS dataset mirror if browser blocks HTTP on file://
            const mirrorUrl = "https://githubusercontent.com";
            const mirrorResponse = await fetch(mirrorUrl);
            if (!mirrorResponse.ok) {
                throw new Error("Mirror API error: " + mirrorResponse.status);
            }
            const fullList = await mirrorResponse.json();
            data = fullList.filter(
                u => u.country && u.country.toLowerCase() === country.toLowerCase()
            );
        }

        if (data.length === 0) {
            message.innerText = "No universities found. Check the country name.";
            return;
        }

        allUniversities = data;

        // Populate and reveal the State dropdown once results load
        if (stateSelect) {
            const states = [...new Set(
                data
                    .map(u => u["state-province"])
                    .filter(state => state !== null && state.trim() !== "")
            )].sort();

            if (states.length > 0) {
                states.forEach(state => {
                    const option = document.createElement("option");
                    option.value = state;
                    option.innerText = state;
                    stateSelect.appendChild(option);
                });
                stateSelect.style.display = "inline-block";
            }
        }

        renderUniversities(allUniversities);

    } catch (error) {
        console.error("Error:", error);
        message.innerText = "Unable to load data. Check your internet connection or turn off Brave Shields.";
    }
}

function filterByState() {
    const selectedState = document.getElementById("stateSelect").value;

    if (selectedState === "") {
        renderUniversities(allUniversities);
    } else {
        const filtered = allUniversities.filter(
            u => u["state-province"] === selectedState
        );
        renderUniversities(filtered, selectedState);
    }
}

function renderUniversities(list, selectedState = "") {
    const message = document.getElementById("message");
    const result = document.getElementById("result");

    result.innerHTML = "";

    if (selectedState) {
        message.innerText = list.length + " universities found in " + selectedState + ".";
    } else {
        message.innerText = list.length + " universities found.";
    }

    list.forEach(function (university) {
        const card = document.createElement("div");
        card.className = "card";

        const name = document.createElement("h3");
        name.innerText = university.name;

        const state = document.createElement("p");
        state.innerText = "State: " +
            (university["state-province"] || "Not available");

        const link = document.createElement("a");
        const website = university.web_pages && university.web_pages.length > 0
            ? university.web_pages[0]
            : null;

        if (website) {
            link.href = website;
            link.innerText = "Visit Website";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
        } else {
            link.innerText = "Website not available";
        }

        card.appendChild(name);
        card.appendChild(state);
        card.appendChild(link);

        result.appendChild(card);
    });
}
