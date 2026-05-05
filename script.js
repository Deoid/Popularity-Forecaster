const labels = [
  'Jan 2023', 'Feb 2023', 'Mar 2023', 'Apr 2023', 'May 2023', 'Jun 2023',
  'Jul 2023', 'Aug 2023', 'Sep 2023', 'Oct 2023', 'Nov 2023', 'Dec 2023',
  'Jan 2024', 'Feb 2024', 'Mar 2024', 'Apr 2024', 'May 2024', 'Jun 2024',
  'Jul 2024', 'Aug 2024', 'Sep 2024', 'Oct 2024', 'Nov 2024', 'Dec 2024'
];

const datasets = {
  socialMedia: {
    label: 'Social Media Popularity',
    source: 'Sample Google Trends-style social data',
    values: [58, 61, 65, 59, 62, 64, 70, 72, 71, 69, 74, 77, 80, 82, 85, 83, 88, 90, 92, 95, 94, 96, 98, 100]
  },
  viralHashtag: {
    label: 'Viral Hashtag Momentum',
    source: 'Simulated hashtag popularity spikes',
    values: [32, 28, 30, 35, 66, 82, 98, 93, 75, 48, 42, 55, 61, 69, 84, 92, 76, 58, 45, 51, 70, 88, 77, 63]
  },
  streamingVideo: {
    label: 'Streaming Video Buzz',
    source: 'Seasonal streaming interest profile',
    values: [45, 47, 50, 53, 58, 61, 69, 78, 83, 79, 74, 70, 68, 65, 70, 75, 82, 88, 92, 95, 96, 99, 101, 105]
  },
  mobileApp: {
    label: 'Mobile App Interest',
    source: 'Mobile app launch and growth behavior',
    values: [22, 24, 28, 31, 35, 39, 44, 48, 53, 58, 64, 69, 73, 76, 80, 84, 88, 91, 94, 96, 98, 100, 102, 103]
  }
};

const chartContext = document.getElementById('trendChart').getContext('2d');
const horizonRange = document.getElementById('horizon-range');
const horizonValue = document.getElementById('horizon-value');
const modelSelect = document.getElementById('model-select');
const datasetSelect = document.getElementById('dataset-select');
const paramGroup = document.getElementById('param-group');
const paramLabel = document.getElementById('param-label');
const paramControl = document.getElementById('param-control');
const paramValue = document.getElementById('param-value');
const showConfidence = document.getElementById('show-confidence');
const compareModels = document.getElementById('compare-models');
const selectedModelName = document.getElementById('selected-model-name');
const modelDescription = document.getElementById('model-description');
const dataSourceTag = document.getElementById('data-source-tag');
const seriesLengthTag = document.getElementById('series-length-tag');
const updateButton = document.getElementById('update-btn');
const latestValueElement = document.getElementById('latest-value');
const forecastEndElement = document.getElementById('forecast-end');
const projectedChangeElement = document.getElementById('projected-change');
const forecastTypeElement = document.getElementById('forecast-type');
const volatilityElement = document.getElementById('forecast-volatility');
const trendSlopeElement = document.getElementById('trend-slope');
const bestModelElement = document.getElementById('best-model');
const dataTableBody = document.querySelector('#data-table tbody');

let trendChart;

const modelConfigs = {
  sma: {
    name: 'Simple Moving Average',
    description: 'A rolling average model that smooths short-term fluctuations and projects recent behavior forward.',
    paramLabel: 'Window size',
    min: 2,
    max: 12,
    step: 1,
    default: 3,
    unit: 'months'
  },
  expSmooth: {
    name: 'Exponential Smoothing',
    description: 'A smoothing model that weights recent observations more heavily when projecting the next periods.',
    paramLabel: 'Smoothing alpha',
    min: 5,
    max: 95,
    step: 5,
    default: 25,
    unit: '%'
  },
  seasonalNaive: {
    name: 'Seasonal Repeat',
    description: 'A seasonal model that repeats the most recent annual pattern to forecast similar future months.',
    paramLabel: 'Season length',
    min: 6,
    max: 12,
    step: 1,
    default: 12,
    unit: 'months'
  },
  linearTrend: {
    name: 'Linear Trend',
    description: 'A simple linear regression through historic values that extrapolates upward or downward momentum.',
    hidden: true
  }
};

