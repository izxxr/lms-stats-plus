const BANDS = [
  { minimum: 0, maximum: 50 },
  { minimum: 50, maximum: 60 },
  { minimum: 60, maximum: 70 },
  { minimum: 70, maximum: 80 },
  { minimum: 80, maximum: 90 },
  { minimum: 90, maximum: 100 },
];

const content = document.getElementById("content");
const context = document.getElementById("context");

function setContext(message) {
  context.textContent = message;
}

function showMessage(message, isError = false) {
  const element = document.createElement("p");
  element.className = `message${isError ? " error" : ""}`;
  element.setAttribute("role", "status");
  element.textContent = message;
  content.replaceChildren(element);
}

function estimateMeans(counts) {
  const studentCount = counts.reduce((total, count) => total + count, 0);
  if (studentCount <= 0) return null;

  const minimum = counts.reduce(
    (sum, count, index) => sum + count * BANDS[index].minimum,
    0,
  ) / studentCount / 100;
  const maximum = counts.reduce(
    (sum, count, index) => sum + count * BANDS[index].maximum,
    0,
  ) / studentCount / 100;

  return {
    minimum,
    average: (minimum + maximum) / 2,
    maximum,
  };
}

function estimatePopulationStandardDeviation(counts) {
  const studentCount = counts.reduce((total, count) => total + count, 0);
  if (studentCount <= 0) return null;

  const midpoints = BANDS.map((band) => (band.minimum + band.maximum) / 2);
  const mean = counts.reduce(
    (sum, count, index) => sum + count * midpoints[index],
    0,
  ) / studentCount;
  const variance = counts.reduce(
    (sum, count, index) => sum + count * (midpoints[index] - mean) ** 2,
    0,
  ) / studentCount;

  return Math.sqrt(variance);
}

function formatTotalScore(totalScore) {
  return Number.isInteger(totalScore)
    ? totalScore.toLocaleString()
    : totalScore.toFixed(2);
}

function makeEstimateRow(label, percentage, totalScore) {
  const row = document.createElement("div");
  row.className = "estimate-row";

  const rowLabel = document.createElement("span");
  rowLabel.className = "estimate-label";
  rowLabel.textContent = label;

  const weightedScore = document.createElement("span");
  weightedScore.className = "estimate-score";
  weightedScore.textContent = `${(percentage * totalScore).toFixed(2)} / ${formatTotalScore(totalScore)}`;

  const percent = document.createElement("span");
  percent.className = "estimate-percent";
  percent.textContent = `${(percentage * 100).toFixed(2)}%`;

  row.append(rowLabel, weightedScore, percent);
  return row;
}

function createUnreliabilityAdmonition(firstBinCount, studentCount) {
  const admonition = document.createElement("aside");
  admonition.className = "unreliability-admonition";
  admonition.setAttribute("role", "note");
  admonition.setAttribute("aria-labelledby", "unreliability-title");

  const title = document.createElement("h3");
  title.id = "unreliability-title";
  title.className = "admonition-title";
  title.textContent = "Unreliable Estimates";

  const description = document.createElement("p");
  description.className = "admonition-description";
  description.textContent = `The grade distribution is skewed with more than 70% of the students in 0-50 wide interval (${firstBinCount.toLocaleString()} out of ${studentCount.toLocaleString()}). The estimates below may be highly inaccurate from the actual statistics.`;

  const dismissButton = document.createElement("button");
  dismissButton.className = "admonition-dismiss";
  dismissButton.type = "button";
  dismissButton.setAttribute("aria-label", "Dismiss Unreliable Estimates warning");
  dismissButton.title = "Dismiss warning";
  dismissButton.textContent = "×";
  dismissButton.addEventListener("click", () => admonition.remove());

  admonition.append(title, description, dismissButton);
  return admonition;
}

