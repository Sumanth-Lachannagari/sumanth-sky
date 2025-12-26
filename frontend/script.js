let chart;

document.getElementById("cityInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    loadWeather();
  }
});

async function loadWeather() {
  let city = document.getElementById("cityInput").value;
  if (!city) return;

  // 🔑 only city name
  city = city.split(",")[0].trim();

  document.getElementById("loading").classList.remove("hidden");

  const start = Date.now(); // ⏱ speed perception

  const r = await fetch(`http://127.0.0.1:5000/weather?city=${encodeURIComponent(city)}`);
  const d = await r.json();

  // minimum loader 300ms (smooth feel)
  const delay = Math.max(0, 300 - (Date.now() - start));
  setTimeout(() => {
    document.getElementById("loading").classList.add("hidden");
    renderWeather(d);
  }, delay);
}

function renderWeather(d) {
  if (d.error) {
    alert("City not found");
    return;
  }

  document.getElementById("cityName").classList.remove("hidden");
  document.getElementById("today").classList.remove("hidden");
  document.getElementById("tomorrow").classList.remove("hidden");
  document.querySelector(".chart-box").classList.remove("hidden");
  document.getElementById("forecast").classList.remove("hidden");

  document.getElementById("cityName").innerText = d.city;

  // TODAY
  document.getElementById("temp").innerText = d.current.temperature;
  document.getElementById("wind").innerText = d.current.windspeed;
  document.getElementById("rain").innerText = d.daily.precipitation_sum[0];
  document.getElementById("sunrise").innerText = d.daily.sunrise[0].split("T")[1];
  document.getElementById("sunset").innerText = d.daily.sunset[0].split("T")[1];

  // TOMORROW
  document.getElementById("tomorrow").innerHTML =
    `🌤️ <b>Tomorrow</b><br>
     🌡 ${d.daily.temperature_2m_max[1]}° /
     ${d.daily.temperature_2m_min[1]}°
     🌧 ${d.daily.precipitation_sum[1]} mm`;

  drawChart(d.hourly);
  drawForecast(d.daily);
}

function drawChart(data) {
  if (chart) chart.destroy();

  chart = new Chart(document.getElementById("chart"), {
    type: "line",
    data: {
      labels: data.map((_, i) => i + "h"),
      datasets: [{
        label: "Temperature °C",
        data: data,
        borderColor: "#1e88e5",
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

function drawForecast(d) {
  const f = document.getElementById("forecast");
  f.innerHTML = "<h3>7-Day Forecast</h3>";

  for (let i = 0; i < 7; i++) {
    f.innerHTML += `
      <div class="day">
        Day ${i + 1}<br>
        🌡 ${d.temperature_2m_max[i]}° /
        ${d.temperature_2m_min[i]}°<br>
        🌧 ${d.precipitation_sum[i]} mm
      </div>`;
  }
}