const getSelectedDataset = () => datasets[datasetSelect.value];

function calculateSMA(data, horizon, windowSize) {
  const window = data.slice(-windowSize);
  const average = window.reduce((sum, val) => sum + val, 0) / window.length;
  return Array.from({ length: horizon }, () => Number(average.toFixed(1)));
}

function calculateExpSmoothing(data, horizon, alphaPercent) {
  const alpha = alphaPercent / 100;
  let level = data[0];
  for (let i = 1; i < data.length; i += 1) {
    level = alpha * data[i] + (1 - alpha) * level;
  }
  return Array.from({ length: horizon }, () => Number(level.toFixed(1)));
}

function calculateSeasonalNaive(data, horizon, seasonLength) {
  const season = data.slice(-seasonLength);
  const forecast = [];
  for (let i = 0; i < horizon; i += 1) {
    forecast.push(Number(season[i % season.length].toFixed(1)));
  }
  return forecast;
}

function calculateLinearTrend(data, horizon) {
  const n = data.length;
  const x = data.map((_, i) => i + 1);
  const y = data;
  const xMean = x.reduce((sum, value) => sum + value, 0) / n;
  const yMean = y.reduce((sum, value) => sum + value, 0) / n;
  const numerator = x.reduce((sum, value, index) => sum + (value - xMean) * (y[index] - yMean), 0);
  const denominator = x.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = yMean - slope * xMean;
  return Array.from({ length: horizon }, (_, index) => Number((intercept + slope * (n + index + 1)).toFixed(1)));
}

function calculateVolatility(data) {
  const changes = [];
  for (let i = 1; i < data.length; i += 1) {
    changes.push(Math.abs(data[i] - data[i - 1]));
  }
  const average = changes.reduce((sum, value) => sum + value, 0) / changes.length;
  return Number(average.toFixed(1));
}

function buildForecastLabels(horizon) {
  const forecastLabels = [];
  const baseDate = new Date(2024, 11, 1);
  for (let i = 1; i <= horizon; i += 1) {
    const date = new Date(baseDate.getFullYear(), baseDate.getMonth() + i, 1);
    forecastLabels.push(date.toLocaleString('default', { month: 'short', year: 'numeric' }));
  }
  return forecastLabels;
}

function formatNumber(value) {
  return `${value.toFixed(1)} pts`;
}

function updateSummary(forecast, modelKey, dataset) {
  const latest = dataset.values[dataset.values.length - 1];
  const endValue = forecast[forecast.length - 1];
  const delta = endValue - latest;
  const sign = delta >= 0 ? '+' : '-';
  latestValueElement.textContent = formatNumber(latest);
  forecastEndElement.textContent = formatNumber(endValue);
  projectedChangeElement.textContent = `${sign}${Math.abs(delta).toFixed(1)} pts`;
  forecastTypeElement.textContent = modelConfigs[modelKey].name;
  volatilityElement.textContent = `${calculateVolatility(dataset.values)} pts`;
  const slope = calculateTrendSlope(dataset.values);
  trendSlopeElement.textContent = `${slope >= 0 ? '+' : '-'}${Math.abs(slope).toFixed(2)} pts/mo`;
}

function calculateTrendSlope(data) {
  const n = data.length;
  const x = data.map((_, index) => index + 1);
  const y = data;
  const xMean = x.reduce((sum, value) => sum + value, 0) / n;
  const yMean = y.reduce((sum, value) => sum + value, 0) / n;
  const numerator = x.reduce((sum, value, index) => sum + (value - xMean) * (y[index] - yMean), 0);
  const denominator = x.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  return denominator === 0 ? 0 : numerator / denominator;
}

function getForecast(modelKey, data, horizon, param) {
  switch (modelKey) {
    case 'sma':
      return calculateSMA(data, horizon, param);
    case 'expSmooth':
      return calculateExpSmoothing(data, horizon, param);
    case 'seasonalNaive':
      return calculateSeasonalNaive(data, horizon, param);
    case 'linearTrend':
      return calculateLinearTrend(data, horizon);
    default:
      return calculateSMA(data, horizon, 3);
  }
}