function renderEstimates(result) {
  setContext(`Showing estimated statistics for ${result.component}`);

  const studentCount = result.counts.reduce((sum, count) => sum + count, 0);
  const estimates = estimateMeans(result.counts);
  const standardDeviation = estimatePopulationStandardDeviation(result.counts);
  const summaryGrid = document.createElement("div");
  summaryGrid.className = "summary-grid";

  const meanSection = document.createElement("section");
  meanSection.className = "stat-section";
  meanSection.setAttribute("aria-labelledby", "mean-heading");

  const meanHeading = document.createElement("h2");
  meanHeading.id = "mean-heading";
  meanHeading.textContent = "Mean";
  meanSection.append(meanHeading);

  if (estimates) {
    const meanValue = document.createElement("div");
    meanValue.className = "mean-value";
    meanValue.tabIndex = 0;
    meanValue.setAttribute("role", "group");
    meanValue.setAttribute("aria-label", "Estimated average weighted mean score");
    meanValue.setAttribute("aria-describedby", "mean-details");

    const averageScore = document.createElement("span");
    averageScore.className = "mean-score";
    averageScore.textContent = (estimates.average * result.totalScore).toFixed(2);

    const totalScore = document.createElement("span");
    totalScore.className = "mean-total";
    totalScore.textContent = `/ ${formatTotalScore(result.totalScore)}`;

    const tooltip = document.createElement("div");
    tooltip.className = "mean-tooltip";
    tooltip.id = "mean-details";
    tooltip.setAttribute("role", "tooltip");

    const tooltipHeading = document.createElement("span");
    tooltipHeading.className = "tooltip-heading";
    tooltipHeading.textContent = "Estimated range";
    tooltip.append(tooltipHeading);
    tooltip.append(
      makeEstimateRow("Minimum", estimates.minimum, result.totalScore),
      makeEstimateRow("Maximum", estimates.maximum, result.totalScore),
    );

    meanValue.append(averageScore, totalScore, tooltip);
    meanSection.append(meanValue);
  } else {
    const emptyMean = document.createElement("p");
    emptyMean.className = "empty-mean";
    emptyMean.textContent = "A mean cannot be estimated because no graded students were found.";
    meanSection.append(emptyMean);
  }

  summaryGrid.append(meanSection);

  const standardDeviationSection = document.createElement("section");
  standardDeviationSection.className = "stat-section";
  standardDeviationSection.setAttribute("aria-labelledby", "standard-deviation-heading");

  const standardDeviationHeading = document.createElement("h2");
  standardDeviationHeading.id = "standard-deviation-heading";
  standardDeviationHeading.textContent = "Standard Deviation";
  standardDeviationSection.append(standardDeviationHeading);

  if (standardDeviation !== null) {
    const standardDeviationValue = document.createElement("div");
    standardDeviationValue.className = "mean-value sd-value";
    standardDeviationValue.tabIndex = 0;
    standardDeviationValue.setAttribute("role", "group");
    standardDeviationValue.setAttribute("aria-label", "Estimated weighted population standard deviation");
    standardDeviationValue.setAttribute("aria-describedby", "standard-deviation-details");

    const weightedStandardDeviation = document.createElement("span");
    weightedStandardDeviation.className = "mean-score";
    weightedStandardDeviation.textContent = (standardDeviation * result.totalScore / 100).toFixed(2);

    const scoreUnit = document.createElement("span");
    scoreUnit.className = "mean-total sd-unit";
    scoreUnit.textContent = "pts";

    const tooltip = document.createElement("div");
    tooltip.className = "mean-tooltip sd-tooltip";
    tooltip.id = "standard-deviation-details";
    tooltip.setAttribute("role", "tooltip");

    const tooltipHeading = document.createElement("span");
    tooltipHeading.className = "tooltip-heading";
    tooltipHeading.textContent = "Percentage SD";

    const percentageDeviation = document.createElement("span");
    percentageDeviation.className = "sd-percentage";
    percentageDeviation.textContent = `${standardDeviation.toFixed(2)} percentage points`;

    tooltip.append(tooltipHeading, percentageDeviation);
    standardDeviationValue.append(weightedStandardDeviation, scoreUnit, tooltip);
    standardDeviationSection.append(standardDeviationValue);
  } else {
    const emptyStandardDeviation = document.createElement("p");
    emptyStandardDeviation.className = "empty-mean";
    emptyStandardDeviation.textContent = "Unavailable without graded students.";
    standardDeviationSection.append(emptyStandardDeviation);
  }

  summaryGrid.append(standardDeviationSection);

  const studentsSection = document.createElement("section");
  studentsSection.className = "stat-section students-section";
  studentsSection.setAttribute("aria-labelledby", "students-heading");

  const studentsHeading = document.createElement("div");
  studentsHeading.className = "students-heading";

  const studentsTitle = document.createElement("h2");
  studentsTitle.id = "students-heading";
  studentsTitle.textContent = "Students";

  const infoButton = document.createElement("button");
  infoButton.className = "info-button";
  infoButton.type = "button";
  infoButton.setAttribute("aria-label", "Student count information");
  infoButton.setAttribute("aria-describedby", "students-info-text");
  infoButton.dataset.tooltip = "These are number of students who have been graded and may not include students with no grade. This number may be less than the class size.";
  infoButton.textContent = "i";

  const infoText = document.createElement("span");
  infoText.id = "students-info-text";
  infoText.className = "visually-hidden";
  infoText.textContent = "These are number of students who have been graded and may not include students with no grade. This number may be less than the class size.";

  studentsHeading.append(studentsTitle, infoButton, infoText);

  const studentCountValue = document.createElement("p");
  studentCountValue.className = "student-count";
  studentCountValue.textContent = studentCount.toLocaleString();
  studentsSection.append(studentsHeading, studentCountValue);

  const standingSection = document.createElement("section");
  standingSection.className = "stat-section standing-section";
  standingSection.setAttribute("aria-labelledby", "standing-heading");

  const standingHeading = document.createElement("h2");
  standingHeading.id = "standing-heading";
  standingHeading.textContent = "Your Standing";
  standingSection.append(standingHeading);

  const standingValue = document.createElement("p");
  if (Number.isInteger(result.userBinIndex) && result.userBinIndex >= 0 && result.userBinIndex < result.counts.length && studentCount > 0) {
    const rank = result.counts.slice(result.userBinIndex).reduce((sum, count) => sum + count, 0);

    standingValue.className = "standing-value";
    const rankText = document.createElement("span");
    rankText.className = "standing-rank";
    rankText.textContent = `Top ${rank.toLocaleString()}`;

    const rankTotal = document.createElement("span");
    rankTotal.className = "standing-total";
    rankTotal.textContent = `/ ${studentCount.toLocaleString()}`;
    standingValue.append(rankText, rankTotal);
  } else {
    standingValue.className = "standing-unavailable";
    standingValue.textContent = "Standing unavailable";
  }
  standingSection.append(standingValue);

  const peopleGrid = document.createElement("div");
  peopleGrid.className = "people-grid";
  peopleGrid.append(studentsSection, standingSection);

  const sections = [];
  const firstBinCount = result.counts[0] || 0;
  if (studentCount > 0 && firstBinCount / studentCount >= 0.7) {
    sections.push(createUnreliabilityAdmonition(firstBinCount, studentCount));
  }
  sections.push(summaryGrid, peopleGrid);

  if (result.matchCount > 1) {
    const warning = document.createElement("p");
    warning.className = "warning";
    warning.setAttribute("role", "note");
    warning.textContent = `Multiple matching grade rows were found (${result.matchCount}); the first row is used.`;
    sections.push(warning);
  }

  content.replaceChildren(...sections);
}

// This function is serialized by chrome.scripting and runs once in the page's
// main JavaScript world, where the LMS's myChart variable is available.
function inspectGradeStatistics() {
  if (location.hostname !== "lms.lums.edu.pk") {
    return { status: "wrongPage" };
  }

  const heading = Array.from(document.getElementsByClassName("w_captionText"))
    .map((element) => (element.textContent || "").trim())
    .map((text) => ({
      text,
      match: text.match(/^Grade Statistics for\s+(.+?)\s*$/i),
    }))
    .find((item) => item.match);

  if (!heading) return { status: "noStatistics" };
  const component = heading.match[1].trim();
  if (!component) return { status: "noStatistics" };

  const normalize = (value) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
  const matchingRows = Array.from(document.getElementsByClassName("gb-summary-grade-row"))
    .filter((row) => {
      const title = row.querySelector(".gb-summary-grade-title");
      return title && normalize(title.textContent || "") === normalize(component);
    });

  if (matchingRows.length === 0) return { status: "noMatchingRow", component };

  const outOfElement = matchingRows[0].querySelector(".gb-summary-grade-score-outof");
  if (!outOfElement) return { status: "missingTotal", component };

  const totalText = (outOfElement.textContent || "").trim();
  const totalMatch = totalText.match(/\/\s*([\d,]+(?:\.\d+)?)/) ||
    totalText.match(/^\s*([\d,]+(?:\.\d+)?)\s*$/);
  const totalScore = totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : NaN;
  if (!Number.isFinite(totalScore) || totalScore <= 0) {
    return { status: "invalidTotal", component };
  }

  try {
    if (typeof myChart === "undefined" || !myChart?.data?.datasets?.[0]?.data) {
      return { status: "chartUnavailable", component };
    }

    const rawCounts = myChart.data.datasets[0].data;
    if (!Array.isArray(rawCounts) || rawCounts.length < 6) {
      return { status: "invalidDistribution", component };
    }

    const counts = rawCounts.slice(0, 6).map(Number);
    if (counts.some((count) => !Number.isFinite(count) || count < 0)) {
      return { status: "invalidDistribution", component };
    }

    let userBinIndex = null;
    const backgroundColors = myChart.data.datasets[0].backgroundColor;
    if (
      Array.isArray(backgroundColors) &&
      backgroundColors.length === 6 &&
      backgroundColors.every((color) => typeof color === "string" && color.trim())
    ) {
      const normalizedColors = backgroundColors.map((color) => color.trim().toLowerCase());
      const colorCounts = new Map();
      for (const color of normalizedColors) {
        colorCounts.set(color, (colorCounts.get(color) || 0) + 1);
      }

      const singletonColors = [...colorCounts].filter(([, count]) => count === 1);
      const repeatedColors = [...colorCounts].filter(([, count]) => count === 5);
      if (singletonColors.length === 1 && repeatedColors.length === 1) {
        userBinIndex = normalizedColors.indexOf(singletonColors[0][0]);
      }
    }

    return {
      status: "ok",
      component,
      totalScore,
      counts,
      userBinIndex,
      matchCount: matchingRows.length,
    };
  } catch {
    return { status: "chartUnavailable", component };
  }
}