function generateConfidenceRanges(forecast, volatility) {
  const upper = forecast.map((value) => Number((value + volatility * 0.75).toFixed(1)));
  const lower = forecast.map((value) => Number(Math.max(0, value - volatility * 0.75).toFixed(1)));
  return { upper, lower };
}

function calculateInSampleRmse(data, modelKey, param) {
  const horizon = 3;
  const train = data.slice(0, data.length - horizon);
  const test = data.slice(data.length - horizon);
  const forecast = getForecast(modelKey, train, horizon, param);
  const mse = forecast.reduce((sum, value, index) => sum + (value - test[index]) ** 2, 0) / forecast.length;
  return Number(Math.sqrt(mse).toFixed(2));
}

function updateSummary(forecast, modelKey, dataset, effectiveParam) {
  const latest = dataset.values[dataset.values.length - 1];
  const endValue = forecast[forecast.length - 1];
  const delta = endValue - latest;
  const sign = delta >= 0 ? '+' : '-';
  latestValueElement.textContent = formatNumber(latest);
  forecastEndElement.textContent = formatNumber(endValue);
  projectedChangeElement.textContent = `${sign}${Math.abs(delta).toFixed(1)} pts`;
  forecastTypeElement.textContent = modelConfigs[modelKey].name;
  volatilityElement.textContent = `${calculateVolatility(dataset.values)} pts`;
  const slope = calculateTrendSlope(dataset.values);
  trendSlopeElement.textContent = `${slope >= 0 ? '+' : '-'}${Math.abs(slope).toFixed(2)} pts/mo`;

  const rmseResults = Object.keys(modelConfigs).map((key) => ({
    key,
    rmse: calculateInSampleRmse(dataset.values, key, key === 'linearTrend' ? 0 : effectiveParam)
  }));
  rmseResults.sort((a, b) => a.rmse - b.rmse);
  const best = rmseResults[0].key;
  bestModelElement.textContent = `${modelConfigs[best].name} (RMSE ${rmseResults[0].rmse})`;
}

function updateParamUI(modelKey) {
  const config = modelConfigs[modelKey];
  if (config.hidden) {
    paramGroup.style.display = 'none';
    return;
  }
  paramGroup.style.display = 'grid';
  paramLabel.textContent = config.paramLabel;
  paramControl.min = config.min;
  paramControl.max = config.max;
  paramControl.step = config.step;
  paramControl.value = config.default;
  paramValue.textContent = `${config.default} ${config.unit}`;
}

function renderForecastTable(dataset, forecast, forecastLabels) {
  dataTableBody.innerHTML = '';
  const rows = [];
  const historyCount = 6;
  const recentHistory = dataset.values.slice(-historyCount);
  const historyLabels = labels.slice(-historyCount);

  historyLabels.forEach((month, index) => {
    rows.push(`<tr><td>${month}</td><td>${recentHistory[index]}</td><td>—</td></tr>`);
  });

  forecastLabels.forEach((month, index) => {
    rows.push(`<tr><td>${month}</td><td>—</td><td>${forecast[index]}</td></tr>`);
  });

  dataTableBody.innerHTML = rows.join('');
}

function renderChart() {
  const dataset = getSelectedDataset();
  const modelKey = modelSelect.value;
  const horizon = Number(horizonRange.value);
  const param = Number(paramControl.value);
  const forecastLabels = buildForecastLabels(horizon);
  const xLabels = [...labels, ...forecastLabels];
  const forecastPadding = Array(labels.length).fill(null);
  const selectedForecast = getForecast(modelKey, dataset.values, horizon, modelConfigs[modelKey].hidden ? 0 : param);

  const dataSets = [
    {
      label: dataset.label,
      data: dataset.values,
      borderColor: '#4338ca',
      backgroundColor: 'rgba(67, 56, 202, 0.15)',
      pointRadius: 4,
      pointBackgroundColor: '#4338ca',
      borderWidth: 3,
      tension: 0.35,
      fill: false
    }
  ];

  if (compareModels.checked) {
    const palette = ['#0f766e', '#b45309', '#be185d', '#047857'];
    Object.keys(modelConfigs).forEach((key, index) => {
      const config = modelConfigs[key];
      const modelParam = config.hidden ? 0 : Number(paramControl.value);
      const forecast = getForecast(key, dataset.values, horizon, modelParam);
      dataSets.push({
        label: `Forecast — ${config.name}`,
        data: [...forecastPadding, ...forecast],
        borderColor: palette[index % palette.length],
        backgroundColor: 'rgba(59, 130, 246, 0.08)',
        pointRadius: 0,
        borderDash: [6, 4],
        borderWidth: 2,
        tension: 0.35,
        fill: false
      });
    });
  } else {
    dataSets.push({
      label: `Forecast — ${modelConfigs[modelKey].name}`,
      data: [...forecastPadding, ...selectedForecast],
      borderColor: '#0f766e',
      backgroundColor: 'rgba(6, 182, 212, 0.12)',
      pointRadius: 3,
      pointBackgroundColor: '#0f766e',
      borderDash: [8, 5],
      borderWidth: 2,
      tension: 0.35,
      fill: false
    });

    if (showConfidence.checked) {
      const volatility = calculateVolatility(dataset.values);
      const ranges = generateConfidenceRanges(selectedForecast, volatility);
      dataSets.push({
        label: 'Confidence upper',
        data: [...forecastPadding, ...ranges.upper],
        borderColor: 'rgba(16, 185, 129, 0.05)',
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        pointRadius: 0,
        fill: '+1',
        tension: 0.35,
        borderWidth: 0
      },
      {
        label: 'Confidence lower',
        data: [...forecastPadding, ...ranges.lower],
        borderColor: 'rgba(16, 185, 129, 0.05)',
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        pointRadius: 0,
        fill: false,
        tension: 0.35,
        borderWidth: 0
      });
    }
  }

  if (trendChart) {
    trendChart.destroy();
  }

  trendChart = new Chart(chartContext, {
    type: 'line',
    data: {
      labels: xLabels,
      datasets: dataSets
    },
    options: {
      responsive: true,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          labels: { usePointStyle: true, padding: 20 }
        },
        tooltip: {
          callbacks: {
            label: (context) => `${context.dataset.label}: ${context.parsed.y ?? 'N/A'} pts`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { maxRotation: 0, minRotation: 0 }
        },
        y: {
          beginAtZero: false,
          grid: { color: '#e5e7eb' },
          ticks: {
            callback: (value) => `${value} pts`
          }
        }
      }
    }
  });

  selectedModelName.textContent = modelConfigs[modelKey].name;
  modelDescription.textContent = modelConfigs[modelKey].description;
  dataSourceTag.textContent = `Source: ${dataset.source}`;
  seriesLengthTag.textContent = `${dataset.values.length} months historic data`;
  updateSummary(selectedForecast, modelKey, dataset, modelConfigs[modelKey].hidden ? 0 : param);
  renderForecastTable(dataset, selectedForecast, forecastLabels);
}

function syncParamValue() {
  const modelKey = modelSelect.value;
  const config = modelConfigs[modelKey];
  if (config.hidden) {
    paramValue.textContent = '';
    return;
  }
  const unit = config.unit;
  const value = paramControl.value;
  paramValue.textContent = `${value}${unit === '%' ? '%' : ''} ${unit === 'months' ? 'months' : ''}`.trim();
}

horizonValue.textContent = horizonRange.value;
paramValue.textContent = `${paramControl.value} months`;

modelSelect.addEventListener('change', () => {
  updateParamUI(modelSelect.value);
  renderChart();
});

datasetSelect.addEventListener('change', renderChart);
paramControl.addEventListener('input', () => {
  syncParamValue();
  renderChart();
});
horizonRange.addEventListener('input', () => {
  horizonValue.textContent = horizonRange.value;
});
showConfidence.addEventListener('change', renderChart);
compareModels.addEventListener('change', renderChart);
updateButton.addEventListener('click', renderChart);

function initialize() {
  updateParamUI(modelSelect.value);
  renderChart();
}

initialize();