async function loadEstimates() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) {
    setContext("Open the LMS gradebook to view statistics.");
    showMessage("No active tab was found. Open the LMS gradebook and try again.", true);
    return;
  }

  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: inspectGradeStatistics,
    });
    const result = injection?.result;

    if (!result) {
      setContext("Statistics could not be loaded.");
      showMessage("The LMS page did not return grade statistics. Try reopening the popup.", true);
      return;
    }

    if (result.component) {
      setContext(`Showing estimated statistics for ${result.component}`);
    }

    switch (result.status) {
      case "ok":
        renderEstimates(result);
        break;
      case "wrongPage":
        setContext("Open the LMS gradebook to view statistics.");
        showMessage("This popup is available on lms.lums.edu.pk.");
        break;
      case "noStatistics":
        setContext("No grade statistics available.");
        showMessage("Open a component's grade statistics and refresh this pop-up.");
        // content.replaceChildren();
        break;
      case "noMatchingRow":
        showMessage(`Could not find a gradebook row for “${result.component}”.`, true);
        break;
      case "missingTotal":
      case "invalidTotal":
        showMessage(`Could not read the total score for “${result.component}”.`, true);
        break;
      case "chartUnavailable":
        showMessage("The grade distribution is not available yet. Open the component’s statistics and try again.", true);
        break;
      case "invalidDistribution":
        showMessage("The LMS returned an unexpected grade distribution, so the estimate could not be calculated.", true);
        break;
      default:
        showMessage("Could not read the current grade statistics. Try reopening the popup.", true);
    }
  } catch {
    setContext("Statistics could not be loaded.");
    showMessage("Could not access this tab. Open the LMS at lms.lums.edu.pk and try again.", true);
  }
}

loadEstimates().catch(() => {
  setContext("Statistics could not be loaded.");
  showMessage("Could not load grade statistics. Please try again.", true);
});
